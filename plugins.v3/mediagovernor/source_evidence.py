"""Small, bounded source-evidence projections; no provider or filesystem calls."""
from pathlib import PurePosixPath
import re
import xml.etree.ElementTree as ET


def nfo_identity(data: bytes):
    """Only media identity fields, never URLs, artwork or arbitrary XML content."""
    if len(data) > 65536 or b"\x00" in data or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)", data, re.I):
        raise ValueError("unsupported_nfo")
    root = ET.fromstring(data)
    medium = {"movie": "movie", "tvshow": "tv", "episodedetails": "tv"}.get(root.tag)
    if not medium:
        return {}
    title = (root.findtext("showtitle" if root.tag == "episodedetails" else "title") or "").strip()[:160]
    identifiers = set()
    for node in root.findall("uniqueid"):
        provider = {"tmdb": "themoviedb", "douban": "douban"}.get(node.get("type", "").lower())
        value = (node.text or "").strip()
        if provider and re.fullmatch(r"[1-9]\d{0,17}", value):
            # Episode IDs are not series IDs.
            if root.tag != "episodedetails":
                identifiers.add((provider, value))
    return {"title": title, "media_type": medium, "ids": sorted(identifiers),
            "year": (root.findtext("year") or "").strip()[:4]}


def task_member_paths(task, members):
    """Exact downloader save-path + provider-relative name; no basename guessing."""
    base = str(task.get("save_path") or "")
    if not base.startswith("/") or "\\" in base or ".." in base.split("/"):
        return {}
    result = {}
    for member in members:
        name = str(member.get("name") or "")
        parts = name.split("/")
        if not name or "\\" in name or any(part in {"", ".", ".."} for part in parts):
            return {}
        path = str(PurePosixPath(base, name))
        if path in result:
            return {}
        result[path] = {"size": member.get("size"), "priority": member.get("priority"),
                        "progress": member.get("progress")}
    return result


def disc_layout(paths, marker):
    """Require real disc structure; a directory name alone is not a disc."""
    lowered = {str(path).casefold() for path in paths}
    if marker.casefold() == "bdmv":
        return "index.bdmv" in lowered and any(p.startswith("stream/") and p.endswith(".m2ts") for p in lowered)
    if marker.casefold() == "video_ts":
        return "video_ts.ifo" in lowered and any(p.endswith(".vob") for p in lowered)
    return False
