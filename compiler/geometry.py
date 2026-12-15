"""GeoParquet → metre cinsinden kırpılmış poligonlar; JSON yalnızca süreçler arasında."""
import argparse
import hashlib
import json
import sys
from contextlib import redirect_stdout

import duckdb

from pipeline.golden import CANONICAL, CRS, LAYERS, project, promote
from compiler.streets import street_layers
from pipeline import terrain
from pipeline.fetch import golden_geometry
from pipeline.sources import OSM_SNAPSHOT, TERRAIN_CELL


def terrain_info():
    binary = CANONICAL / "terrain.bin"
    metadata = CANONICAL / "terrain.json"
    if not binary.is_file() or not metadata.is_file():
        # pipeline.terrain'in raporunu yeniden yazmadan kanonik alanı üret.
        spec = terrain.grid_spec()
        field, extra = terrain.build_terrain(terrain.fetch_tile(), golden_geometry(), spec)
        terrain.write_terrain(field, spec, extra)
    meta = json.loads(metadata.read_text())
    if (meta["crs"] != CRS or meta["cell_size_m"] != TERRAIN_CELL
            or binary.stat().st_size != meta["width"] * meta["height"] * 4
            or hashlib.sha256(binary.read_bytes()).hexdigest() != meta["sha256"]):
        raise ValueError("Kanonik arazi alanı geçersiz")
    return {
        "uri": binary.name, "width": meta["width"], "height": meta["height"],
        "cell": TERRAIN_CELL, "x0": meta["origin_x"] - meta["scene_origin_x"],
        "z0": meta["scene_origin_y"] - meta["origin_y"], "format": "float32-le",
        "min": meta["min"], "max": meta["max"], "license": meta["license"],
        "source": meta["source"],
    }


def surfaces(con, landmark_ids):
    for name in LAYERS:
        con.execute(f"""CREATE VIEW {name} AS SELECT * EXCLUDE (geometry),
            geometry::GEOMETRY AS geom FROM read_parquet('{CANONICAL}/{name}.parquet')""")

    # Tek kıyılı kesitte binaların çoğunu içeren yüz kara, diğeri deniz.
    con.execute("""CREATE TABLE regions AS
        WITH shore AS (SELECT ST_Union_Agg(geom) AS line FROM coast),
        edges AS (
            SELECT ST_Union(ST_Snap(ST_Boundary(boundary), line, 0.001), line) AS lines
            FROM area, shore
        ), parts AS (
            SELECT unnest(ST_Dump(ST_Polygonize([lines]))).geom AS geom FROM edges
        )
        SELECT geom, (SELECT count(*) FROM buildings b
            WHERE ST_Contains(parts.geom, ST_PointOnSurface(b.geom))) <
            (SELECT count(*) / 2 FROM buildings) AS sea
        FROM parts WHERE ST_Area(geom) > 0.01""")
    areas = con.execute("SELECT sea, round(ST_Area(geom)) FROM regions").fetchall()
    if len(areas) != 2 or len(dict(areas)) != 2:
        raise ValueError(f"Kıyı kara ve denizi ayırmadı: alanlar={areas}")
    print(f"deniz: {dict(areas)[True]} m², kara: {dict(areas)[False]} m²", file=sys.stderr)
    con.execute("""CREATE TEMP TABLE replacements AS
        SELECT id, ST_Centroid(geom) AS center FROM buildings
        WHERE id IN (SELECT unnest(?::VARCHAR[]))""", [landmark_ids])
    con.execute("""CREATE TABLE surfaces AS
        SELECT 'buildings' AS layer, id, height, geom FROM buildings
        ANTI JOIN replacements USING (id)
        UNION ALL
        SELECT IF(sea, 'sea', 'land'), '', 0, geom FROM regions""")
    return street_layers(con)


def export(con, size, field):
    x, y, xmin, ymin, xmax, ymax = con.execute("""SELECT ST_X(origin), ST_Y(origin),
        ST_XMin(boundary), ST_YMin(boundary), ST_XMax(boundary), ST_YMax(boundary)
        FROM area""").fetchone()
    counts = dict(con.execute("""SELECT height_source, count(*) FROM buildings
        GROUP BY 1 ORDER BY 1""").fetchall())
    matches = con.execute("""SELECT id, round(ST_X(center)-ST_X(origin), 2),
        round(ST_Y(origin)-ST_Y(center), 2) FROM replacements, area ORDER BY id""").fetchall()
    con.execute(f"""CREATE TEMP TABLE pieces AS WITH grid AS (
        SELECT i, j, ST_MakeEnvelope({x} + i * {size}, {y} + j * {size},
            {x} + (i+1) * {size}, {y} + (j+1) * {size}) AS cell
        FROM range({int((xmin-x)//size)}, {int((xmax-x)//size)+1}) AS a(i),
             range({int((ymin-y)//size)}, {int((ymax-y)//size)+1}) AS b(j)
    ), clipped AS (
        SELECT i, j, layer, id, height,
            unnest(ST_Dump(ST_Intersection(geom, cell))) AS part
        FROM surfaces JOIN grid ON ST_Intersects(geom, cell)
    )
    SELECT i, j, layer, id, height, part.path AS path, ST_Translate(part.geom, -{x}, -{y}) AS geom
    FROM clipped WHERE ST_Area(part.geom) > 0.0001""")
    # Her hücreyi merkezden dört üçgene ayır. Kara, deniz ve yol aynı
    # kenarları paylaşır; çapraz dahil hiçbir kenar 5 m'yi geçmez.
    c = TERRAIN_CELL
    if size % c or c > 5 or field["x0"] % c or field["z0"] % c:
        raise ValueError("Arazi ve karo ızgaraları hizalı değil")
    con.execute(f"""CREATE TEMP TABLE faces AS
        WITH cells AS (
            SELECT x, y, {field['x0']} + x * {c} AS dx, {-field['z0']} + y * {c} AS dy
            FROM range({field['width'] - 1}) AS a(x), range({field['height'] - 1}) AS b(y)
        ), corners AS (
            SELECT [ST_Point(0,0), ST_Point({c},0), ST_Point({c},{c}), ST_Point(0,{c}), ST_Point(0,0)] AS p
        )
        SELECT x, y, side, ST_Translate(ST_MakePolygon(ST_MakeLine(
            [p[side], p[side+1], ST_Point({c/2},{c/2}), p[side]])), dx, dy) AS face
        FROM cells, corners, range(1, 5) AS s(side)""")
    polygons = con.execute("""WITH clipped AS (
        SELECT i, j, layer, id, height, path, x, y, side,
            unnest(ST_Dump(ST_Intersection(geom, face))) AS part
        FROM pieces JOIN faces ON ST_Intersects(geom, face)
        WHERE layer != 'buildings'
    ), polys AS (
        SELECT i, j, layer, id, height, path, x, y, side, part.path AS sub, part.geom AS poly
        FROM clipped WHERE ST_Area(part.geom) > 0
        UNION ALL
        SELECT i, j, layer, id, height, path, 0, 0, 0, [], geom FROM pieces WHERE layer = 'buildings'
    )
    SELECT i, j, layer, id, height, ST_AsGeoJSON(poly)
    FROM polys ORDER BY i, j, layer, id, path, x, y, side, sub""").fetchall()
    shapes = {f"way/{e['id']}": e['tags']['roof:shape'] for e in golden_geometry()
              if e['type'] == 'way' and 'roof:shape' in e.get('tags', {})}
    return {
        "shapes": shapes,
        "crs": CRS, "origin": [x, y], "snapshot": OSM_SNAPSHOT, "heights": counts,
        "matches": matches, "terrain": field,
        "polygons": [[i, j, layer, fid, h, json.loads(poly)["coordinates"]]
                     for i, j, layer, fid, h, poly in polygons],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("size", type=int)
    parser.add_argument("landmark_ids", nargs="*")
    args = parser.parse_args()
    with duckdb.connect() as db:
        with redirect_stdout(sys.stderr):
            field = terrain_info()
        project(db)
        with redirect_stdout(sys.stderr):
            promote(db)
        crossings = surfaces(db, args.landmark_ids)
        json.dump(dict(export(db, args.size, field), crossings=crossings), sys.stdout, allow_nan=False, separators=(",", ":"))
