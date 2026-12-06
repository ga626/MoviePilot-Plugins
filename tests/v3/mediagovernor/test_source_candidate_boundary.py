"""按输入形状固定答案，不使用 NAS、真实媒体或联网数据库。"""
import pytest

from tests.v3.mediagovernor.test_automatic_audit import audit_fixture
from tests.v3.mediagovernor.test_identity_confirmation import run_scan
from tests.v3.mediagovernor.test_v5 import G
from tests.v3.mediagovernor.test_workflow_repair import tree_service


@pytest.mark.parametrize("name", ["season01-poster.jpg", "film.zh.srt", "movie.nfo"])
def test_standalone_attachment_is_not_a_work(name):
    row = {"path": f"/fixture/download/{name}", "name": name, "type": "file"}
    assert not G.partition_entries(row, [row], [])


@pytest.mark.parametrize("marker", ["BDMV", "VIDEO_TS"])
@pytest.mark.parametrize("with_video", [False, True])
def test_disc_boundary_survives_attachment_and_mixed_download(marker, with_video):
    top = {"path": "/fixture/download/Collection", "name": "Collection", "type": "dir"}
    shell = f"{top['path']}/Disc.Title.2000"
    disc = {"path": f"{shell}/{marker}", "name": marker, "type": "dir"}
    poster = {"path": f"{shell}/poster.jpg", "name": "poster.jpg", "type": "file"}
    video = {"path": f"{top['path']}/Another.Title.2001/Another.Title.2001.mkv", "name": "Another.Title.2001.mkv", "type": "file"}
    groups = G.partition_entries(top, [poster, disc, *([video] if with_video else [])], [])
    assert len(groups) == 1 + with_video
    disc_group = next(group for group in groups if disc in group["entries"])
    assert disc_group["label"] == "Disc.Title.2000"
    assert set(row["name"] for row in disc_group["entries"]) == {marker, "poster.jpg"}
    evidence, reason = G.source_identity_evidence({**disc_group, "complete": True})
    assert not reason and evidence["disc"] and evidence["year"] == "2000"
    if with_video:
        assert next(group["entries"] for group in groups if group is not disc_group) == [video]


def test_full_and_selected_inventory_keep_disc_and_retire_only_attachment_card(tmp_path):
    service, adapter, source, _ = tree_service(tmp_path)
    disc_root = source.parent / "Disc.Title.2000"
    (disc_root / "BDMV").mkdir(parents=True)
    (disc_root / "poster.jpg").write_bytes(b"fixture")
    poster = source.parent / "season01-poster.jpg"
    poster.write_bytes(b"fixture")
    row = adapter.get_item("local", str(poster))
    service.ledger.upsert_object({"id": "old-attachment", "label": poster.name, "root": row, "entries": [row],
                                  "fingerprint": G.fingerprint([row]), "complete": True})
    first = service._discover(service.ledger.begin_job("full"))
    assert {obj["label"] for obj in first.objects} == {source.name, disc_root.name}
    disc = next(obj for obj in first.objects if obj["label"] == disc_root.name)
    service.ledger.upsert_object(disc)
    selected = service._discover_selected(service.ledger.begin_job("incremental"), ["old-attachment", disc["id"]])
    assert selected.objects == [disc]
    assert first.warnings[-1]["stage"] == selected.warnings[-1]["stage"] == "source_attachments"
    service._run(service.ledger.begin_job("incremental"), "incremental", ["old-attachment"])
    assert service.ledger.one("SELECT status FROM objects WHERE id='old-attachment'")["status"] == "REMOVED"
    assert service.ledger.one("SELECT status FROM objects WHERE id=?", (disc["id"],))["status"] != "REMOVED"
    assert service.status()["inventory_notices"][0]["stage"] == "source_attachments"


def test_attachment_owner_is_rechecked_after_manual_work_split():
    top = {"path": "/fixture/download/Pack", "name": "Pack", "type": "dir", "storage": "local"}
    def entry(relative):
        return {"path": f"{top['path']}/{relative}", "name": relative.rsplit("/", 1)[-1], "type": "file", "storage": "local"}
    left, right = entry("Folder/First.mkv"), entry("Folder/Second.mkv")
    owned, unrelated = entry("Folder/commentary.srt"), entry("Elsewhere/poster.jpg")
    entries = [left, right, owned, unrelated]
    objects, ignored = G.source_objects(top, entries, {}, complete=True)
    assert ignored == 1 and len(objects) == 1 and owned in objects[0]["entries"]
    chosen_ref = G.stable_id("local", left["path"])
    membership = {chosen_ref: {"assignment_id": "first", "file_fp": G.fingerprint([left]), "identity_json": '{"title":"First"}'}}
    objects, ignored = G.source_objects(top, entries, membership, complete=True)
    assert ignored == 2 and len(objects) == 2
    assert {obj["group_key"]: obj["entries"] for obj in objects} == {"unmatched": [right], "membership:first": [left]}


def test_partial_read_never_retires_attachment_scope_as_empty():
    top = {"path": "/fixture/download/Pack", "name": "Pack", "type": "dir"}
    sidecar = {"path": f"{top['path']}/poster.jpg", "name": "poster.jpg", "type": "file"}
    objects, ignored = G.source_objects(top, [sidecar], {}, complete=False)
    assert ignored == 0 and len(objects) == 1
    assert objects[0]["group_key"] == "read-error" and not objects[0]["complete"]


@pytest.mark.parametrize(("year", "expected_reason", "review_key"), [
    ("", "database_detail_missing", "missing_fields"),
    ("1999", "database_detail_conflict", "contradictions"),
])
def test_missing_detail_fields_are_not_a_contradiction(tmp_path, year, expected_reason, review_key):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    adapter.database.update(year=year)
    service = G.GovernorService(tmp_path / "state", adapter)
    assert service._resolve_identity(obj, [])[0] == "candidate"
    audit = service._identity_audit(obj["id"])
    assert audit["reason"] == expected_reason
    assert audit["detail_review"][review_key] == 1
    assert not audit["detail_review"]["not_checked"]


@pytest.mark.parametrize(("extra_count", "last_detail", "calls", "decision"), [
    (0, "excluded", 1, "verified"),
    (3, "excluded", 4, "verified"),
    (3, "missing", 4, "supported"),
    (3, "supported", 4, "conflict"),
    (3, "timeout", 4, "supported"),
    (4, "excluded", 3, "supported"),
])
def test_only_one_bounded_followup_can_close_a_supported_identity(tmp_path, extra_count, last_detail, calls, decision):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    extras = [{**identity, "media_id": str(101 + index), "title": f"Other title {index}"} for index in range(extra_count)]
    adapter.search = lambda _: [*extras, identity]

    def detail(candidate):
        adapter.detail_calls.append(candidate)
        if extras and candidate["media_id"] == extras[-1]["media_id"]:
            if last_detail == "missing":
                return {**identity, "media_id": candidate["media_id"], "year": ""}
            if last_detail == "supported":
                return {**identity, "media_id": candidate["media_id"]}
            if last_detail == "timeout":
                raise TimeoutError("PRIVATE detail timeout")
        return candidate

    adapter.media_info = detail
    service = G.GovernorService(tmp_path / "state", adapter)
    read = service._readonly_call
    followup_timeouts = []
    def measured_read(job_id, label, function, *args, **kwargs):
        if label == "源身份候选补查":
            followup_timeouts.append(kwargs["timeout"])
        return read(job_id, label, function, *args, **kwargs)
    service._readonly_call = measured_read
    state, *_ = service._resolve_identity(obj, [])
    audit = service._identity_audit(obj["id"])
    assert len(adapter.detail_calls) == calls
    assert audit["decision"]["decision"] == decision
    assert (state == "verified") == (decision == "verified")
    assert audit["detail_review"]["followup_calls"] == int(calls == 4)
    assert followup_timeouts == ([4] if calls == 4 else [])
    assert audit["detail_review"]["not_checked"] == max(0, extra_count + 1 - calls)
    assert "PRIVATE" not in G.json_text(audit)
    if calls == 4:
        assert adapter.detail_calls[-1]["media_id"] == extras[-1]["media_id"]


def test_no_followup_when_reading_one_more_cannot_close_existing_unknown(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    extras = [{**identity, "media_id": str(101 + index), "title": f"Other title {index}"} for index in range(3)]
    adapter.search = lambda _: [*extras, identity]
    def detail(candidate):
        adapter.detail_calls.append(candidate)
        if candidate["media_id"] == "101":
            return {**identity, "media_id": "101", "year": ""}
        return candidate
    adapter.media_info = detail
    service = G.GovernorService(tmp_path / "state", adapter)
    assert service._resolve_identity(obj, [])[0] == "candidate"
    audit = service._identity_audit(obj["id"])
    assert len(adapter.detail_calls) == 3
    assert audit["detail_review"] == {"not_checked": 1, "missing_fields": 1, "contradictions": 1,
                                      "contract_conflicts": 0, "read_errors": 0, "followup_calls": 0}


@pytest.mark.parametrize("legacy_cache", [False, True])
def test_job_checks_the_unread_competitors_and_closes_placement(tmp_path, legacy_cache):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    extras = [{**identity, "media_id": str(mid), "title": f"Other title {mid}"} for mid in range(101, 106)]
    adapter.search = lambda _: [*reversed(extras), identity]
    adapter.media_info = lambda candidate: adapter.detail_calls.append(candidate) or candidate
    service = G.GovernorService(tmp_path / "state", adapter)
    if legacy_cache:
        state, chosen, candidates, provenance = service._resolve_identity(obj, [])
        assert state == "candidate"
        service.ledger.save_identity(obj["id"], state, obj["fingerprint"], chosen, candidates, provenance)
        adapter.detail_calls.clear()
    result = run_scan(service, inv)
    assert len(result["normal"]) == 1 and not result["confirmations"]
    assert {candidate["media_id"] for candidate in adapter.detail_calls} == {row["media_id"] for row in [identity, *extras]}
    assert len(adapter.detail_calls) == 6
    assert service._identity_audit(obj["id"])["detail_review"]["followup_calls"] == 3
    assert adapter.ai_calls == 0 and not adapter.rebuild_calls
    run_scan(service, inv)
    assert len(adapter.detail_calls) == 6


def test_full_job_budget_defers_other_objects_without_losing_progress(tmp_path):
    fixtures = [audit_fixture(tmp_path / str(index)) for index in range(5)]
    adapter, _, inv, _, identity = fixtures[0]
    for index, (_, obj, obj_inv, _, _) in enumerate(fixtures[1:], start=1):
        obj["id"] = f"auto-source-{index}"
        inv.objects.append(obj)
        inv.library_roots.extend(obj_inv.library_roots)
    adapter.preview_value["items"] = [item for port, *_ in fixtures for item in port.preview_value["items"]]
    extras = [{**identity, "media_id": str(mid), "title": f"Other title {mid}"} for mid in range(101, 113)]
    adapter.search = lambda query: adapter.search_calls.append(query) or [identity, *extras]
    adapter.media_info = lambda candidate: adapter.detail_calls.append(candidate) or candidate
    service = G.GovernorService(tmp_path / "state", adapter)

    result = run_scan(service, inv)
    assert len(result["normal"]) == 4 and len(result["confirmations"]) == 1
    deferred_id = result["confirmations"][0]["object_id"]
    audit = service._identity_audit(deferred_id)
    assert audit["funnel"]["followup_deferred"] == "job_budget"
    assert audit["decision"]["coverage"]["details_pending"] == 10
    assert sum(service._identity_audit(row["id"])["detail_review"]["followup_calls"] for row in inv.objects) == 40
    assert len(adapter.detail_calls) == 5 * 3 + 40
    assert adapter.preview_calls == 4

    result = run_scan(service, inv)
    assert len(result["normal"]) == 5 and not result["confirmations"]
    assert len(adapter.search_calls) == 6  # Only the deferred object starts a fresh search.
    assert len(adapter.detail_calls) == 5 * 3 + 40 + 13
    assert adapter.preview_calls == 5
    assert adapter.ai_calls == 0 and not adapter.rebuild_calls


@pytest.mark.parametrize(("tail", "decision"), [
    ("second_match", "conflict"), ("missing_year", "supported"),
    ("wrong_id", "supported"), ("timeout", "supported"),
])
def test_job_stops_followup_on_new_uncertainty(tmp_path, tail, decision):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    extras = [{**identity, "media_id": str(mid), "title": f"Other title {mid}"} for mid in range(101, 111)]
    adapter.search = lambda _: [identity, *extras]

    def detail(candidate):
        adapter.detail_calls.append(candidate)
        if candidate["media_id"] != "103":
            return candidate
        if tail == "timeout":
            raise TimeoutError("PRIVATE")
        return {**identity, "media_id": "999" if tail == "wrong_id" else "103",
                "year": "" if tail == "missing_year" else identity["year"]}

    adapter.media_info = detail
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    audit = service._identity_audit(obj["id"])
    assert not result["normal"] and adapter.preview_calls == 0
    assert len(adapter.detail_calls) == 4
    assert audit["detail_review"]["followup_calls"] == 1
    assert audit["decision"]["decision"] == decision and audit["decision"]["coverage"]["details_pending"] == 7
    assert "PRIVATE" not in G.json_text(audit)


@pytest.mark.parametrize(("total", "calls_left", "seconds_left", "calls"), [
    (12, 40, 24, 12), (13, 40, 24, 13), (14, 40, 24, 3), (64, 40, 24, 3),
    (65, 40, 24, 3), (6, 2, 24, 3), (6, 40, 0.5, 3),
])
def test_followup_obeys_object_and_job_limits(tmp_path, total, calls_left, seconds_left, calls):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    extras = [{**identity, "media_id": str(mid), "title": f"Other title {mid}"} for mid in range(101, 100 + total)]
    adapter.search = lambda _: [identity, *extras]
    adapter.media_info = lambda candidate: adapter.detail_calls.append(candidate) or candidate
    service = G.GovernorService(tmp_path / "state", adapter)
    budget = G.IdentityFollowupBudget(calls_left, seconds_left)
    state, *_ = service._resolve_identity(obj, [], followup_budget=budget)
    audit = service._identity_audit(obj["id"])
    assert len(adapter.detail_calls) == calls
    assert budget.calls_left == calls_left - (calls - 3)
    assert audit["detail_review"]["followup_calls"] == calls - 3
    assert (state == "verified") == (calls == total)
    if calls_left == 2 or seconds_left < 1:
        assert audit["funnel"]["followup_deferred"] == "job_budget"
        assert service._retry_pending_detail_budget(audit, G.IdentityFollowupBudget())


def test_followup_cancellation_does_not_publish_a_verified_receipt(tmp_path):
    adapter, obj, _, _, identity = audit_fixture(tmp_path)
    adapter.search = lambda _: [identity, *[{**identity, "media_id": str(mid), "title": f"Other title {mid}"} for mid in range(101, 106)]]
    adapter.media_info = lambda candidate: adapter.detail_calls.append(candidate) or candidate
    service = G.GovernorService(tmp_path / "state", adapter)
    read = service._readonly_call

    def interrupt(job_id, label, function, *args, **kwargs):
        if label == "源身份候选补查":
            raise G.AuditCancelled
        return read(job_id, label, function, *args, **kwargs)

    service._readonly_call = interrupt
    with pytest.raises(G.AuditCancelled):
        service._resolve_identity(obj, [], followup_budget=G.IdentityFollowupBudget())
    assert len(adapter.detail_calls) == 3
    assert not service._identity_audit(obj["id"]) and adapter.preview_calls == 0
