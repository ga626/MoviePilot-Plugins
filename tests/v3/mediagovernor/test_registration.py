import json

from tests.v3.mediagovernor.test_v5 import FakeAdapter, G
from mediagovernor_v5_test.registration import event_receipt, project_registrations, source_ref


HASH = "a" * 40


def source(name, *, storage="local", complete=True):
    row = {"path": f"/fixture/download/{name}.mkv", "storage": storage, "type": "file", "size": 10}
    return {"id": name, "label": name, "fingerprint": G.fingerprint([row]), "root": row, "entries": [row], "complete": complete}


def transfer(obj, number, *, downloader="Fixture"):
    return {"fileitem": obj["entries"][0], "download_hash": HASH, "downloader": downloader,
            "transfer_history_id": number, "mediainfo": {"title": "untrusted-result"}}


def intent(provider_id="12", downloader="Fixture"):
    return {"hash": HASH.upper(), "downloader": downloader, "username": "private-user", "task_action": "created",
            "context": {"media_info": {"media_id": provider_id, "media_source": "themoviedb", "type": "电视剧", "season": 1},
                        "media_info_is_target": True, "torrent_info": {"url": "https://private.invalid/passkey"}},
            "episodes": [3, 1, 1], "source": "private-site"}


def run(service):
    job = service.ledger.begin_job("incremental")
    service._run(job, "incremental", None)
    assert service.status()["job"]["status"] == "completed"


def test_pinned_sdk_projection_keeps_no_raw_payload(tmp_path):
    from app.schemas.types import EventType
    from app.sdk.events import snapshot_event_data

    service = G.GovernorService(tmp_path, FakeAdapter(), task_evidence_enabled=True)
    obj = source("fixture-a")
    for kind, event_type, raw in (
        ("download_intent", EventType.DownloadAdded, intent()),
        ("transfer_failed", EventType.TransferFailed, transfer(obj, 42)),
    ):
        snapshot = snapshot_event_data(event_type, raw)
        assert snapshot.payload is not None
        service.record_task_event(kind, snapshot.payload, "delivery-1")
    rows = service.ledger.registration_receipts()
    encoded = json.dumps(rows)
    for value in (HASH, "Fixture", "private-", "passkey", "/fixture", "untrusted-result"):
        assert value not in encoded
    assert rows[0]["task_ref"] == rows[1]["task_ref"]
    assert rows[0]["facts"]["identity"] == {"provider": "themoviedb", "id": "12", "type": "电视剧"}
    assert rows[0]["facts"]["requested_mapping"] == {"season": 1, "episodes": [1, 3], "truncated": False}


def test_exact_path_and_downloader_scope_not_identity_or_file_membership(tmp_path):
    service = G.GovernorService(tmp_path, FakeAdapter(), task_evidence_enabled=True)
    a, b, c = source("A"), source("a"), source("A", storage="different")
    c["id"] = "other-storage"
    service.record_task_event("download_intent", intent(), "download-a")
    service.record_task_event("download_intent", intent("15"), "download-b")
    service.record_task_event("download_intent", intent("16", "Other"), "download-c")
    service.record_task_event("transfer_complete", transfer(a, 100), "transfer-a")
    service.record_task_event("transfer_failed", transfer(a, 101), "transfer-b")
    service.record_task_event("transfer_complete", transfer(source("missing"), 103), "transfer-c")
    cards, unmatched = project_registrations([a, b, c], service.ledger.registration_receipts(), full_scope=True)
    assert cards["A"]["intent_status"] == "competing_intents"
    assert cards["A"]["task_membership"] == "not_verified"
    assert {claim["identity"]["id"] for claim in cards["A"]["intents"][0]["claims"]} == {"12", "15"}
    assert {row["state"] for row in cards["A"]["receipts"]} == {"transfer_complete", "transfer_failed"}
    assert cards["a"]["receipts"] == cards["other-storage"]["receipts"] == []
    assert len(unmatched) == 1
    assert not project_registrations([a], service.ledger.registration_receipts(), full_scope=False)[1]
    assert source_ref("local", "/fixture/../A.mkv") is None
    assert source_ref("local", "https://example.invalid/A.mkv") is None
    assert source_ref("local", "/fixture/name\\A.mkv") != source_ref("local", "/fixture/name/A.mkv")
    assert source_ref("local", "C:\\fixture\\A.mkv") == source_ref("local", "C:/fixture/A.mkv")


def test_missing_or_ambiguous_source_stays_pending_and_never_widens():
    obj = source("A")
    events = []
    for seq, file in enumerate(({"path": "/fixture/download", "storage": "local", "type": "dir"},
                                {"path": obj["root"]["path"], "type": "file"}, obj["root"]), start=1):
        events.append({**event_receipt("transfer_failed", {"fileitem": file}, str(seq)), "pending": 1, "sequence": seq})
    cards, unmatched = project_registrations([obj, {**obj, "id": "duplicate"}], events, full_scope=True)
    assert all(not row["pending"] for row in cards.values())
    assert unmatched == [1, 2, 3]


def test_event_only_refreshes_affected_preview_and_replay_is_idempotent(tmp_path):
    adapter = FakeAdapter()
    service = G.GovernorService(tmp_path, adapter, task_evidence_enabled=True)
    objects = [source("A"), source("B")]
    identity = {"media_id": "15", "media_source": "themoviedb", "media_type": "电影", "title": "Fixture"}
    for obj in objects:
        service.ledger.upsert_object(obj)
        service.ledger.save_identity(obj["id"], "confirmed", obj["fingerprint"], identity, [identity], "user_confirmed")
    library = [{"path": "/fixture/library", "name": "电影", "storage": "local"}]
    service._discover = lambda _: G.Inventory(objects, library, [], [])
    adapter.preview_value = {"summary": {"total": 2, "success": 2, "failed": 0},
                             "items": [{"source": obj["root"]["path"], "target": f"/fixture/library/{obj['id']}.mkv",
                                        "target_storage": "local", "success": True} for obj in objects]}
    run(service)
    assert adapter.preview_calls == 2
    service.record_task_event("download_intent", intent(), "intent")
    service.record_task_event("transfer_complete", transfer(objects[0], 101), "first-delivery")
    original = adapter.preview_files

    def add_during_preview(*args):
        service.record_task_event("transfer_failed", transfer(objects[0], 102), "later-delivery")
        return original(*args)

    adapter.preview_files = add_during_preview
    run(service)
    assert adapter.preview_calls == 3
    assert service.status()["registration"]["pending_receipts"] == 1
    assert service.detail("A")["registration"]["intent_status"] == "linked_as_clue"
    assert service.detail("A")["identity"] == identity
    assert service.detail("B")["registration"]["receipts"] == []
    adapter.preview_files = original
    run(service)
    assert adapter.preview_calls == 4
    assert service.status()["registration"]["pending_receipts"] == 0
    service.record_task_event("transfer_complete", transfer(objects[0], 101), "replayed-delivery")
    run(service)
    assert adapter.preview_calls == 4
    assert not adapter.rebuild_calls and service.read_only and not service.ai_enabled


def test_missing_identity_or_failed_preview_cannot_acknowledge_event(tmp_path):
    service = G.GovernorService(tmp_path, FakeAdapter(), task_evidence_enabled=True)
    obj = source("A")
    service._discover = lambda _: G.Inventory([obj], [{"path": "/fixture/library", "storage": "local"}], [], [])
    service.record_task_event("transfer_failed", transfer(obj, 101), "delivery")
    run(service)
    assert service.status()["registration"]["pending_receipts"] == 1
    assert service.detail("A")["identity_state"] == "candidate"
    identity = {"media_id": "15", "media_source": "themoviedb", "media_type": "电影", "title": "Fixture"}
    service.ledger.save_identity("A", "confirmed", obj["fingerprint"], identity, [identity], "user_confirmed")
    run(service)
    assert service.adapter.preview_calls == 1
    assert service.status()["registration"]["pending_receipts"] == 1


def test_capture_off_by_default_and_bounded_retention_reported(tmp_path, monkeypatch):
    monkeypatch.setattr(G, "EVENT_LIMIT", 2)
    service = G.GovernorService(tmp_path, FakeAdapter())
    obj = source("A")
    service.record_task_event("transfer_failed", transfer(obj, 1), "delivery")
    assert not service.ledger.registration_receipts()
    service.task_evidence_enabled = True
    for number in (1, 2, 3):
        service.record_task_event("transfer_failed", transfer(obj, number), "delivery")
    assert len(service.ledger.registration_receipts()) == 2
    assert service.status()["registration"]["discarded_receipts"] == 1
    reopened = G.GovernorService(tmp_path, FakeAdapter())
    assert not reopened.task_evidence_enabled
    assert reopened.status()["registration"]["pending_receipts"] == 2
