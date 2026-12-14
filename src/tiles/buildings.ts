import type { BufferGeometry } from 'three/webgpu';
import { heightAt, surfaceAt } from '../terrain/index.js';

// Aynı bina farklı karolarda da aynı kimliği taşır; son indisler hariç.
export type Part = [id: number, vertexEnd: number, indexEnd: number];
type Point = { x: number; z: number };
type Stats = { min: number; integral: number; area: number };

// Çatı izdüşümünü ızgara ve iki köşegen ailesi boyunca böl. Her parçada
// çizilen yüz düzlemsel, bilineer alan ise ikinci dereceden bir polinom.
const axes = [(p: Point) => p.x, (p: Point) => p.z, (p: Point) => p.x + p.z, (p: Point) => p.x - p.z];

function integrate(stats: Stats, polygon: Point[], cell: number, axis = 0) {
  for (; axis < axes.length; axis++) {
    const project = axes[axis];
    const values = polygon.map(project);
    const cut = (Math.floor((Math.min(...values) + 1e-8) / cell) + 1) * cell;
    if (cut >= Math.max(...values) - 1e-8) continue;
    const low: Point[] = [], high: Point[] = [];
    polygon.forEach((a, i) => {
      const j = (i + 1) % polygon.length, b = polygon[j];
      const u = values[i] - cut, v = values[j] - cut;
      if (u <= 0) low.push(a);
      if (u >= 0) high.push(a);
      if (u * v < 0) {
        const t = u / (u - v);
        const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        low.push(p);
        high.push(p);
      }
    });
    integrate(stats, low, cell, axis + 1);
    integrate(stats, high, cell, axis);
    return;
  }

  const mid = (a: Point, b: Point) => heightAt((a.x + b.x) / 2, (a.z + b.z) / 2);
  const a = polygon[0];
  for (let i = 1; i < polygon.length - 1; i++) {
    const b = polygon[i], c = polygon[i + 1];
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
    stats.integral += area * (mid(a, b) + mid(b, c) + mid(c, a)) / 3;
    stats.area += area;
  }
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const start = heightAt(p.x, p.z), end = heightAt(q.x, q.z);
    stats.min = Math.min(stats.min, start, surfaceAt(p.x, p.z));
    // Kenar üzerindeki parabolün iç minimumu.
    const k = 2 * (start + end - 2 * mid(p, q));
    const slope = end - start - k;
    if (k > 0 && slope < 0 && slope > -2 * k) {
      stats.min = Math.min(stats.min, start - slope * slope / (4 * k));
    }
  });
}

export function fitBuildings(buildings: { geometry: BufferGeometry; parts: Part[] }[], cell: number) {
  const footprints = new Map<number, Stats>();
  for (const { geometry, parts } of buildings) {
    const p = geometry.getAttribute('position'), index = geometry.index;
    if (!index || parts.at(-1)?.[1] !== p.count || parts.at(-1)?.[2] !== index.count) {
      throw new Error('Bina kesitleri geometriyle uyuşmuyor');
    }
    let start = 0;
    for (const [id, , end] of parts) {
      const stats = footprints.get(id) ?? { min: Infinity, integral: 0, area: 0 };
      for (; start < end; start += 3) {
        const ids = [index.getX(start), index.getX(start + 1), index.getX(start + 2)];
        if (ids.some(i => p.getY(i) === 0)) continue;
        integrate(stats, ids.map(i => ({ x: p.getX(i), z: p.getZ(i) })), cell);
      }
      footprints.set(id, stats);
    }
  }
  for (const { geometry, parts } of buildings) {
    const p = geometry.getAttribute('position');
    let start = 0;
    for (const [id, end] of parts) {
      const stats = footprints.get(id)!;
      if (!stats.area) throw new Error(`Boş bina ayak izi: ${id}`);
      const mean = stats.integral / stats.area;
      for (; start < end; start++) {
        const height = p.getY(start);
        p.setY(start, height ? mean + height : stats.min);
      }
    }
  }
}
