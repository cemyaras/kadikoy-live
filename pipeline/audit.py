"""Altın sahne veri denetimi: python -m pipeline.audit [--offline-ok]"""
import argparse
import sys
from pathlib import Path

from .fetch import gba_access, overpass
from .sources import E, N, OSM_QUERIES, OVERTURE_RELEASE, OVERTURE_URL, S, W

REPORT = Path("reports/data-audit.md")


def pct(n, total):
    return f"{100 * n / total:.0f}%" if total else "—"


def osm_stats(osm: dict) -> dict:
    b = osm.get("buildings") or []
    roads = osm.get("roads") or []
    tags = lambda e: e.get("tags", {})  # noqa: E731
    has = lambda els, k: sum(1 for e in els if k in tags(e))  # noqa: E731
    roof = {}
    for e in b:
        v = tags(e).get("roof:shape")
        if v:
            roof[v] = roof.get(v, 0) + 1
    return {
        "b": len(b),
        "levels": has(b, "building:levels"),
        "height": has(b, "height"),
        "either": sum(1 for e in b if "building:levels" in tags(e) or "height" in tags(e)),
        "roof": roof,
        "roads": len(roads),
        "lanes": has(roads, "lanes"),
        "width": has(roads, "width"),
        "centers": [(e["center"]["lon"], e["center"]["lat"]) for e in b if "center" in e],
    }


def overture_stats(centers):
    import duckdb

    con = duckdb.connect()
    con.execute("LOAD httpfs")
    con.execute("LOAD spatial")
    con.execute("SET s3_region='us-west-2'")
    con.execute(
        f"""CREATE TABLE ov AS SELECT id, geometry, height, num_floors, roof_shape,
        sources[1].dataset AS src FROM read_parquet('{OVERTURE_URL}', hive_partitioning=1)
        WHERE bbox.xmin < {E} AND bbox.xmax > {W} AND bbox.ymin < {N} AND bbox.ymax > {S}"""
    )
    one = lambda q: con.execute(q).fetchone()[0]  # noqa: E731
    r = {
        "n": one("SELECT count(*) FROM ov"),
        "height": one("SELECT count(height) FROM ov"),
        "floors": one("SELECT count(num_floors) FROM ov"),
        "roof": one("SELECT count(roof_shape) FROM ov"),
        "src": con.execute("SELECT src, count(*) FROM ov GROUP BY 1 ORDER BY 2 DESC").fetchall(),
    }
    if centers:
        con.execute("CREATE TABLE oc(x DOUBLE, y DOUBLE)")
        con.executemany("INSERT INTO oc VALUES (?,?)", centers)
        r["osm_in_ov"] = one(
            "SELECT count(*) FROM oc WHERE EXISTS (SELECT 1 FROM ov WHERE ST_Contains(ov.geometry, ST_Point(oc.x, oc.y)))"
        )
        r["ov_with_osm"] = one(
            "SELECT count(*) FROM ov WHERE EXISTS (SELECT 1 FROM oc WHERE ST_Contains(ov.geometry, ST_Point(oc.x, oc.y)))"
        )
    return r


def render(osm, st, ov, ov_err, shops, gba) -> str:
    L = [f"# Veri denetimi — altın sahne ({W}–{E} E, {S}–{N} N)", ""]
    L += ["Üretici: `python -m pipeline.audit`. Ham veri `data/raw/` altında (git dışı).", ""]
    L += ["## OSM (Overpass)", "| Katman | Adet |", "|---|---|"]
    names = {"buildings": "Bina", "roads": "Yol (highway)", "coast": "Kıyı çizgisi",
             "trees": "Ağaç/ağaç sırası", "tram": "Tramvay/istasyon", "shops": "Dükkân POI"}
    for k in OSM_QUERIES:
        v = osm.get(k)
        L.append(f"| {names[k]} | {len(v) if v is not None else 'ALINAMADI'} |")
    if st["b"]:
        L += ["", "### Öznitelik kapsamı", "| Alan | Adet | Kapsam |", "|---|---|---|",
              f"| building:levels | {st['levels']} | {pct(st['levels'], st['b'])} |",
              f"| height | {st['height']} | {pct(st['height'], st['b'])} |",
              f"| kat veya yükseklik | {st['either']} | {pct(st['either'], st['b'])} |",
              f"| roof:shape | {sum(st['roof'].values())} | {pct(sum(st['roof'].values()), st['b'])} |"]
        if st["roof"]:
            top = sorted(st["roof"].items(), key=lambda kv: -kv[1])[:6]
            L.append("roof:shape dağılımı: " + ", ".join(f"{k}={v}" for k, v in top))
    if st["roads"]:
        L += ["", f"Yol: lanes {st['lanes']} ({pct(st['lanes'], st['roads'])}), "
              f"width {st['width']} ({pct(st['width'], st['roads'])}) / {st['roads']}."]
    L += ["", f"## Overture {OVERTURE_RELEASE} bina teması"]
    if ov:
        L += [f"- Bina: {ov['n']}",
              f"- height: {ov['height']} ({pct(ov['height'], ov['n'])}); "
              f"num_floors: {ov['floors']} ({pct(ov['floors'], ov['n'])}); "
              f"roof_shape: {ov['roof']} ({pct(ov['roof'], ov['n'])})",
              "- Kaynak: " + ", ".join(f"{s}={c}" for s, c in ov["src"])]
        if "osm_in_ov" in ov:
            L += ["", "### OSM ↔ Overture çakışması (OSM merkez noktası Overture ayak izi içinde)",
                  f"- OSM binası Overture ile eşleşen: {ov['osm_in_ov']}/{st['b']} ({pct(ov['osm_in_ov'], st['b'])})",
                  f"- Overture'de OSM karşılığı olan: {ov['ov_with_osm']}/{ov['n']} ({pct(ov['ov_with_osm'], ov['n'])})",
                  f"- Yalnızca Overture (ek ayak izi): {ov['n'] - ov['ov_with_osm']}"]
    else:
        L.append(f"- ALINAMADI: {ov_err}")
    L += ["", "## Dükkân POI", f"- OSM `shop=*`: {shops if shops is not None else 'ALINAMADI'}", ""]
    L += ["## GlobalBuildingAtlas (indirilmedi)", f"- Repo: {gba['repo']} — erişim: {'var' if gba['reachable'] else 'doğrulanamadı'}"]
    if gba.get("license_line"):
        L.append(f"- README lisans satırı: `{gba['license_line']}`")
    if gba.get("repo_license_head"):
        L.append(f"- LICENSE başlığı: `{gba['repo_license_head']}`")
    L += [f"- Not: {n}" for n in gba["notes"]]
    L += ["- Erişim: GBA.ODbLPolygon/GBA.LoD1 HuggingFace, GBA.Height mediaTUM (README). Yükseklikler CC BY-NC 4.0; "
          "poligon parçaları ODbL/CC BY-NC karışık — birleştirme lisans etkisi yaratabilir (insan onayı gerekir).", ""]
    L += ["## Bilinen eksikler"]
    missing = [f"- OSM `{k}` alınamadı (Overpass mirror'ları yanıt vermedi; önbellek yok)." for k in OSM_QUERIES if osm.get(k) is None]
    if st["b"]:
        if st["either"] / st["b"] < 0.5:
            L.append(f"- OSM kat/yükseklik kapsamı düşük ({pct(st['either'], st['b'])}); kural/GBA yedeği gerekli.")
        if not st["roof"]:
            L.append("- roof:shape yok; çatı türü kurala bağlı.")
    L += missing or ["- Erişim eksiği yok."]
    return "\n".join(L) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline-ok", action="store_true", help="Ağ yoksa eksikleri raporlayıp 0 ile çık")
    args = ap.parse_args()

    osm = {k: overpass(k) for k in OSM_QUERIES}
    st = osm_stats(osm)
    ov, ov_err = None, None
    try:
        ov = overture_stats(st["centers"])
    except Exception as e:
        ov_err = f"{type(e).__name__}: {str(e)[:150]}"
    shops = len(osm["shops"]) if osm.get("shops") is not None else None
    gba = gba_access()

    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(render(osm, st, ov, ov_err, shops, gba))
    print(f"yazıldı: {REPORT}")
    failed = ov is None or any(v is None for v in osm.values())
    return 1 if failed and not args.offline_ok else 0


if __name__ == "__main__":
    sys.exit(main())
