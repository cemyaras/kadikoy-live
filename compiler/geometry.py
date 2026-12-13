"""GeoParquet → metre cinsinden kırpılmış poligonlar; JSON yalnızca süreçler arasında."""
import argparse
import json
import sys
from contextlib import redirect_stdout

import duckdb

from pipeline.golden import CANONICAL, CRS, LAYERS, project, promote
from pipeline.sources import OSM_SNAPSHOT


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
        SELECT IF(sea, 'sea', 'land'), '', 0, geom FROM regions
        UNION ALL
        SELECT 'roads', '', 0.06, ST_Intersection(boundary,
            (SELECT ST_Union_Agg(ST_Buffer(geom, width / 2, 3) ORDER BY id) FROM roads))
        FROM area""")


def export(con, size):
    x, y, xmin, ymin, xmax, ymax = con.execute("""SELECT ST_X(origin), ST_Y(origin),
        ST_XMin(boundary), ST_YMin(boundary), ST_XMax(boundary), ST_YMax(boundary)
        FROM area""").fetchone()
    counts = dict(con.execute("""SELECT height_source, count(*) FROM buildings
        GROUP BY 1 ORDER BY 1""").fetchall())
    matches = con.execute("""SELECT id, round(ST_X(center)-ST_X(origin), 2),
        round(ST_Y(origin)-ST_Y(center), 2) FROM replacements, area ORDER BY id""").fetchall()
    polygons = con.execute(f"""WITH grid AS (
        SELECT i, j, ST_MakeEnvelope({x} + i * {size}, {y} + j * {size},
            {x} + (i+1) * {size}, {y} + (j+1) * {size}) AS cell
        FROM range({int((xmin-x)//size)}, {int((xmax-x)//size)+1}) AS a(i),
             range({int((ymin-y)//size)}, {int((ymax-y)//size)+1}) AS b(j)
    ), pieces AS (
        SELECT i, j, layer, id, height,
            unnest(ST_Dump(ST_Intersection(geom, cell))) AS part
        FROM surfaces JOIN grid ON ST_Intersects(geom, cell)
    )
    SELECT i, j, layer, height, ST_AsGeoJSON(ST_Translate(part.geom, -{x}, -{y}))
    FROM pieces WHERE ST_Area(part.geom) > 0.0001
    ORDER BY i, j, layer, id, part.path""").fetchall()
    return {
        "crs": CRS, "origin": [x, y], "snapshot": OSM_SNAPSHOT, "heights": counts,
        "matches": matches,
        "polygons": [[i, j, layer, h, json.loads(poly)["coordinates"]]
                     for i, j, layer, h, poly in polygons],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("size", type=int)
    parser.add_argument("landmark_ids", nargs="*")
    args = parser.parse_args()
    with duckdb.connect() as db:
        project(db)
        with redirect_stdout(sys.stderr):
            promote(db)
        surfaces(db, args.landmark_ids)
        json.dump(export(db, args.size), sys.stdout, allow_nan=False)
