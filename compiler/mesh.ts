import { ShapeUtils, Vector2 } from 'three';
import type { WallAO } from './ao.js';

export const colors = {
  land: 0xbdb3a2,
  sea: 0x3d7a80,
  roads: 0x6f7a80,
  buildings: 0xd8d4ca,
};
export type Layer = keyof typeof colors;
export type Rings = [number, number][][];

export class Mesh {
  positions: number[] = [];
  indices: number[] = [];
  colors?: Uint8Array;

  add(coords: Rings, height: number, walls?: WallAO) {
    // GeoJSON: doğu/kuzey → sahne: X/-Z. Dış halka saat yönünün tersine.
    const rings = coords.map((points, index) => {
      const ring = points.slice(0, -1).map(([x, y]) => new Vector2(x, y));
      if (ShapeUtils.isClockWise(ring) === (index === 0)) ring.reverse();
      return ring;
    });
    const top = this.positions.length / 3;
    for (const [a, b, c] of ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
      this.indices.push(top + a, top + b, top + c);
    }
    for (const ring of rings) {
      for (const p of ring) this.positions.push(p.x, height, -p.y);
    }
    if (!walls) return;

    let start = top;
    for (const ring of rings) {
      const bottom = this.positions.length / 3;
      ring.forEach((p, i) => {
        this.positions.push(p.x, 0, -p.y);
        const j = (i + 1) % ring.length;
        walls.add(p, ring[j], height);
        this.indices.push(bottom + i, bottom + j, start + j, bottom + i, start + j, start + i);
      });
      start += ring.length;
    }
  }
}
