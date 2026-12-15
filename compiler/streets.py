"""Araç, yaya ve kaldırım yüzeylerini aynı yol birleşiminden çıkar."""
import json
import math
from collections import Counter


def street_layers(con):
    con.execute("""CREATE TEMP TABLE street_mask AS
        WITH buffered AS (
          SELECT id, kind IN ('pedestrian','footway','steps','path','cycleway') AS foot,
                 ST_Buffer(geom, width / 2, 3) AS g FROM roads
        ), merged AS (
          SELECT ST_Union_Agg(g ORDER BY id) AS streets,
                 ST_Union_Agg(g ORDER BY id) FILTER (NOT foot) AS motor
          FROM buffered
        )
        SELECT ST_Intersection(streets, geom) AS streets,
               ST_Intersection(motor, geom) AS motor, geom AS land
        FROM merged, regions WHERE NOT sea""")
    con.execute("""INSERT INTO surfaces
        SELECT 'roads', '', 0.06, motor FROM street_mask
        UNION ALL
        SELECT 'paving', '', 0.06, ST_Difference(streets, motor) FROM street_mask
        UNION ALL
        SELECT 'walk', '', 0.21, ST_Difference(
          ST_Intersection(ST_Buffer(motor, 1.65, 2), land), streets) FROM street_mask""")

    # Ana caddelerin birleşim noktasından geriye çekilmiş yaya geçitleri.
    rows = con.execute("""SELECT id, width, ST_AsGeoJSON(unnest(ST_Dump(geom)).geom)
        FROM roads WHERE kind IN ('primary','secondary','tertiary','residential')
        ORDER BY id""").fetchall()
    lines = [(w, json.loads(g)['coordinates']) for _, w, g in rows]
    nodes = Counter(tuple(p) for _, line in lines for p in line)
    paint, crossings = [], []
    for width, line in lines:
        if width < 7:
            continue
        distance = 0
        for a, b in zip(line, line[1:]):
            length = math.dist(a, b)
            if length < 0.01:
                continue
            dx, dy = (b[0] - a[0]) / length, (b[1] - a[1]) / length

            def stripe(u, v, left, right):
                ring = [[a[0] + dx * x - dy * y, a[1] + dy * x + dx * y]
                        for x, y in [(u, left), (u, right), (v, right), (v, left), (u, left)]]
                paint.append([ring])

            for sign in (1, -1):
                edge = sign * (width / 2 - 0.32)
                stripe(0, length, edge - 0.07, edge + 0.07)
            offset = -distance % 7
            while offset < length:
                stripe(offset, min(offset + 3, length), -0.09, 0.09)
                offset += 7
            distance += length
            for node, mid in [(a, 9), (b, length - 9)]:
                if nodes[tuple(node)] < 2 or mid < 2 or mid > length - 2:
                    continue
                center = (a[0] + dx * mid, a[1] + dy * mid)
                if any(math.dist(center, p) < 13 for p in crossings):
                    continue
                crossings.append(center)
                for i in range(-int(width / 2 - 0.6), int(width / 2 - 0.6) + 1):
                    stripe(mid - 1.6, mid + 1.6, i - 0.28, i + 0.28)
    if paint:
        con.execute("""INSERT INTO surfaces SELECT 'paint', '', 0.077,
            ST_Intersection(ST_Union_Agg(piece), motor) FROM (
              SELECT unnest(ST_Dump(ST_GeomFromGeoJSON(?))).geom AS piece
            ), street_mask GROUP BY motor""",
                    [json.dumps({'type': 'MultiPolygon', 'coordinates': paint})])
    return len(crossings)
