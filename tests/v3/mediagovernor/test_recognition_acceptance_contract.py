"""跨形状识别关回归；使用临时文件及替身宿主，不是 NAS 验收。"""
from pathlib import Path

import pytest

from tests.v3.mediagovernor.test_adjudication import G, run_scan, storage_contract_fixture
from tests.v3.mediagovernor.test_automatic_audit import audit_fixture


@pytest.mark.parametrize("reverse", [False, True])
def test_duplicate_search_identity_does_not_overwrite_year_before_detail(tmp_path, reverse):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    rows = [identity, {**identity, "year": "2002", "aliases": ["Alternate title"]}]
    adapter.search = lambda _: list(reversed(rows)) if reverse else rows
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert len(result["normal"]) == 1
    assert len(adapter.detail_calls) == 1
    assert service.detail(obj["id"])["identity"]["media_id"] == identity["media_id"]


@pytest.mark.parametrize("reverse", [False, True])
def test_conflicting_search_year_does_not_override_actual_detail(tmp_path, reverse):
    adapter, obj, inv, _, identity = audit_fixture(tmp_path)
    rows = [identity, {**identity, "year": "2002"}]
    adapter.search = lambda _: list(reversed(rows)) if reverse else rows
    adapter.database["year"] = "2002"
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert len(adapter.detail_calls) == 1
    assert not result["normal"] and not result["problems"]
    assert service.detail(obj["id"])["identity_state"] == "candidate"


@pytest.mark.parametrize("alternate", [False, True])
def test_proven_current_gap_is_neither_unknown_nor_historical_failure(tmp_path, alternate):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path, linked=False)
    if alternate:
        other = targets[0].parent / "another" / targets[0].name
        other.parent.mkdir()
        other.hardlink_to(Path(obj["entries"][0]["path"]))
        inv.histories = [{"src": obj["entries"][0]["path"], "dest": str(other)}]
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert [row["kind"] for row in result["problems"]] == ["expected_target_missing"]
    assert not result["confirmations"] and not result["normal"]
    detail = service.detail(obj["id"])
    file = detail["adjudication"]["placement"]["files"][0]
    assert file["expected_missing"] and file["other_associated"] == int(alternate)
    assert file["historical_execution"] == "unknown"
    assert not detail["adjudication"]["eligibility"]["repair_allowed"]
    assert not adapter.rebuild_calls


def test_cached_scope_notice_does_not_become_an_object_finding_or_hide_disc_reason(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path)
    obj["entries"] = [{"path": obj["root"]["path"] + "/BDMV", "name": "BDMV",
                       "storage": "local", "type": "dir"}]
    obj["fingerprint"] = G.fingerprint(obj["entries"])
    adapter.search = lambda _: []
    service = G.GovernorService(tmp_path / "state", adapter)
    inv.library = {"complete": True, "cached": False, "file_count": 0, "snapshot": "fixture"}
    cold = run_scan(service, inv)
    inv.library = {**inv.library, "complete": False, "cached": True}
    warm = run_scan(service, inv)
    def reasons(result):
        return {row["kind"]: row["reason"] for row in result["confirmations"]}
    assert reasons(warm) == reasons(cold)
    assert "原盘" in reasons(warm)["relation_confirmation"]
    assert "identity_confirmation" in reasons(warm)
    assert not warm["problems"] and not warm["normal"]


def test_partial_preview_preserves_other_proven_missing_target(tmp_path):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path, series=True)
    adapter.preview_value["items"][0]["target"] = ""
    targets[1].unlink()
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert "preview_unresolved" in {row["kind"] for row in result["errors"]}
    assert "expected_target_missing" in {row["kind"] for row in result["problems"]}
    rows = service.detail(obj["id"])["adjudication"]["placement"]["files"]
    assert sum(row["status"] == "expected_missing" for row in rows) == 1
    assert sum(row["status"] == "expected_associated" for row in rows) == 8
    assert not result["normal"] and not adapter.rebuild_calls


@pytest.mark.parametrize("anchors,allowed", [
    ([(None, 1), (None, 2)], False),
    ([(2, 1), (2, 1)], False),
    ([(1, 1), (2, 2)], False),
    ([(2, 1), (2, 2)], True),
])
def test_bare_episode_requires_two_distinct_known_same_season_anchors(monkeypatch, anchors, allowed):
    # 直接模拟 SDK 的字段形状，不把文件名解析器的默认值当季集证据。
    names = ["Example anchor A.mkv", "Example anchor B.mkv", "Example 03 1080p.mkv"]
    parts = {name: {"hints": ["Example"], "hint": "Example", "year": "", "parsed": True,
                    "season": season, "episode": episode}
             for name, (season, episode) in zip(names, [*anchors, (None, None)])}
    with monkeypatch.context() as patch:
        patch.setattr(G, "parsed_name", lambda name: parts[name])
        tail = G.container_names([{"name": name} for name in names])[-1]
    assert bool(tail.get("mapping_inferred")) is allowed
    if allowed:
        assert (tail["season"], tail["episode"]) == (2, 3)


def test_explicit_season_without_episode_is_identity_evidence_not_mapping_completion(tmp_path):
    adapter, obj, inv, _, _ = audit_fixture(tmp_path, series=True)
    # 有明确季度上下文，但最后一个文件没有可确定的集号。
    obj["entries"][-1]["name"] = "Cyberpunk.Edgerunners.2022.S01.1080p.mkv"
    assert G.parsed_name(obj["entries"][-1]["name"])["episode"] is None
    assert G.parsed_name(obj["entries"][-1]["name"])["season"] == 1
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    verdict = service.detail(obj["id"])["adjudication"]
    assert verdict["identity"]["decision"] == "verified"
    assert verdict["mapping"]["status"] == "partial"
    assert sum(row["status"] == "complete" for row in verdict["mapping"]["per_file"]) == 9
    assert not result["normal"] and not adapter.rebuild_calls


def test_single_target_change_is_observed_even_with_reusable_identity(tmp_path):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path)
    service = G.GovernorService(tmp_path / "state", adapter)
    assert run_scan(service, inv)["normal"]
    assert run_scan(service, inv)["normal"]
    targets[0].unlink()  # 只修改 pytest 临时目录；不是 NAS 变化测试。
    result = run_scan(service, inv)
    assert [row["kind"] for row in result["problems"]] == ["expected_target_missing"]
    assert not result["normal"]
    assert len(adapter.search_calls) == len(adapter.detail_calls) == 1
    assert adapter.ai_calls == 0 and not adapter.rebuild_calls
