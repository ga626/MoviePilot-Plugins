"""跨层不变量、公开能力边界与AI零网络回放；不是NAS验收。"""
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import pytest

from tests.v3.mediagovernor.test_v5 import G
from tests.v3.mediagovernor.test_automatic_audit import audit_fixture
from tests.v3.mediagovernor.test_identity_confirmation import run_scan


def test_supported_identity_survives_unknown_competitor_and_keeps_physical(tmp_path):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    inv.histories = [{"src": obj["entries"][0]["path"], "dest": adapter.preview_value["items"][0]["target"]}]
    adapter.search = lambda _: [identity, {**identity, "media_id": "900", "year": ""}]
    adapter.media_info = lambda value: deepcopy(adapter.database) if value["media_id"] == identity["media_id"] else {**adapter.database, "media_id": "900", "year": ""}
    service = G.GovernorService(tmp_path / "state", adapter)
    run_scan(service, inv)
    detail = service.detail(obj["id"])
    layers = detail["adjudication"]
    assert layers["identity"]["decision"] == "supported"
    assert layers["identity"]["unknown_competitors"]
    assert detail["supported_candidates"][0]["identity"]["media_id"] == identity["media_id"]
    assert layers["physical"]["verified_pairs"] == 1
    assert not layers["eligibility"]["normal_allowed"]
    assert adapter.preview_calls == adapter.ai_calls == 0


def test_wrong_title_missing_year_does_not_veto_supported_candidate(tmp_path):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    adapter.search = lambda _: [identity, {**identity, "media_id": "900", "year": ""}]
    adapter.media_info = lambda value: deepcopy(adapter.database) if value["media_id"] == identity["media_id"] else {**adapter.database, "media_id": "900", "year": "", "title": "Different Work"}
    service = G.GovernorService(tmp_path / "state", adapter)
    assert len(run_scan(service, inv)["normal"]) == 1
    assert service.detail(obj["id"])["adjudication"]["identity"]["decision"] == "verified"


def test_budget_retains_supported_and_unchecked(tmp_path):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    # 超过首轮与有界补查的合计预算；不能因新增补查撤回已支持证据。
    total = G.MAX_IDENTITY_DETAILS + G.MAX_IDENTITY_FOLLOWUPS_PER_OBJECT + 1
    adapter.search = lambda _: [identity, *[{**identity, "media_id": str(n)} for n in range(500, 500 + total - 1)]]
    adapter.media_info = lambda value: deepcopy(adapter.database) if value["media_id"] == identity["media_id"] else {**adapter.database, "media_id": value["media_id"], "title": "Different Work"}
    service = G.GovernorService(tmp_path / "state", adapter)
    run_scan(service, inv)
    decision = service.detail(obj["id"])["adjudication"]["identity"]
    assert decision["decision"] == "supported"
    assert decision["coverage"]["details_pending"] > 0
    assert decision["supported_candidates"]


@pytest.mark.parametrize("case", ["verified", "detail_conflict", "partial", "different_ids"])
def test_explicit_source_id_uses_provider_detail_without_name_search(tmp_path, case):
    multi = case in {"partial", "different_ids"}
    adapter, obj, _, _, original = audit_fixture(tmp_path, series=multi)
    first = obj["entries"][0]
    first["name"] = Path(first["path"]).stem + f" {{tmdb-{original['media_id']}}}.mkv"
    if case == "different_ids":
        second = obj["entries"][1]
        second["name"] = Path(second["path"]).stem + " {tmdb-867}.mkv"
    if case == "detail_conflict":
        adapter.database["media_id"] = "867"
    service = G.GovernorService(tmp_path / "state", adapter)
    identity, _, reason = service._verify_source_identity(obj, None)
    assert adapter.search_calls == []
    assert not service._query_packet(obj)["eligible"]
    if case == "verified":
        assert not reason and identity["media_id"] == original["media_id"]
        assert len(adapter.detail_calls) == 1
    elif case == "detail_conflict":
        assert not identity and reason == "database_detail_contract"
        assert len(adapter.detail_calls) == 1
    else:
        assert not identity and reason == "source_identifier_ambiguous"
        assert not adapter.detail_calls


def test_mapping_unknown_does_not_revoke_identity_or_relations(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path, series=True)
    adapter.preview_value["items"][0]["target"] = adapter.preview_value["items"][0]["target"].replace("S01E01", "S02E01")
    service = G.GovernorService(tmp_path / "state", adapter)
    run_scan(service, inv)
    detail = service.detail(obj["id"])
    assert detail["adjudication"]["identity"]["decision"] == "verified"
    assert detail["adjudication"]["mapping"]["status"] == "partial"
    assert detail["adjudication"]["physical"]["verified_pairs"] >= 9
    rows = detail["adjudication"]["mapping"]["per_file"]
    assert sum(row["status"] == "complete" for row in rows) == 9
    assert sum(row["status"] == "conflict" for row in rows) == 1
    placement = detail["adjudication"]["placement"]["files"]
    assert sum(row["status"] == "expected_associated" for row in placement) == 9
    assert sum(row["status"] == "mapping_pending" for row in placement) == 1


def test_one_empty_official_target_does_not_erase_other_entries(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path, series=True)
    adapter.preview_value["items"][0]["target"] = ""
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert not result["normal"] and not result["problems"]
    assert "preview_unresolved" in {row["kind"] for row in result["errors"]}
    files = service.detail(obj["id"])["adjudication"]["placement"]["files"]
    assert sum(row["status"] == "expected_associated" for row in files) == 9
    assert sum(row["status"] == "not_checked" for row in files) == 1


@pytest.mark.parametrize("field,value", [("job_id", "older-job"), ("basis", "older-source"), ("schema_version", "old-revision")])
def test_old_snapshot_cannot_supply_current_normal(tmp_path, field, value):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path)
    service = G.GovernorService(tmp_path / "state", adapter)
    assert run_scan(service, inv)["normal"]
    snapshot = service.detail(obj["id"])["adjudication"]
    snapshot[field] = value
    service.ledger.save_observation(obj["id"], "adjudication_v1", True, obj["fingerprint"], snapshot)
    assert not service.findings()["normal"]


def test_public_samefile_is_not_independent_hardlink_proof(tmp_path):
    _, obj, _, targets, _ = audit_fixture(tmp_path)
    adapter = G.MoviePilotAdapter()
    adapter.get_item = lambda storage, path: {"path": path, "storage": storage, "type": "file"}
    result = adapter.relationship(obj["entries"][0], {"storage": "local", "path": str(targets[0]), "type": "file"})
    assert result["same_object"] is True
    assert result["status"] == "unproven" and result["link_kind"] == "unsupported"
    assert adapter.physical_key(obj["entries"][0]) is None


def test_unknown_empty_storage_response_never_becomes_missing(tmp_path):
    adapter, obj, inv, targets, _ = audit_fixture(tmp_path)
    targets[0].unlink()
    adapter.absence_is_authoritative = False
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert not result["problems"]
    assert service.detail(obj["id"])["adjudication"]["physical"]["missing_pairs"] == 0


def storage_contract_fixture(tmp_path, *, strict_receipt=True, linked=True, series=False):
    adapter, obj, inv, targets, identity = audit_fixture(tmp_path, linked=linked, series=series)
    production = G.MoviePilotAdapter()

    def strict(storage, path):
        try:
            info = path.stat()
        except FileNotFoundError:
            return None
        return {"path": str(path), "storage": storage, "type": "dir" if path.is_dir() else "file",
                "size": info.st_size, "fileid": f"{info.st_dev}:{info.st_ino}"}

    chain = SimpleNamespace(get_file_item_strict=strict)
    production._loaded = {"storage": chain, "strict_receipt": strict_receipt}
    adapter.get_item = production.get_item
    adapter.relationship = production.relationship
    adapter.physical_key = production.physical_key
    adapter.supports_exact_absence = production.supports_exact_absence
    adapter.absence_is_authoritative = False
    obj["entries"] = [strict("local", Path(row["path"])) for row in obj["entries"]]
    return adapter, production, chain, obj, inv, targets, identity


@pytest.mark.parametrize("case", ["strict", "legacy", "unmounted", "io_error"])
def test_precise_absence_is_scoped_and_never_an_execution_claim(tmp_path, case):
    adapter, _, chain, obj, inv, targets, _ = storage_contract_fixture(
        tmp_path, strict_receipt=case != "legacy", linked=False)
    if case == "unmounted":
        targets[0].parent.rmdir()
    elif case == "io_error":
        original = chain.get_file_item_strict

        def failed(storage, path):
            if path == targets[0]:
                raise OSError("temporarily unavailable")
            return original(storage, path)

        chain.get_file_item_strict = failed

    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert not result["normal"]
    assert {row["kind"] for row in result["problems"]} == ({"expected_target_missing"} if case == "strict" else set())
    pair = service.detail(obj["id"])["relations"]["pairs"][0]
    assert pair["status"] == {"strict": "missing", "legacy": "unproven", "unmounted": "unproven", "io_error": "read_error"}[case]
    assert "expected_target_missing" not in {row["kind"] for row in result["confirmations"]}
    assert not adapter.rebuild_calls


def test_readonly_placement_uses_public_id_but_does_not_approve_cleanup(tmp_path):
    adapter, production, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path)
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert len(result["normal"]) == 1 and not result["problems"] and not result["confirmations"]
    assert "独立硬链接类型未证实" in result["normal"][0]["reason"]
    detail = service.detail(obj["id"])
    physical = detail["adjudication"]["physical"]
    assert physical["expected_associated"] == physical["link_type_unverified_pairs"] == 1
    assert physical["verified_pairs"] == 0 and not detail["adjudication"]["eligibility"]["repair_allowed"]
    pair = detail["relations"]["pairs"][0]
    assert pair["method"] == "local_fileitem_id" and pair["status"] == "unproven"
    assert not production.physical_key({**obj["entries"][0], "storage": "smb#other"})
    targets[0].unlink()
    targets[0].write_bytes(b"video fixture 1")
    unrelated = run_scan(service, inv)
    assert not unrelated["normal"]
    assert service.detail(obj["id"])["adjudication"]["physical"]["same_object_pairs"] == 0


def test_official_id_finds_other_location_without_promoting_link_type(tmp_path):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path, linked=False)
    wrong_root = tmp_path / "library" / "tv"
    wrong_root.mkdir()
    wrong = wrong_root / targets[0].name
    wrong.hardlink_to(Path(obj["entries"][0]["path"]))
    unrelated = wrong_root / "same-size.mkv"
    unrelated.write_bytes(wrong.read_bytes())
    inv.library_roots.append({"path": str(wrong_root), "storage": "local", "name": "电视剧", "media_type": "tv"})
    service = G.GovernorService(tmp_path / "state", adapter)
    snapshot = "fresh-local-listing"
    service.ledger.index_library_rows(snapshot, [
        {**item, "_physical_key": adapter.physical_key(item)}
        for item in (adapter.get_item("local", str(wrong)), adapter.get_item("local", str(unrelated)))
    ])
    inv.library = {"id": snapshot, "complete": True, "file_count": 2, "fingerprint": snapshot}
    result = run_scan(service, inv)
    assert [row["kind"] for row in result["problems"]] == ["false_success"]
    detail = service.detail(obj["id"])
    assert {Path(pair["target"]["path"]).parent.name for pair in detail["relations"]["pairs"]} == {"movie", "tv"}
    assert len(detail["relations"]["pairs"]) == 2
    physical = detail["adjudication"]["physical"]
    assert physical["expected_missing"] == physical["other_associated"] == 1
    assert physical["verified_pairs"] == 0 and not detail["adjudication"]["eligibility"]["repair_allowed"]


def test_host_upgrade_recomputes_preview_without_discarding_identity(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path)
    version = ["v3.0.0"]
    adapter.host_version = lambda: version[0]
    service = G.GovernorService(tmp_path / "state", adapter)
    assert run_scan(service, inv)["normal"]
    assert run_scan(service, inv)["normal"]
    assert adapter.preview_calls == 1
    version[0] = "v3.3.0"
    assert run_scan(service, inv)["normal"]
    assert adapter.preview_calls == 2
    assert len(adapter.search_calls) == 1
    assert service.detail(obj["id"])["identity_state"] == "verified"


@pytest.mark.parametrize("root_available", [True, False])
def test_empty_listing_is_not_coverage_without_reading_directory_back(tmp_path, root_available):
    _, production, chain, _, _, _, _ = storage_contract_fixture(tmp_path)
    root = tmp_path / "empty"
    if root_available:
        root.mkdir()
    production._loaded["FileItem"] = SimpleNamespace
    chain.list_files = lambda _: []
    request = {"path": str(root), "storage": "local", "type": "dir"}
    if root_available:
        assert production.list_dir(request) == []
    else:
        with pytest.raises(RuntimeError, match="目录状态未证实"):
            production.list_dir(request)


@pytest.mark.parametrize("case", ["strict", "legacy", "root_unavailable"])
def test_selected_read_only_check_keeps_existing_record_on_ambiguous_source_absence(tmp_path, case):
    adapter, _, chain, obj, inv, _, _ = storage_contract_fixture(tmp_path, strict_receipt=case != "legacy")
    source = Path(obj["root"]["path"])
    adapter.directories = lambda kind: ([{"path": str(source.parent), "storage": "local"}]
                                       if kind == "download" else inv.library_roots)
    service = G.GovernorService(tmp_path / "state", adapter)
    assert run_scan(service, inv)["normal"]
    original = chain.get_file_item_strict
    absent = {source, source.parent} if case == "root_unavailable" else {source}
    chain.get_file_item_strict = lambda storage, path: None if path in absent else original(storage, path)
    job = service.ledger.begin_job("incremental")
    if case == "strict":
        assert not service._discover_selected(job, [obj["id"]]).objects
    else:
        with pytest.raises(ValueError, match="不存在|不可读"):
            service._discover_selected(job, [obj["id"]])
    assert service.detail(obj["id"])["identity_state"] == "verified"


@pytest.mark.parametrize("name", ["1924.S01E01.mkv", "1984.1080p.mkv", "2001.1968.BluRay.mkv"])
def test_numeric_title_is_not_eaten_as_year(name):
    parsed = G.parsed_name(name)
    assert name[:4] in parsed["hints"]
    assert parsed["year"] != name[:4]


def test_clean_query_never_calls_ai_even_when_database_is_empty(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path)
    adapter.search = lambda _: []
    service = G.GovernorService(tmp_path / "state", adapter, ai_enabled=True)
    run_scan(service, inv)
    assert adapter.ai_calls == 0


def test_source_span_output_rejects_hallucination():
    packet = {"fragments": [{"ref": "f0", "text": "[group] Some.Movie [1080p]"}]}
    value = {"queries": [{"text": "Some Movie", "spans": [{"ref": "f0", "start": 8, "end": 18}]}]}
    assert G.validate_queries(value, packet) == ["Some Movie"]
    value["queries"][0]["text"] = "Invented title"
    with pytest.raises(ValueError, match="source_grounded"):
        G.validate_queries(value, packet)


def test_extraction_does_not_emit_paths_or_trigger_on_numeric_title():
    assert not G.extraction_packet(["1924.mkv"], usable_titles=["1924"], complete=True)["eligible"]
    assert not G.extraction_packet(["https://private.invalid/token=secret"], usable_titles=[], complete=True)["eligible"]
    assert not G.extraction_packet(["broken"], usable_titles=[], complete=False)["eligible"]


def test_disc_source_uses_same_query_contract(tmp_path):
    obj = {"root": {"name": "Example.Film.2020", "type": "dir"}, "entries": [{"name": "BDMV", "type": "dir"}], "complete": True}
    evidence, reason = G.source_identity_evidence(obj)
    assert not reason and evidence["titles"] and evidence["title_groups"]


@pytest.mark.parametrize("error,kind", [(TimeoutError(), "timeout"), (NotImplementedError(), "unsupported"), (ValueError(), "format_error"), (ConnectionError(), "network_error")])
def test_query_errors_stay_in_query_layer(error, kind):
    assert G.query_error_kind(error) == kind


@pytest.mark.parametrize("code,kind", [(401, "authentication_error"), (402, "quota_exhausted"), (403, "permission_error"), (429, "rate_limited"), (404, "endpoint_or_model_unavailable")])
def test_query_provider_errors_do_not_expose_response(code, kind):
    error = RuntimeError("private upstream body")
    error.status_code = code
    assert G.query_error_kind(error) == kind


def test_missing_parser_terms_can_trigger_real_packet_without_override(tmp_path):
    adapter, obj, _, _, _ = audit_fixture(tmp_path)
    obj["root"] = {"name": "[1080p] ???", "type": "dir"}
    obj["entries"] = [{"name": "[1080p] ???.mkv", "type": "file", "path": "/fixture/source/[1080p] ???.mkv"}]
    service = G.GovernorService(tmp_path / "state", adapter)
    packet = service._query_packet(obj)
    assert packet["eligible"] and packet["reason"] == "no_usable_query"
    assert all("/" not in row["text"] for row in packet["fragments"])


def test_query_details_failure_is_bounded_across_queries(tmp_path):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    service = G.GovernorService(tmp_path / "state", adapter, ai_enabled=True)
    service._resolve_identity = lambda *args, **kwargs: G.IdentityResolution("candidate", {}, [], "needs_user_confirmation")
    service._query_packet = lambda _: {"eligible": True, "reason": "no_usable_query", "fragments": [{"ref": "f0", "text": "Title"}]}
    adapter.ai_queries_batch = lambda items: G.QueryResults({items[0][0]: ["Title", "Other"]}, {"total_tokens": 9})
    adapter.search = lambda query: [{**identity, "media_id": str(n)} for n in range(10 if query == "Title" else 20, 30)]
    calls = []
    def fail(candidate):
        calls.append(candidate)
        raise TimeoutError("fixture")
    adapter.media_info = fail
    run_scan(service, inv)
    receipt = service.detail(obj["id"])["query_extraction"]
    assert len(calls) == G.MAX_IDENTITY_DETAILS
    assert receipt["details_budget_exhausted"]
    assert receipt["details_errors"] == G.MAX_IDENTITY_DETAILS
    assert receipt["usage"] == {"total_tokens": 9}
    assert adapter.preview_calls == 0 and adapter.rebuild_calls == []


def test_projection_with_collected_receipts_does_not_read_again(tmp_path):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    service = G.GovernorService(tmp_path / "state", adapter)
    run_scan(service, inv)
    detail = service.detail(obj["id"])
    def forbidden(*args, **kwargs):
        raise AssertionError("projection attempted IO")
    service._complete_relations = service._identity_audit = forbidden
    adapter.get_item = adapter.relationship = adapter.search = adapter.preview = forbidden
    result = service._findings(obj, [], "verified", identity, detail["preview"], inv,
        collected=detail["relations"], identity_audit=detail["identity_audit"])
    assert result == []
