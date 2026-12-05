"""离线：用临时文件与公开接口形状复现 5.1.7 的对账缺陷。"""
from collections import Counter
from pathlib import Path

import pytest

from tests.v3.mediagovernor.test_adjudication import G, run_scan, storage_contract_fixture


@pytest.mark.parametrize("expected_exists,kind", [(False, "false_success"), (True, "additional_entrance")])
def test_explicit_category_conflict_differs_from_extra_entrance(tmp_path, expected_exists, kind):
    adapter, _, chain, obj, inv, targets, _ = storage_contract_fixture(tmp_path, linked=expected_exists)
    source = Path(obj["entries"][0]["path"])
    other_root = targets[0].parent.parent / "other"
    other_root.mkdir()
    other = other_root / targets[0].name
    other.hardlink_to(source)
    inv.library_roots[0].update(media_type="movie", media_category="A", media_category_id="a")
    inv.library_roots.append({"path": str(other_root), "storage": "local", "media_type": "movie",
                              "media_category": "B", "media_category_id": "b"})
    adapter.preview_value["items"][0]["directory_policy"] = {
        "status": "selected", "media_type": "movie", "category_id": "a", "category_basis": "explicit_fixed"}
    inv.histories = [{"src": str(source), "dest": str(other)}]
    counts = Counter()
    strict = chain.get_file_item_strict

    def count(storage, path):
        counts[path] += 1
        return strict(storage, path)

    chain.get_file_item_strict = count
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    all_rows = result["problems"] + result["confirmations"] + result.get("notices", [])
    assert {row["kind"] for row in all_rows} == {kind}
    file = service.detail(obj["id"])["adjudication"]["placement"]["files"][0]
    assert file["status"] == ("expected_associated" if expected_exists else "misplaced")
    assert file["other_associated"] == 1
    assert set(counts.values()) == {1}
    metrics = result["status"]["metrics"]
    assert metrics["pairs"]["strict_reads"] == len(counts)
    assert metrics["pairs"]["strict_reused"] >= 1
    assert metrics["readonly_residual"] == 0
    assert not adapter.rebuild_calls


def test_target_occupied_does_not_become_missing(tmp_path):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path, linked=False)
    targets[0].write_bytes(b"different physical file")
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert [row["kind"] for row in result["problems"]] == ["target_occupied"]
    assert not adapter.rebuild_calls
    assert service.detail(obj["id"])["adjudication"]["placement"]["files"][0]["status"] == "target_occupied"


@pytest.mark.parametrize("effective_preview", [False, True])
def test_missing_with_alternate_does_not_guess_category_from_path(tmp_path, effective_preview):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path, linked=False)
    other = targets[0].parent / "anime" / targets[0].name
    other.parent.mkdir()
    other.hardlink_to(Path(obj["entries"][0]["path"]))
    inv.histories = [{"src": obj["entries"][0]["path"], "dest": str(other)}]
    if effective_preview:
        inv.library_roots[0].update(library_category_folder=True)
        adapter.preview_value["items"][0]["directory_policy"] = {
            "status": "selected", "media_type": "movie", "category_id": "expected",
            "category_basis": "official_effective", "effective_category_id": "expected",
            "policy_revision": "fixture-policy",
        }
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert {row["kind"] for row in result["problems"]} == {"expected_target_missing"}
    assert not result["confirmations"]
    file = service.detail(obj["id"])["adjudication"]["placement"]["files"][0]
    assert file["expected_missing"] and file["other_associated"] == 1
    assert file["classification"]["status"] == "boundary_unproven"
    if effective_preview:
        assert file["classification"]["effective_id"] == "expected"
        assert file["classification"]["expected_id"] is None


def test_expected_relation_is_checked_after_weak_budget_exhausted(tmp_path, monkeypatch):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path)
    other = targets[0].with_name("other.mkv")
    other.hardlink_to(Path(obj["entries"][0]["path"]))
    inv.histories = [{"src": obj["entries"][0]["path"], "dest": str(other)}]
    monkeypatch.setattr(G, "MAX_RELATION_CHECKS_PER_OBJECT", 1)
    monkeypatch.setattr(G, "MAX_RELATION_PAIRS", 1)
    service = G.GovernorService(tmp_path / "state", adapter)
    result = run_scan(service, inv)
    assert len(result["normal"]) == 1 and not result["problems"]
    assert result["status"]["metrics"]["pairs"]["checked_pairs"] == 2


def test_incremental_uses_old_index_only_as_scope_limited_candidates(tmp_path):
    adapter, _, _, obj, inv, targets, _ = storage_contract_fixture(tmp_path)
    roots = [{"path": str(targets[0].parent), "storage": "local", "type": "dir"}]
    downloads = [{"path": str(Path(obj["entries"][0]["path"]).parent), "storage": "local", "type": "dir"}]
    entries = Counter()
    adapter.directories = lambda kind: roots if kind == "library" else downloads
    adapter.histories = lambda: []

    def listing(root):
        entries[root["path"]] += 1
        return [adapter.get_item("local", str(path)) for path in Path(root["path"]).iterdir()]

    adapter.list_dir = listing
    service = G.GovernorService(tmp_path / "state", adapter)
    for mode in ("full", "incremental"):
        service._run(service.ledger.begin_job(mode), mode, None)
        result = service.findings()
        assert result["status"]["job"]["status"] == "completed"
        assert result["coverage"]["library_complete"] == (mode == "full")
    assert entries[roots[0]["path"]] == 1
    assert entries[downloads[0]["path"]] == 2
    assert result["status"]["library"]["cached"]
    assert not service._cached_library([{**roots[0], "media_category_id": "new-policy"}])
