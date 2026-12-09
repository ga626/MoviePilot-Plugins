"""Installed review-desk regressions. Synthetic records only; no NAS or provider calls."""
import json
import pytest
from tests.v3.mediagovernor.test_v5 import G
from tests.v3.mediagovernor.test_source_translation import seeded
from tests.v3.mediagovernor.test_catalog_names import db_row


def test_director_job_is_not_inferred_from_host_field_or_department():
    from app.sdk.media import MediaInfo
    from app.schemas.types import MediaSource, MediaType
    media = MediaInfo(media_source=MediaSource.TMDB, media_id="9", type=MediaType.MOVIE,
        directors=[{"name": "Director A", "job": "Director"},
                   {"name": "Writer B", "job": "Writer"},
                   {"name": "Editor C", "job": "Editor"},
                   {"name": "Producer D", "job": "Producer"},
                   {"name": "Assistant E", "job": "Assistant Director", "department": "Directing"},
                   {"name": "Director A", "job": "Director"},
                   {"name": "Legacy Director"}, "Old String Director"])
    record = G.public_identity(G.identity_from_media(media))
    assert record["directors"] == ["Director A", "Legacy Director", "Old String Director"]
    assert G.candidate_display_fields({"directors": [{"name": "Only writer", "job": "Writer"}]}) == {}


def year_case(tmp_path):
    svc, _, _ = seeded(tmp_path, True)
    name = "Evening.Tide.2022.GER.1080p.mkv"
    entry = dict(storage="local", type="file", name=name, path="/fixture/" + name)
    fp = G.fingerprint([entry])
    ref = G.stable_id("local", entry["path"])
    svc.ledger.upsert_object(dict(id="case", label="fixture", entries=[entry], fingerprint=fp))
    rows = [db_row(1, "新版片名", "Evening Tide", "2022", "movie"),
            db_row(2, "旧版片名", "Evening Tide", "", "movie")]
    svc.ledger.save_identity("case", "candidate", fp, {}, rows, "manual_database")
    svc._translator.translate = lambda _: pytest.fail("catalog competition must not ask AI to choose")
    return svc, fp, ref, rows


def test_unknown_year_is_checked_once_before_excluding_same_name_competitor(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    calls = []
    def info(c):
        calls.append(G.identity_key(c))
        return {**c, "year": "1997"}
    svc.adapter.media_info = info
    before = svc.ledger.one("SELECT * FROM identities WHERE object_id='case'")
    for _ in range(2):
        reply = svc.translate_source("case", fp, [ref])
        assert reply["catalog_names"][ref]["title"] == "新版片名"
        assert not reply["ambiguous_refs"]
    assert calls == ["themoviedb:2:movie"]
    assert svc.ledger.one("SELECT * FROM identities WHERE object_id='case'") == before
    assert not svc.adapter.preview_calls and not svc.adapter.rebuild_calls


@pytest.mark.parametrize("mode", ["missing", "error", "wrong_identity", "budget"])
def test_unresolved_year_remains_retryable_and_does_not_become_a_false_homonym(tmp_path, monkeypatch, mode):
    svc, fp, ref, rows = year_case(tmp_path)
    def info(c):
        if mode == "error": raise TimeoutError("private detail")
        return {**c, **({"year": "1997", "media_id": "foreign"} if mode == "wrong_identity" else {})}
    svc.adapter.media_info = info
    if mode == "budget": monkeypatch.setattr(G, "MAX_NAME_DETAILS", 0)
    reply = svc.translate_source("case", fp, [ref])
    assert not reply["catalog_names"] and not reply["translations"]
    assert reply["unresolved_refs"] == [ref]
    assert ref not in reply["done_refs"] and ref not in reply["ambiguous_refs"]
    assert "private" not in json.dumps(reply)


def test_complete_details_still_preserve_real_ambiguity_and_stale_source(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    svc.adapter.media_info = lambda c: {**c, "year": "2022"}
    reply = svc.translate_source("case", fp, [ref])
    assert reply["ambiguous_refs"] == [ref] and not reply["catalog_names"]
    svc, fp, ref, rows = year_case(tmp_path / "stale")
    def removed(c):
        svc.ledger.execute("UPDATE objects SET status='REMOVED' WHERE id='case'")
        return {**c, "year": "1997"}
    svc.adapter.media_info = removed
    assert svc.translate_source("case", fp, [ref])["status"] == "stale"


def test_catalog_detail_budget_deduplicates_keys_and_excludes_unrelated_names(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    rows += [db_row(i, "待查片名", "Evening Tide", "", "movie") for i in range(3, 8)]
    rows += [rows[1], db_row(10, "其他片名", "Other", "", "movie")]
    svc.ledger.save_identity("case", "candidate", fp, {}, rows, "manual_database")
    calls = []
    def info(c):
        calls.append(G.identity_key(c))
        return {**c, "year": "1997"}
    svc.adapter.media_info = info
    reply = svc.translate_source("case", fp, [ref])
    assert len(calls) == len(set(calls)) == G.MAX_NAME_DETAILS
    assert "themoviedb:10:movie" not in calls
    assert reply["unresolved_refs"] == [ref] and not reply["catalog_names"]


def test_year_detail_with_missing_names_does_not_erase_competing_identity(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    svc.adapter.media_info = lambda c: {k: v for k, v in dict(c, year="2022").items() if k not in {"title", "original_title"}}
    reply = svc.translate_source("case", fp, [ref])
    assert reply["ambiguous_refs"] == [ref] and not reply["catalog_names"]


@pytest.mark.parametrize("year", ["unknown", "2022-01-01", " "])
def test_invalid_year_is_missing_evidence_not_a_mismatch(tmp_path, year):
    svc, fp, ref, rows = year_case(tmp_path)
    rows[1]["year"] = year
    svc.ledger.save_identity("case", "candidate", fp, {}, rows, "manual_database")
    svc.adapter.media_info = lambda c: {**c, "year": "2022"}
    reply = svc.translate_source("case", fp, [ref])
    assert reply["ambiguous_refs"] == [ref] and not reply["catalog_names"]


def test_missing_year_can_retry_and_success_cache_is_bound_to_candidate_snapshot(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    calls = []
    answers = ["", "1997", "2022"]
    def info(c):
        calls.append(G.identity_key(c))
        return {**c, "year": answers.pop(0)}
    svc.adapter.media_info = info
    assert svc.translate_source("case", fp, [ref])["unresolved_refs"] == [ref]
    assert ref in svc.translate_source("case", fp, [ref])["catalog_names"]
    assert ref in svc.translate_source("case", fp, [ref])["catalog_names"]
    rows[0]["aliases"] = ["Another saved name"]
    svc.ledger.save_identity("case", "candidate", fp, {}, rows, "manual_database")
    assert svc.translate_source("case", fp, [ref])["ambiguous_refs"] == [ref]
    assert len(calls) == 3


def test_year_reads_share_one_deadline_and_discard_late_answers(tmp_path, monkeypatch):
    import threading
    svc, fp, ref, rows = year_case(tmp_path)
    entered, release, finished = threading.Event(), threading.Event(), threading.Event()
    def info(c):
        entered.set()
        release.wait(5)
        finished.set()
        return {**c, "year": "1997"}
    svc.adapter.media_info = info
    monkeypatch.setattr(G, "NAME_DETAIL_TIMEOUT_SECONDS", 0.05)
    try:
        reply = svc.translate_source("case", fp, [ref])
        assert entered.is_set() and not finished.is_set()
        assert reply["unresolved_refs"] == [ref] and not reply["catalog_names"]
    finally:
        release.set()
        assert finished.wait(2)
    assert not svc._name_detail_cache


def test_changed_candidates_during_year_lookup_stop_before_model_fallback(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    svc.ledger.save_identity("case", "candidate", fp, {}, rows[1:], "manual_database")
    def info(c):
        svc.ledger.save_identity("case", "candidate", fp, {}, [rows[0]], "manual_database")
        return {**c, "year": "1997"}
    svc.adapter.media_info = info
    assert svc.translate_source("case", fp, [ref])["status"] == "stale"


def test_successful_year_cache_expires(tmp_path):
    svc, fp, ref, rows = year_case(tmp_path)
    svc.adapter.media_info = lambda c: {**c, "year": "1997"}
    assert ref in svc.translate_source("case", fp, [ref])["catalog_names"]
    for key, (when, year) in svc._name_detail_cache.copy().items():
        svc._name_detail_cache[key] = (when - G.NAME_DETAIL_CACHE_SECONDS - 1, year)
    svc.adapter.media_info = lambda c: {**c, "year": "2022"}
    assert svc.translate_source("case", fp, [ref])["ambiguous_refs"] == [ref]
