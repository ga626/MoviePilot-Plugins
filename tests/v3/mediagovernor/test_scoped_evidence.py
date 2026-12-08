"""New policy contracts: fixtures only, not a claim about NAS recognition accuracy."""
from pathlib import Path

import pytest

from tests.v3.mediagovernor.test_automatic_audit import audit_fixture
from tests.v3.mediagovernor.test_v5 import G, LocalFixtureAdapter, run_local_fixture


def test_disjoint_search_hit_does_not_block_clear_movie(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    unrelated = {**identity, "media_id": "9001", "title": "Other title", "original_title": "Different original"}
    adapter.search = lambda _: [unrelated, identity]
    adapter.media_info = lambda row: adapter.detail_calls.append(row) or row
    service = G.GovernorService(tmp_path / "state", adapter)
    assert service._resolve_identity(obj, [])[0] == "verified"
    decision = service._identity_audit(obj["id"])["decision"]
    assert decision["noncompetitive_unread"] == [G.identity_key(unrelated)]
    assert decision["coverage"]["status"] == "partial"
    assert len(adapter.detail_calls) == 1


def test_named_competitor_without_year_still_blocks(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    rival = {**identity, "media_id": "9001", "year": "", "original_title": identity["title"]}
    adapter.search = lambda _: [rival, identity]
    adapter.media_info = lambda row: row
    service = G.GovernorService(tmp_path / "state", adapter)
    assert service._resolve_identity(obj, [])[0] == "candidate"
    assert G.identity_key(rival) in service._identity_audit(obj["id"])["decision"]["blocking_competitors"]


def test_nfo_identity_is_namespaced_and_episode_id_not_series_id():
    assert G.nfo_identity(b'<movie><title>Example</title><uniqueid type="tmdb">7</uniqueid></movie>')["ids"] == [("themoviedb", "7")]
    assert G.nfo_identity(b'<episodedetails><showtitle>Series</showtitle><uniqueid type="tmdb">7</uniqueid></episodedetails>')["ids"] == []
    with pytest.raises(ValueError):
        G.nfo_identity(b'<!DOCTYPE movie [<!ENTITY a "bad">]><movie>&a;</movie>')


def test_task_membership_uses_full_paths_and_rejects_traversal():
    task = {"save_path": "/downloads"}
    assert G.task_member_paths(task, [{"name": "Pack/Film.mkv", "size": 12}]) == {
        "/downloads/Pack/Film.mkv": {"size": 12, "priority": None, "progress": None}}
    assert G.task_member_paths(task, [{"name": "../Film.mkv"}]) == {}
    assert G.task_member_paths(task, [{"name": "/Film.mkv"}]) == {}


def test_current_task_members_bind_intent_without_transfer_receipt():
    hash_value = "A" * 40
    ref = G.task_ref("qb", hash_value.lower())
    receipt = G.event_receipt("download_intent", {
        "downloader": "qb", "hash": hash_value,
        "context": {"media_info": {"media_source": "themoviedb", "type": "电影", "media_id": "7"}}
    }, "event")
    assert receipt["task_ref"] == ref
    registration = {"task_membership": "members_observed", "task_members": [{"task_ref": ref}], "intents": []}
    G.attach_member_intents(registration, [receipt])
    assert registration["intents"][0]["claims"][0]["identity"]["id"] == "7"
    assert len(G.bound_intent_basis(registration)) == 1
    registration["task_members"].append({"task_ref": "another-task"})
    assert G.bound_intent_basis(registration) == []


def test_bound_download_intent_does_not_override_source_identity(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    rival = {**identity, "media_id": "9001", "title": "Different film", "original_title": "Different film"}
    adapter.media_info = lambda row: rival if row["media_id"] == rival["media_id"] else identity
    registration = {"task_membership": "members_observed", "task_members": [{"task_ref": "task"}],
                    "intents": [{"task_ref": "task", "claims": [{"identity": {"provider": "themoviedb",
                        "id": rival["media_id"], "type": "电影"}}]}]}
    service = G.GovernorService(tmp_path / "state", adapter)
    state, *_ = service._resolve_identity(obj, [], registration=registration)
    assert state == "candidate"
    assert service._identity_audit(obj["id"])["reason"] == "source_identifier_conflict"


def test_explicit_versions_share_identity_but_unrelated_movies_do_not():
    root = {"path": "/fixture/Examples", "type": "dir", "name": "Example Movie 2002"}
    def entry(name):
        return {"path": f"/fixture/Examples/{name}", "type": "file", "name": name, "storage": "local"}
    versions = [entry("Example.Movie.2002.1080p.mkv"), entry("Example.Movie.2002.2160p.mkv")]
    evidence, reason = G.source_identity_evidence({"root": root, "entries": versions, "complete": True})
    assert not reason and evidence["media_type"] == "movie"
    evidence, reason = G.source_identity_evidence({"root": root, "entries": [versions[0],
        entry("Different.Movie.2002.2160p.mkv")], "complete": True})
    assert reason == "source_structure_ambiguous"


def test_attachment_only_failure_does_not_block_primary_preview(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    source = obj["entries"][0]["path"]
    companion = str(Path(source).with_suffix(".srt"))
    payload = {**adapter.preview_value, "items": [*adapter.preview_value["items"],
        {"source": companion, "target": "", "success": False}],
        "summary": {"total": 2, "success": 1, "failed": 1}}
    adapter.preview_files = lambda *_: payload
    service = G.GovernorService(tmp_path / "state", adapter)
    preview = service._official_preview(obj, identity)
    assert preview["summary"]["attachment_failed"] == 1
    assert preview["validation"]["status"] == "verified"
    assert G.preview_cache_usable({**preview, "_basis": "test"}, "test")


@pytest.mark.parametrize("mode", ["linked", "missing", "wrong", "empty", "mixed", "unknown"])
def test_disc_reconciliation_scope(tmp_path, mode):
    adapter = LocalFixtureAdapter()
    root = tmp_path / "source" / "Disc.Title.2000"
    target = tmp_path / "library" / "Disc Title"
    marker = root / "BDMV"
    (marker / "STREAM").mkdir(parents=True)
    (target / "BDMV" / "STREAM").mkdir(parents=True)
    if mode != "empty":
        for relative in ("index.bdmv", "STREAM/00001.m2ts"):
            source = marker / relative
            source.write_bytes(b"fixture")
            destination = target / "BDMV" / relative
            if mode in {"linked", "unknown"} or (mode == "mixed" and relative == "index.bdmv"):
                destination.hardlink_to(source)
            elif mode == "wrong":
                destination.write_bytes(b"wrong")
    # Test-local filesystem oracle for the strict DTO contract; equal bytes alone do not count.
    adapter.physical_key = lambda row: None if mode == "unknown" else (Path(row["path"]).stat().st_dev, Path(row["path"]).stat().st_ino)
    adapter.supports_exact_absence = lambda storage: storage == "local"
    def no_duplicate_pair_call(*_):
        pytest.fail("disc leaves must use strict observations, not the legacy pair lookup")
    adapter.relationship = no_duplicate_pair_call
    adapter.list_dir = lambda row: [adapter.get_item("local", str(child)) for child in Path(row["path"]).iterdir()]
    root_item = adapter.get_item("local", str(root))
    marker_item = adapter.get_item("local", str(marker))
    obj = {"id": "disc", "label": "Disc Title", "root": root_item, "entries": [marker_item],
           "disc_title": "Disc.Title.2000", "complete": True, "fingerprint": G.fingerprint([root_item, marker_item])}
    adapter.preview_value = {"items": [{"source": str(root), "target": str(target), "success": True}],
                             "summary": {"total": 1, "success": 1, "failed": 0}}
    inv = G.Inventory([obj], [{"path": str(target.parent), "storage": "local"}], [], [])
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_local_fixture(service, inv)
    if mode != "empty":
        facts = service.detail("disc")["relations"]["leaf_counts"]
        assert sum(facts.values()) == 2
        assert facts[{"linked":"same", "missing":"missing", "wrong":"different", "unknown":"unknown", "mixed":"same"}[mode]] == (1 if mode == "mixed" else 2)
        if mode == "mixed":
            assert facts["missing"] == 1
    if mode == "linked":
        assert len(result["normal"]) == 1, result
        assert service.detail("disc")["relations"]["disc_status"] == "checked"
        with pytest.raises(ValueError, match="原盘"):
            service.repair_preview("disc")
    else:
        assert not result["normal"]
        assert result["problems"] or result["confirmations"]
