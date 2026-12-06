"""Project source registration and event evidence without adjudicating identity."""

from __future__ import annotations

import hashlib
import json
import re
from collections import defaultdict


SCHEMA = "source-registration-v1"
EVENT_LIMIT = 4096


def _token(namespace, *parts):
    return hashlib.sha256(json.dumps([namespace, *parts], ensure_ascii=True, separators=(",", ":")).encode()).hexdigest()


def _field(value, key):
    return value.get(key) if isinstance(value, dict) else getattr(value, key, None)


def _text(value, limit=256):
    return value if isinstance(value, str) and 0 < len(value) <= limit and value.isprintable() else None


def _enum(value):
    return getattr(value, "value", value)


def _numeric(value):
    if type(value) is int:
        value = str(value)
    return value if isinstance(value, str) and re.fullmatch(r"[1-9][0-9]{0,17}", value) else None


def source_ref(storage, path):
    """Provider and full path must match; no basename, case, or directory guessing."""
    storage, path = _text(storage, 64), _text(path, 4096)
    if not storage or not path:
        return None
    # A backslash in a POSIX basename is not a separator. Do not join it to a
    # different object just because a Windows path would use it as a separator.
    windows = bool(re.match(r"^[A-Za-z]:[\\/]", path) or path.startswith("\\\\"))
    if windows:
        path = path.replace("\\", "/")
    if not (path.startswith("/") or re.match(r"^[A-Za-z]:/", path)) or "://" in path:
        return None
    parts = (path[2:] if path.startswith("//") else path.removeprefix("/")).split("/")
    if any(part in {"", ".", ".."} for part in parts):
        return None
    return _token("source", storage, path)


def task_ref(downloader, hash_value):
    downloader = _text(downloader)
    if not downloader or not isinstance(hash_value, str) or not re.fullmatch(r"[0-9a-fA-F]{40}|[0-9a-fA-F]{64}", hash_value):
        return None
    return _token("task", downloader, hash_value.lower())


def attach_member_intents(registration, receipts):
    """Join a current uniquely attributed object even before any transfer receipt."""
    refs = {member["task_ref"] for member in registration.get("task_members", [])}
    if registration.get("task_membership") != "members_observed" or len(refs) != 1:
        return
    ref = next(iter(refs))
    claims = {json.dumps(row["facts"], sort_keys=True): row["facts"] for row in receipts
              if row["kind"] == "download_intent" and row["task_ref"] == ref}
    if claims:
        registration["intents"] = [row for row in registration["intents"] if row["task_ref"] != ref]
        registration["intents"].append({"task_ref": ref, "claims": list(claims.values())})
        identities = {json.dumps(claim["identity"], sort_keys=True) for row in registration["intents"]
                      for claim in row["claims"] if claim["identity"]}
        registration["intent_status"] = "competing_intents" if len(identities) > 1 else "linked_as_clue"


def bound_intent_basis(registration):
    if not registration or registration.get("task_membership") != "members_observed":
        return []
    refs = {member["task_ref"] for member in registration.get("task_members", [])}
    if len(refs) != 1:
        return []
    return sorted({json.dumps(claim["identity"], sort_keys=True) for row in registration.get("intents", [])
                   if row["task_ref"] in refs for claim in row["claims"] if claim.get("identity")})


def event_receipt(kind, payload, event_id):
    """Allowlisted projection; never serialize the raw event or torrent context."""
    key = _text(_field(payload, "idempotency_key"), 512)
    if kind == "download_intent":
        task = task_ref(_field(payload, "downloader"), _field(payload, "hash"))
        if not task:
            return None
        ctx = _field(payload, "context")
        media = _field(ctx, "media_info")
        provider = _enum(_field(media, "media_source"))
        medium = _enum(_field(media, "type"))
        identifier = _numeric(_field(media, "media_id"))
        # Auxiliary provider IDs and target-backfilled metadata are not independent
        # confirmations of the candidate. Record only the explicitly namespaced intent.
        identity = ({"provider": provider, "id": identifier, "type": medium}
                    if provider in ("themoviedb", "douban") and identifier and medium in ("电影", "电视剧") else {})
        action = _field(payload, "task_action")
        season = _field(media, "season")
        episodes = _field(payload, "episodes")
        requested = {"season": season if type(season) is int and 0 <= season <= 100 else None,
                     "episodes": sorted({value for value in episodes[:64] if type(value) is int and 0 < value <= 9999}) if isinstance(episodes, list) else [],
                     "truncated": isinstance(episodes, list) and len(episodes) > 64}
        facts = {"identity": identity, "action": action if action in ("created", "appended", "resumed", "reused") else None,
                 "requested_mapping": requested}
        ref = None
    elif kind in ("transfer_complete", "transfer_failed"):
        file = _field(payload, "fileitem")
        ref = source_ref(_enum(_field(file, "storage")), _enum(_field(file, "path"))) if _field(file, "type") == "file" else None
        task = task_ref(_field(payload, "downloader"), _field(payload, "download_hash"))
        facts = {}
    else:
        return None
    history = _numeric(_field(payload, "transfer_history_id")) if kind != "download_intent" else None
    # Namespace fallback event IDs separately from host idempotency or history IDs.
    if key:
        event_key = _token(kind, "host", key)
    elif history:
        event_key = _token(kind, "history", history)
    elif event_id := _text(event_id):
        event_key = _token(kind, "delivery", event_id)
    else:
        return None
    return {"key": event_key, "kind": kind, "source_ref": ref, "task_ref": task, "facts": facts}


def project_registrations(objects, receipts, *, full_scope):
    """Join on an exact source in the current inventory, not the old library name.

    Receipt rows have a monotonic sequence and a separate pending bit. Pending
    deliveries are not acknowledged just by being read by an audit.
    """
    owners = defaultdict(set)
    results = {}
    for obj in objects:
        refs = set()
        for member in obj.get("entries") or []:
            if member.get("type") != "file":
                continue
            ref = source_ref(member.get("storage") or (obj.get("root") or {}).get("storage") or "local", member.get("path"))
            if ref:
                refs.add(ref)
                owners[ref].add(obj["id"])
        results[obj["id"]] = {"schema": SCHEMA, "source_inventory": "observed" if obj.get("complete") else "incomplete",
                              "observed_file_count": len(refs), "receipts": [], "intents": [],
                              "task_membership": "not_verified", "pending": []}
    intents = defaultdict(list)
    unmatched = []
    for row in receipts:
        if row["kind"] == "download_intent":
            intents[row["task_ref"]].append(row)
            continue
        exact = owners.get(row["source_ref"], set())
        if len(exact) == 1:
            result = results[next(iter(exact))]
            result["receipts"].append({"state": row["kind"], "file_ref": row["source_ref"], "task_ref": row["task_ref"]})
            if row["pending"]:
                result["pending"].append((row["sequence"], row["source_ref"]))
        elif full_scope and row["pending"]:
            unmatched.append(row["sequence"])
    for result in results.values():
        tasks = {row["task_ref"] for row in result["receipts"] if row["task_ref"]}
        for task in sorted(tasks):
            claims = {}
            for row in intents[task]:
                facts = row["facts"]
                claims[json.dumps(facts, sort_keys=True)] = facts
            if claims:
                result["intents"].append({"task_ref": task, "claims": list(claims.values())})
        identities = {json.dumps(claim["identity"], sort_keys=True) for task in result["intents"]
                      for claim in task["claims"] if claim["identity"]}
        result["intent_status"] = ("competing_intents" if len(identities) > 1 else
                                   "linked_as_clue" if result["intents"] else "not_linked")
    return results, unmatched
