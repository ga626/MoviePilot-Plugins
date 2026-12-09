"""只归并证据和资格；不访问宿主、文件、网络或模型。"""
from __future__ import annotations

import re
import unicodedata
from typing import Any, NamedTuple

REVISION = "independent-evidence-v4-scoped-review"
QUERY_REVISION = "source-quote-query-v2"
MAPPING_KEYS = ("season", "episode_group", "epformat", "offset")


class IdentityResolution(NamedTuple):
    state: str
    identity: dict[str, Any]
    candidates: list[dict[str, Any]]
    provenance: str


class QueryResults(dict):
    """调用结果携带自己的用量，晚到线程不能串写另一请求的账单。"""
    def __init__(self, values, usage=None, evidence=None):
        super().__init__(values)
        self.usage = usage
        self.evidence = evidence or []


def query_error_kind(error):
    if isinstance(error, (ImportError, NotImplementedError)):
        return "unsupported"
    kind = type(error).__name__
    if isinstance(error, TimeoutError) or kind in {"APITimeoutError", "ReadTimeout", "ConnectTimeout"}:
        return "timeout"
    code = getattr(error, "status_code", None) or getattr(getattr(error, "response", None), "status_code", None)
    body = getattr(error, "body", None)
    detail = body.get("error", body) if isinstance(body, dict) else {}
    reason = (detail.get("code") or detail.get("type")) if isinstance(detail, dict) else None
    if code == 402 or reason in ("insufficient_quota", "billing_hard_limit_reached", "insufficient_balance"):
        return "quota_exhausted"
    if kind == "LLMProviderAuthError":
        return "authentication_error"
    if code in (401, 403, 429, 400, 404):
        return {401: "authentication_error", 403: "permission_error", 429: "rate_limited", 400: "request_rejected", 404: "endpoint_or_model_unavailable"}[code]
    if isinstance(error, ValueError):
        return "format_error"
    if isinstance(error, (ConnectionError, OSError)) or kind in {"APIConnectionError", "ConnectError"}:
        return "network_error"
    return "error"


def split_identity(value):
    return ({key: item for key, item in value.items() if key not in MAPPING_KEYS},
            {key: value[key] for key in MAPPING_KEYS if value.get(key) is not None})


def evaluate_candidate(comparison, *, matches=False):
    fields = {key: {"match": "support", "mismatch": "contradiction", "missing": "missing"}.get(value, "not_applicable")
              for key, value in comparison.get("fields", {}).items()}
    # 请求/回读身份不一致是接口合同错误，不能据此排除原候选。
    contract_error = any(fields.get(key) != "support" for key in ("media_source", "media_id", "media_type"))
    contradictions = [key for key, value in fields.items() if value == "contradiction"]
    missing = [key for key, value in fields.items() if value == "missing"]
    state = "unknown" if contract_error else "supported" if matches else "excluded" if contradictions else "unknown"
    return {"key": comparison.get("requested_key"), "status": state, "fields": fields,
            "contract_error": contract_error, "missing_fields": missing, "contradictions": contradictions}


def adjudicate_identity(supported, evaluations, *, pending=(), truncated=False, noncompetitive=()):
    unique = {row["key"]: row for row in supported}
    unknown = sorted({row["key"] for row in evaluations if row["status"] == "unknown"} | set(pending))
    blocking = sorted(set(unknown) - set(noncompetitive))
    blocked = [*( ["unknown_competition"] if blocking else []), *( ["candidate_scope_truncated"] if truncated else [])]
    decision = "conflict" if len(unique) > 1 else "supported" if unique else "unresolved"
    if len(unique) == 1 and not blocked:
        decision = "verified"
    if len(unique) > 1:
        blocked.append("multiple_supported_candidates")
    return {"decision": decision, "selected_key": next(iter(unique)) if decision == "verified" else None,
            "supported_candidates": list(unique.values()), "unknown_competitors": unknown,
            "blocking_competitors": blocking, "noncompetitive_unread": sorted(set(unknown) - set(blocking)),
            "blocked_by": blocked, "evaluations": evaluations,
            "coverage": {"status": "partial" if pending or truncated else "complete",
                         "details_pending": len(pending), "truncated": truncated}}


def associated(pair):
    """只读位置证据；绝不把 same_object 投影成可写入的 verified。"""
    return pair.get("status") == "verified" or (
        pair.get("status") == "unproven" and pair.get("same_object") is True and pair.get("present") is True
    )


def file_placement(*, ref, target_ref=None, expected=None, alternatives=(), mapping="not_checked",
                   policy="not_checked", covered=False):
    """只投影当前文件事实；其他入口不是独立硬链接或历史成功的证明。"""
    expected = expected or {}
    linked = associated(expected)
    missing = expected.get("status") == "missing"
    different = expected.get("present") is True and expected.get("different_object") is True
    alternate = [row for row in alternatives if row.get("associated")]
    rule_change = sum(bool(row.get("rule_change")) for row in alternate)
    conflicts = list(dict.fromkeys(row["conflict"] for row in alternate if row.get("conflict") and not row.get("rule_change")))
    if not target_ref or policy in {"conflict", "not_checked"}:
        status = "not_checked"
    elif mapping not in {"complete", "not_applicable"}:
        status = "mapping_pending"
    elif conflicts:
        status = "misplaced"
    elif linked:
        status = "expected_associated"
    elif different:
        status = "target_occupied"
    elif missing and rule_change:
        status = "rule_change"
    elif missing and alternate:
        status = "missing_with_alternate"
    elif missing:
        status = "expected_missing"
    else:
        status = "unproven"
    return {"ref": ref, "target_ref": target_ref, "status": status, "mapping": mapping, "policy": policy,
            "expected_present": expected.get("present"), "expected_associated": linked,
            "expected_missing": missing, "absence_scope": expected.get("absence_scope"),
            "expected_relation": expected.get("status") or "pending", "other_associated": len(alternate),
            "alternatives": alternate, "conflicts": conflicts, "rule_changes": rule_change,
            "candidate_scope_complete": bool(covered), "historical_execution": "unknown"}


def physical_state(receipt):
    coverage = receipt.get("coverage", {})
    pairs = receipt.get("pairs", [])
    statuses = ["associated" if associated(pair) else "different_object" if pair.get("different_object") else pair.get("status") for pair in pairs]
    reasons = []
    if coverage.get("pending_pairs") or not coverage.get("candidate_discovery_complete", True):
        reasons.append("physical_not_checked_completely")
    if coverage.get("unsupported_source_count") or "unsupported" in statuses:
        reasons.append("physical_unsupported")
    if "read_error" in statuses:
        reasons.append("physical_read_error")
    if "unproven" in statuses or "pending" in statuses:
        reasons.append("physical_unproven")
    if receipt.get("stale"):
        reasons.append("physical_stale")
    status = "partial" if reasons else "complete" if statuses else "not_checked"
    return {"status": status, "reason_codes": reasons, "coverage": coverage,
            "verified_pairs": sum(pair.get("status") == "verified" for pair in pairs),
            "same_object_pairs": sum(associated(pair) for pair in pairs),
            "link_type_unverified_pairs": sum(associated(pair) and pair.get("status") != "verified" for pair in pairs),
            "missing_pairs": sum(value == "missing" for value in statuses),
            "expected_associated": receipt.get("facts", {}).get("expected_associated", 0),
            "expected_missing": receipt.get("facts", {}).get("expected_missing", 0),
            "other_associated": receipt.get("facts", {}).get("other_associated", 0),
            "source_fp": receipt.get("source_fp"), "scope": coverage.get("scope", "known_candidates"),
            "exhaustive": False}


def build_snapshot(*, identity, mapping, physical, policy, findings, basis, job_id, checked_at, source_complete):
    blocked = []
    if not source_complete:
        blocked.append("source_incomplete")
    if identity.get("decision") not in {"verified", "confirmed"}:
        blocked.append("identity_not_selected")
    if mapping.get("status") not in {"complete", "not_applicable"}:
        blocked.append("mapping_not_verified")
    if policy.get("status") != "complete":
        blocked.append("policy_not_verified")
    if physical.get("status") != "complete":
        blocked.append("physical_not_verified")
    blocked.extend(row["kind"] for row in findings if row["kind"] not in {"additional_entrance", "attachment_notice"})
    return {"schema_version": REVISION, "basis": basis, "job_id": job_id, "checked_at": checked_at,
            "identity": identity, "mapping": mapping, "physical": physical, "policy": policy,
            "eligibility": {"readonly_preview_allowed": source_complete and identity.get("decision") in {"verified", "confirmed"},
                            "normal_allowed": not blocked, "repair_allowed": False,
                            "blocked_by": list(dict.fromkeys(blocked))}}


def query_key(text):
    return "".join(char for char in unicodedata.normalize("NFKC", str(text)).casefold() if char.isalnum())


def usable_query(text):
    value = str(text).strip()
    if not value or not query_key(value):
        return False
    # 四位数/纯数字标题不等于乱码；仅明确技术标记可排除。
    return not bool(re.fullmatch(r"(?i)(?:[ ._-]*(?:2160p|1080p|720p|x26[45]|h26[45]|hevc|web[- .]?dl|bluray|remux|aac|dts|mkv|mp4))+[ ._-]*", value))


def extraction_packet(fragments, *, usable_titles, complete, mixed=False):
    if not complete or mixed or any(usable_query(title) for title in usable_titles):
        return {"eligible": False, "reason": "query_available" if any(usable_query(title) for title in usable_titles) else "source_scope_unresolved"}
    safe = []
    for value in fragments[:3]:
        text = str(value)
        if re.search(r"(?i)(https?://|magnet:|passkey|api[_-]?key|token=|[\\/])", text):
            continue
        text = "".join(char for char in text if unicodedata.category(char) != "Cc")
        if len(text) > 500:
            return {"eligible": False, "reason": "source_fragment_truncated"}
        if text and text not in [row["text"] for row in safe]:
            safe.append({"ref": f"f{len(safe)}", "text": text})
    return {"eligible": bool(safe), "reason": "no_usable_query" if safe else "no_safe_fragment",
            "schema": QUERY_REVISION, "fragments": safe}


def grounded_query_rows(value, packet):
    if not isinstance(value, dict) or set(value) != {"queries"} or not isinstance(value["queries"], list) or len(value["queries"]) > 2:
        raise ValueError("query_schema_invalid")
    fragments = {row["ref"]: row["text"] for row in packet.get("fragments", [])}
    result = []
    for row in value["queries"]:
        if isinstance(row, dict) and set(row) == {"ref", "quote"}:
            # 只接收原片段中的连续原文。位置和去噪后的搜索词都由本地生成。
            ref, quote = row["ref"], row["quote"]
            if not isinstance(ref, str) or ref not in fragments or not isinstance(quote, str) or not 0 < len(quote) <= 96:
                raise ValueError("query_schema_invalid")
            start = fragments[ref].find(quote)
            if start < 0:
                raise ValueError("query_not_source_grounded")
            row = {"text": re.sub(r"[._\s]+", " ", quote).strip(),
                   "spans": [{"ref": ref, "start": start, "end": start + len(quote)}]}
        if not isinstance(row, dict) or set(row) != {"text", "spans"} or not isinstance(row["text"], str) or not 0 < len(row["text"]) <= 96:
            raise ValueError("query_schema_invalid")
        spans = row["spans"]
        if not isinstance(spans, list) or not 1 <= len(spans) <= 8:
            raise ValueError("query_spans_invalid")
        pieces = []
        for span in spans:
            if not isinstance(span, dict) or set(span) != {"ref", "start", "end"} or not isinstance(span["ref"], str) or span["ref"] not in fragments:
                raise ValueError("query_spans_invalid")
            text, start, end = fragments[span["ref"]], span["start"], span["end"]
            if type(start) is not int or type(end) is not int or not 0 <= start < end <= len(text):
                raise ValueError("query_spans_invalid")
            pieces.append(text[start:end])
        if query_key(row["text"]) != query_key(" ".join(pieces)) or not usable_query(row["text"]):
            raise ValueError("query_not_source_grounded")
        if all(query_key(prior["text"]) != query_key(row["text"]) for prior in result):
            result.append(row)
    return result


def validate_queries(value, packet):
    return [row["text"] for row in grounded_query_rows(value, packet)]
