import { Box2, ShapeUtils, Vector2, type BufferGeometry } from 'three/webgpu';

interface Footprint {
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

export interface Apartment extends Pick<Footprint, 'geometry' | 'vertices' | 'height'> {
  id: string;
  roof: Vector2;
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

export function planApartments(geometries: BufferGeometry[], onRoad: (p: Vector2) => boolean) {
  const buildings = geometries.flatMap(footprints);
  const apartments: Apartment[] = [];
  for (const building of buildings) {
    const { ring, height, bounds } = building;
    const area = -ShapeUtils.area(ring);
    if (height < 12.7 || height > 32.1 || area < 45 || area > 650) continue;
    // Karo kesitini cephe sanma; bir binaya iki depo koyma.
    if (ring.some(p => p.x % 250 === 0 || p.y % 250 === 0)) continue;
    const roof = bounds.getCenter(new Vector2());
    if (!roofFits(building, roof)) continue;
    const vicinity = bounds.clone().expandByScalar(2);
    const neighbors = buildings.filter(other => vicinity.intersectsBox(other.bounds));
    const fronts: Front[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const width = a.distanceTo(b);
      if (width < 4.8 || width > 38) continue;
      const normal = new Vector2(a.y - b.y, b.x - a.x).divideScalar(width);
      const center = a.clone().lerp(b, 0.5);
      // Bitişik nizamda ortak duvarlar ve dar arka bahçeler dükkân cephesi değil.
      const clear = [0.08, 0.5, 0.92].every(t => {
        const probe = a.clone().lerp(b, t).addScaledVector(normal, 1.4);
        return !neighbors.some(other => contains(other, probe));
      });
      if (clear && [2, 4, 6, 8].some(d => onRoad(center.clone().addScaledVector(normal, d)))) {
        fronts.push({ center, width, yaw: Math.atan2(normal.x, normal.y) });
      }
    }
    if (!fronts.length) continue;
    // S2 katmanında OSM kimliği yok; başlangıç köşesinden bağımsız yerel özellik kimliği.
    const id = ring.map(p => `${p.x},${p.y}`).sort().join(';');
    apartments.push({ id, height, roof, fronts, geometry: building.geometry, vertices: building.vertices });
  }
  return apartments;
}
