import { Box2, ShapeUtils, Vector2, type BufferGeometry } from 'three/webgpu';

export interface Footprint {
  geometry: BufferGeometry;
  vertices: number[];
  ring: Vector2[];
  bounds: Box2;
  height: number;
}

export interface Front {
  center: Vector2;
  width: number;
  yaw: number;
}

export interface Building {
  id: string;
  pieces: Footprint[];
  market: boolean;
  detail: boolean;
  height: number;
  roof: Vector2;
  equipment: boolean;
  fronts: Front[];
}

// S2 Mesh.add: her duvarın ilk üçgeninde iki taban ve bir çatı köşesi
// var. Meshopt üçgenin başlangıcını değiştirebilir, yönünü değiştirmez.
function footprints(geometry: BufferGeometry): Footprint[] {
  const index = geometry.index;
  if (!index) throw new Error('S2: bina indisleri eksik');
  const p = geometry.getAttribute('position');
  const edges = new Map<number, { end: number; top: number }>();
  for (let i = 0; i < index.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const start = index.getX(i + j);
      const end = index.getX(i + (j + 1) % 3);
      if (p.getY(start) || p.getY(end)) continue;
      edges.set(start, { end, top: index.getX(i + (j + 2) % 3) });
      break;
    }
  }
  const result: Footprint[] = [];
  for (const [first, { top }] of edges) {
    const ring: Vector2[] = [];
    const vertices: number[] = [];
    let current = first;
    do {
      const edge = edges.get(current);
      if (!edge) throw new Error('S2: açık bina halkası');
      vertices.push(current, edge.top);
      ring.push(new Vector2(p.getX(current), p.getZ(current)));
      edges.delete(current);
      current = edge.end;
    } while (current !== first);
    if (ShapeUtils.isClockWise(ring)) {
      result.push({ geometry, vertices, ring, height: p.getY(top), bounds: new Box2().setFromPoints(ring) });
    }
  }
  return result;
}

function contains({ ring, bounds }: Footprint, p: Vector2) {
  if (!bounds.containsPoint(p)) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) {
      inside = !inside;
    }
  }
  return inside;
}

function roofFits(building: Footprint, p: Vector2) {
  return [-1.5, 0, 1.5].every(x => [-1.5, 0, 1.5].every(z =>
    contains(building, new Vector2(p.x + x, p.y + z))));
}

function cut(a: Vector2, b: Vector2) {
  return (a.x === b.x && a.x % 250 === 0) || (a.y === b.y && a.y % 250 === 0);
}

// S2 kimlik taşımıyor. Aynı yükseklikteki ters yönlü kesitleri tek plan altında topla.
function joinTiles(buildings: Footprint[]) {
  const groups = new Map(buildings.map(b => [b, [b]]));
  const seams = new Map<string, Footprint>();
  for (const building of buildings) {
    const { ring, height } = building;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (!cut(a, b)) return;
      const other = seams.get(`${height}:${b.toArray()}:${a.toArray()}`);
      seams.set(`${height}:${a.toArray()}:${b.toArray()}`, building);
      if (!other || groups.get(other) === groups.get(building)) return;
      const group = groups.get(other)!.concat(groups.get(building)!);
      for (const piece of group) groups.set(piece, group);
    });
  }
  return new Set(groups.values());
}

// Kenarları cephe genişliğine kırp; kısmi ortak duvar ve dar çıkmaları da yakala.
function blocked(ring: Vector2[], center: Vector2, normal: Vector2, half: number, depth: number) {
  const local = ring.map(p => p.clone().sub(center));
  return local.some((a, i) => {
    const b = local[(i + 1) % local.length];
    const x = a.cross(normal), dx = b.cross(normal) - x;
    if (Math.abs(x) > half && !dx) return false;
    const t = dx ? (-half - x) / dx : 0, u = dx ? (half - x) / dx : 1;
    const lo = Math.max(0, Math.min(t, u)), hi = Math.min(1, Math.max(t, u));
    if (lo > hi) return false;
    const z = a.dot(normal), dz = b.dot(normal) - z;
    // Ters yöndeki komşu kenar, cepheyle çakıştığında da engeldir.
    return Math.min(z + lo * dz, z + hi * dz) < depth &&
      Math.max(z + lo * dz, z + hi * dz) > (dx < 0 ? -0.02 : 0.01);
  });
}

export function planApartments(geometries: BufferGeometry[], onRoad: (p: Vector2) => boolean) {
  const buildings = geometries.flatMap(footprints);
  const apartments: Building[] = [], blocks: Building[] = [];
  const excluded = { special: 0, height: 0, outside: 0, area: 0, frontage: 0 };
  for (const pieces of joinTiles(buildings)) {
    const { height } = pieces[0];
    const bounds = new Box2().setFromPoints(pieces.flatMap(p => p.ring));
    const roof = bounds.getCenter(new Vector2());
    const { x, y: z } = roof;
    const levels = Math.round(height / 3.2);
    const market = levels <= 3;
    const fronts: Front[] = [];
    const id = pieces.flatMap(p => p.ring.map(v => `${v.x},${v.y}`)).sort().join(';');
    const block = { id, height, roof, fronts, pieces, market, detail: false, equipment: false };
    blocks.push(block);
    // İskeleler, Çarşı'daki bağımsız simge adayları ve Boğa çevresi (yerel metre).
    if ((x < -215 && z < 90) || [[-55, 52], [-72, 123], [32, 45], [71, 45], [294, 66]]
      .some(([a, b]) => bounds.distanceToPoint(new Vector2(a, b)) < 4)) {
      excluded.special++; continue;
    }
    const bazaar = x > -195 && x < 90 && z > x * 0.18 - 4 && z < 235;
    if (levels < 2 || levels > 10) { excluded.height++; continue; }
    if (market && !bazaar) { excluded.outside++; continue; }
    const area = pieces.reduce((sum, p) => sum - ShapeUtils.area(p.ring), 0);
    if (area < (market ? 20 : 45) || area > 650) { excluded.area++; continue; }
    const vicinity = bounds.clone().expandByScalar(10);
    const neighbors = buildings.filter(other => vicinity.intersectsBox(other.bounds));
    for (const { ring } of pieces) for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const width = a.distanceTo(b);
      if (cut(a, b) || width < 3 || width > 38) continue;
      const normal = new Vector2(a.y - b.y, b.x - a.x).divideScalar(width);
      const center = a.clone().lerp(b, 0.5);
      const probe = center.clone().addScaledVector(normal, 0.1);
      if (neighbors.some(p => contains(p, probe) || blocked(p.ring, center, normal, width / 2 - 0.15, 1.5))) continue;
      for (let d = 1; d <= 10; d++) {
        if (!onRoad(center.clone().addScaledVector(normal, d))) continue;
        if (!neighbors.some(p => blocked(p.ring, center, normal, 0.5, d))) {
          fronts.push({ center, width, yaw: Math.atan2(normal.x, normal.y) });
        }
        break;
      }
    }
    if (!fronts.length) { excluded.frontage++; continue; }
    const detail = bazaar || (x < -105 && z > -190 && z < 90) ||
      (x >= -150 && x < 345 && Math.abs(z - (0.18 * x + 13)) < 48);
    const equipment = !market && pieces.some(p => roofFits(p, roof));
    apartments.push(Object.assign(block, { detail, equipment }));
  }
  return { apartments, excluded, blocks };
}
