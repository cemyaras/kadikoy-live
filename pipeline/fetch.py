"""Overpass (mirror + yeniden deneme, data/raw önbelleği) ve GBA erişim denetimi."""
import json
import time
import subprocess
import urllib.parse
from pathlib import Path

from .sources import GBA_LICENSE, GBA_README, GBA_REPO, OSM_QUERIES, OSM_SNAPSHOT, OVERPASS_MIRRORS

RAW = Path("data/raw")
UA = {"User-Agent": "kadikoy-live-audit/0.1 (non-commercial, open source)"}


def overpass(name: str, retries: int = 2, timeout: int = 90):
    """Önbellekten ya da mirror'lardan eleman listesi döndürür; erişilemezse None."""
    cache = RAW / f"osm_{name}.json"
    if cache.exists() and cache.stat().st_size > 0:
        return json.loads(cache.read_text())["elements"]
    query = f"[out:json][timeout:60];{OSM_QUERIES[name]}out tags center;"
    data = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(retries + 1):
        for mirror in OVERPASS_MIRRORS:
            try:
                body = _curl(mirror, timeout, data)
                doc = json.loads(body)
                RAW.mkdir(parents=True, exist_ok=True)
                cache.write_bytes(body)
                return doc["elements"]
            except Exception:
                continue
        time.sleep(2 * (attempt + 1))
    return None


def _curl(url: str, timeout: int, post: bytes | None = None) -> bytes:
    # python.org macOS Python'unda CA deposu yok; sistem curl'ü kullanılır.
    cmd = ["curl", "-sSfL", "-m", str(timeout), "-A", UA["User-Agent"], url]
    if post is not None:
        cmd += ["--data-binary", "@-"]
    return subprocess.run(cmd, input=post, capture_output=True, check=True).stdout


def golden_geometry() -> list[dict]:
    # Denetimin `out tags center` önbelleği ayak izlerini içermez.
    cache = RAW / f"golden-geom-{OSM_SNAPSHOT[:10]}.json"
    if cache.exists():
        return json.loads(cache.read_bytes())["elements"]

    selectors = "".join(OSM_QUERIES[k] for k in ("buildings", "roads", "coast"))
    query = f'[out:json][timeout:90][date:"{OSM_SNAPSHOT}"];({selectors});out geom;'
    data = urllib.parse.urlencode({"data": query}).encode()
    errors = []
    for attempt in range(2):
        if attempt:
            time.sleep(3)
        for mirror in OVERPASS_MIRRORS:
            try:
                body = _curl(mirror, 110, data)
                doc = json.loads(body)
                if doc.get("remark") or not doc.get("elements"):
                    raise ValueError(doc.get("remark", "Boş OSM yanıtı"))
            except (subprocess.CalledProcessError, ValueError) as err:
                errors.append(f"{mirror}: {err}")
                continue
            RAW.mkdir(parents=True, exist_ok=True)
            cache.write_bytes(body)
            return doc["elements"]
    raise RuntimeError("OSM geometrisi alınamadı: " + "; ".join(errors))


def _get(url: str, limit: int = 200_000):
    return 200, _curl(url, 30)[:limit].decode("utf-8", "replace")


def gba_access() -> dict:
    """İndirmeden yalnızca erişim yolunu ve lisans metnini doğrular."""
    out = {"repo": GBA_REPO, "reachable": False, "license_line": None, "notes": []}
    try:
        status, readme = _get(GBA_README)
        out["reachable"] = status == 200
        lines = readme.splitlines()
        for i, line in enumerate(lines):
            if "license notice" in line.lower() and line.startswith("#"):
                out["license_line"] = " ".join(l.strip("> ").strip() for l in lines[i + 1 : i + 3])[:400]
                break
    except Exception as e:
        out["notes"].append(f"README alınamadı: {type(e).__name__}")
    try:
        status, lic = _get(GBA_LICENSE, 2000)
        if status == 200 and lic.strip():
            out["repo_license_head"] = lic.strip().splitlines()[0][:120]
    except Exception as e:
        out["notes"].append(f"LICENSE alınamadı: {type(e).__name__}")
    return out
