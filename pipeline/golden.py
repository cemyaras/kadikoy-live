"""Altın sahne: OSM geometrileri → EPSG:32635 kanonik GeoParquet."""
import hashlib
import json
import re
from pathlib import Path

import duckdb

from .fetch import golden_geometry
from .sources import E, N, OSM_SNAPSHOT, S, W

CANONICAL = Path("data/canonical/golden")
CRS = "EPSG:32635"
LAYERS = {"buildings": 3, "roads": 2, "coast": 2}


def positive(value: str, unit: str = "") -> float | None:
    match = re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*" + unit, value.strip())
    if match:
        number = float(match[1].replace(",", "."))
        if number > 0:
            return number
    return None


def height(feature_id: str, tags: dict, gba: float | None = None):
    measured = positive(tags.get("height", ""), "m?")
    if measured:
        return measured, "osm_height", 1.0
    levels = positive(tags.get("building:levels", ""))
    if levels:
        return levels * 3.2, "osm_levels", 0.85
    if gba is not None and gba > 0:
        return gba, "gba", 0.6

    seed = int.from_bytes(hashlib.blake2s(feature_id.encode(), digest_size=4).digest())
    kind = tags["building"]
    if kind in ("garage", "garages", "shed", "kiosk", "roof", "hut"):
        floors = 1
    elif kind in ("apartments", "office", "residential", "commercial"):
        floors = 6 + seed % 5
    elif kind in ("house", "retail", "detached"):
        floors = 2 + seed % 2
    else:
        floors = 3 + seed % 4
    return floors * 3.2, "rule", 0.3


def road_width(tags: dict) -> float:
    width = positive(tags.get("width", ""), "m?")
    lanes = positive(tags.get("lanes", ""))
    if width:
        return width
    if lanes:
        return lanes * 3.2
    return {
        "primary": 14, "secondary": 10, "tertiary": 8, "service": 4,
        "path": 2, "footway": 2, "steps": 2, "cycleway": 2.5,
    }.get(tags["highway"], 6)


def features(elements):
    # Sabit kesitte bina ilişkisi yok; noktalardan yapay ayak izi üretme.
    for element in elements:
        if element["type"] != "way":
            continue
        tags = element["tags"]
        fid = f"way/{element['id']}"
        coords = [[p["lon"], p["lat"]] for p in element["geometry"]]
        line = json.dumps({"type": "LineString", "coordinates": coords})
        if "building" in tags and tags["building"] != "no":
            if len(coords) >= 4 and coords[0] == coords[-1]:
                polygon = json.dumps({"type": "Polygon", "coordinates": [coords]})
                yield "buildings", fid, tags["building"], *height(fid, tags), None, polygon
        if "highway" in tags:
            yield "roads", fid, tags["highway"], 0, "rule", 0.5, road_width(tags), line
        if tags.get("natural") == "coastline":
            yield "coast", fid, "coastline", 0, "rule", 1.0, None, line


def project(con):
    con.execute("LOAD spatial")
    con.execute(f"""CREATE MACRO utm(g) AS
        ST_Transform(g, 'EPSG:4326', '{CRS}', always_xy := true)""")
    con.execute(f"""CREATE TABLE area AS SELECT
        utm(ST_MakeEnvelope({W}, {S}, {E}, {N})) AS boundary,
        utm(ST_Point({(W + E) / 2}, {(S + N) / 2})) AS origin""")


def promote(con):
    con.execute("""CREATE TABLE raw(layer VARCHAR, id VARCHAR, kind VARCHAR,
        height DOUBLE, height_source VARCHAR, confidence DOUBLE, width DOUBLE, geo VARCHAR)""")
    con.executemany("INSERT INTO raw VALUES (?,?,?,?,?,?,?,?)", list(features(golden_geometry())))
    CANONICAL.mkdir(parents=True, exist_ok=True)
    for layer, dimension in LAYERS.items():
        path = CANONICAL / f"{layer}.parquet"
        con.execute(f"""CREATE OR REPLACE TEMP TABLE clipped AS
            SELECT id, kind, 'osm' AS source, '{OSM_SNAPSHOT}' AS snapshot,
                height, height_source, confidence, width,
                ST_CollectionExtract(ST_Intersection(
                    ST_MakeValid(utm(ST_GeomFromGeoJSON(geo))), boundary
                ), {dimension}) AS shape
            FROM raw, area WHERE layer = '{layer}'""")
        con.execute(f"""COPY (
            SELECT * EXCLUDE (shape), ST_SetCRS(shape, '{CRS}') AS geometry
            FROM clipped WHERE NOT ST_IsEmpty(shape) ORDER BY id
        ) TO '{path}' (FORMAT PARQUET, COMPRESSION ZSTD)""")
        count, valid = con.execute(f"""SELECT count(*),
            bool_and(ST_IsValid(geometry) AND ST_CRS(geometry) = '{CRS}')
            FROM read_parquet('{path}')""").fetchone()
        geo = con.execute(f"""SELECT count(*) FROM parquet_kv_metadata('{path}')
            WHERE key = 'geo'""").fetchone()[0]
        if not count or not valid or not geo:
            raise ValueError(f"{layer}: boş veya geçersiz geometri/CRS")
        print(f"{layer}: {count}")


if __name__ == "__main__":
    with duckdb.connect() as db:
        project(db)
        promote(db)
