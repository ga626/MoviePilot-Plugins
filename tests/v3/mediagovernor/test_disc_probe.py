"""One-leaf diagnosis: read-back fixtures, not a NAS acceptance receipt."""
import threading
from pathlib import Path

import pytest

from tests.v3.mediagovernor.test_v5 import G, LocalFixtureAdapter, run_local_fixture


@pytest.fixture
def saved_disc(tmp_path):
    adapter = LocalFixtureAdapter()
    root = tmp_path / "downloads" / "Disc.Title.2000"
    target = tmp_path / "library" / "Disc Title"
    for base in (root, target):
        (base / "BDMV" / "STREAM").mkdir(parents=True)
        for relative in ("BDMV/index.bdmv", "BDMV/STREAM/00001.m2ts"):
            (base / relative).write_bytes(b"same bytes do not prove same object")
    adapter.list_dir = lambda row: [adapter.get_item("local", str(child)) for child in Path(row["path"]).iterdir()]
    root_item = adapter.get_item("local", str(root))
    marker = adapter.get_item("local", str(root / "BDMV"))
    obj = {"id": G.stable_id(root), "label": "Disc Title", "root": root_item, "entries": [marker],
           "disc_title": "Disc.Title.2000", "complete": True, "fingerprint": G.fingerprint([root_item, marker])}
    adapter.preview_value = {"items": [{"source": str(root), "target": str(target), "success": True}],
                             "summary": {"total": 1, "success": 1, "failed": 0}}
    inv = G.Inventory([obj], [{"path": str(target.parent), "storage": "local"}], [], [])
    service = G.GovernorService(tmp_path / "state", adapter)
    run_local_fixture(service, inv)
    assert service.detail(obj["id"])["relations"]["disc_status"] == "checked"
    return service, obj, root / "BDMV" / "STREAM" / "00001.m2ts", target / "BDMV" / "STREAM" / "00001.m2ts"


@pytest.mark.parametrize(("shape", "presence", "kind", "relation", "source_reads"), [
    ("same", "present", "file", "same", 1),
    ("different", "present", "file", "different", 1),
    ("unknown_key", "present", "file", "unknown", 1),
    ("key_error", "present", "file", "unknown", 1),
    ("unknown_source", "present", "file", "unknown", 1),
    ("directory", "present", "dir", "unknown", 0),
    ("absent", "confirmed_absent", None, "unknown", 0),
    ("legacy_null", "unknown", None, "unknown", 0),
    ("bad_receipt", "unknown", None, "unknown", 0),
    ("timeout", "unknown", None, "unknown", 0),
])
def test_single_probe_keeps_target_and_relation_separate(saved_disc, shape, presence, kind, relation, source_reads):
    service, obj, source, target = saved_disc
    calls = []
    adapter = G.MoviePilotAdapter()
    adapter.supports_exact_absence = lambda storage: storage == "local" and shape != "legacy_null"
    adapter.host_version = service.adapter.host_version if hasattr(service.adapter, "host_version") else lambda: "unspecified_adapter"

    def read(storage, path):
        calls.append((storage, G.normal_path(path)))
        is_target = G.normal_path(path) == G.normal_path(target)
        assert G.normal_path(path) in {G.normal_path(source), G.normal_path(target)}
        if (is_target and shape in {"absent", "legacy_null"}) or (not is_target and shape == "unknown_source"):
            return None
        if is_target and shape == "timeout":
            raise TimeoutError("private " + str(target))
        return {"storage": storage, "path": str(source) if is_target and shape == "bad_receipt" else path,
                "type": "dir" if is_target and shape == "directory" else "file",
                "fileid": None if shape == "unknown_key" else "1:2" if is_target and shape == "different" else "1:1"}

    service.adapter = adapter
    adapter.get_item = read
    adapter.list_dir = adapter.preview = lambda *_: pytest.fail("probe must not enumerate or recompute preview")
    if shape == "key_error":
        def key_error(_):
            raise RuntimeError("private " + str(target))
        adapter.physical_key = key_error
    baseline = service.detail(obj["id"])
    receipt = service.disc_probe(obj["id"])
    assert receipt["path_match"]["status"] == "matched"
    assert (receipt["target"]["presence"], receipt["target"]["actual_type"], receipt["relation"]["status"]) == (presence, kind, relation)
    assert receipt["relation"]["independent_hardlink"] == "unknown"
    assert calls == [("local", G.normal_path(target))] + [("local", G.normal_path(source))] * source_reads
    assert receipt["repair_allowed"] is False
    assert "downloads" not in str(receipt) and "private" not in str(receipt)
    if shape == "timeout":
        assert receipt["target"]["reason"] == "timeout_or_read_slots_busy"
    assert service.detail(obj["id"]) == baseline


@pytest.mark.parametrize(("shape", "reason"), [
    ("different_relative", "saved_leaf_mismatch"),
    ("traversal", "saved_leaf_mismatch"),
    ("wrong_domain", "storage_unsupported"),
    ("stale", "snapshot_unavailable"),
    ("no_preview", "disc_preview_unavailable"),
    ("scan", "read_only_or_idle_required"),
    ("write_mode", "read_only_or_idle_required"),
])
def test_probe_declines_unbound_or_unsafe_requests(saved_disc, shape, reason):
    service, obj, _, _ = saved_disc
    if shape in {"different_relative", "traversal"}:
        relations = service.detail(obj["id"])["relations"]
        pair = next(row for row in relations["pairs"] if G.is_media_file(row["source"]))
        pair["target"]["path"] += "/../foreign.m2ts" if shape == "traversal" else ".different"
        pair["id"] = G.stable_id("local", pair["source"]["path"], "local", pair["target"]["path"])
        service.ledger.save_observation(obj["id"], "relations", True, obj["fingerprint"], relations)
    if shape in {"no_preview", "wrong_domain"}:
        preview = service.detail(obj["id"])["preview"]
        if shape == "wrong_domain":
            preview["items"][0]["target_storage"] = "remote"
        service.ledger.save_observation(obj["id"], "preview", shape != "no_preview", "edited", preview)
    if shape == "stale":
        service.ledger.execute("UPDATE objects SET dirty=1 WHERE id=?", (obj["id"],))
    if shape == "scan":
        service.ledger.update_job(service.ledger.current_job()["id"], status="running")
    if shape == "write_mode":
        service.read_only = False
    service.adapter.get_item = lambda *_: pytest.fail("invalid scope must not read a file")
    receipt = service.disc_probe(obj["id"])
    assert receipt["path_match"]["reason"] == reason
    assert receipt["target"]["presence"] == "unknown"
    assert receipt["strict_read_attempts"] == 0


def test_changed_snapshot_discards_readback(saved_disc):
    service, obj, _, target = saved_disc
    original = service.adapter.get_item

    def read(storage, path):
        if G.normal_path(path) == G.normal_path(target):
            service.ledger.update_job(service.ledger.current_job()["id"], status="running")
        return original(storage, path)

    service.adapter.get_item = read
    receipt = service.disc_probe(obj["id"])
    assert receipt["path_match"] == {"status": "unknown", "reason": "snapshot_changed"}
    assert receipt["target"]["presence"] == "unknown"
    assert "leaf_ref" not in receipt


def test_probe_timeout_does_not_force_a_late_target_into_the_receipt(saved_disc, monkeypatch):
    service, obj, _, target = saved_disc
    completed = threading.Event()
    unblock = threading.Event()
    original = service.adapter.get_item

    def read(storage, path):
        assert G.normal_path(path) == G.normal_path(target)
        try:
            unblock.wait(timeout=5)
            return original(storage, path)
        finally:
            completed.set()

    service.adapter.get_item = read
    monkeypatch.setattr(G, "DISC_PROBE_READ_SECONDS", 0.01)
    try:
        receipt = service.disc_probe(obj["id"])
        assert receipt["target"]["presence"] == "unknown"
        assert receipt["target"]["reason"] == "timeout_or_read_slots_busy"
        assert receipt["strict_read_attempts"] == 1 and not completed.is_set()
    finally:
        unblock.set()
        assert completed.wait(timeout=2)
    assert receipt["target"]["presence"] == "unknown"
