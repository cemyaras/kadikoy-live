import type { Vector2 } from 'three';

const radius = 12;
const cellIndex = (v: number) => Math.floor(v / radius);

interface Wall {
  a: Vector2;
  dx: number;
  dy: number;
  length: number;
  height: number;
}

export class WallAO {
  private cells = new Map<string, Wall[]>();
  min = 255;
  max = 0;

  constructor(private tileSize: number) {}

  add(a: Vector2, b: Vector2, height: number) {
    // Kırpma duvarları S3 halkasında kalsın, ancak göğü örtmesin.
    const onGrid = (v: number) => Math.abs(v - Math.round(v / this.tileSize) * this.tileSize) < 0.001;
    if ((a.x === b.x && onGrid(a.x)) || (a.y === b.y && onGrid(a.y))) return;
    const length = a.distanceTo(b);
    if (!length) return;
    const wall = { a, dx: (b.x - a.x) / length, dy: (b.y - a.y) / length, length, height };
    for (let i = cellIndex(Math.min(a.x, b.x)) - 1; i <= cellIndex(Math.max(a.x, b.x)) + 1; i++) {
      for (let j = cellIndex(Math.min(a.y, b.y)) - 1; j <= cellIndex(Math.max(a.y, b.y)) + 1; j++) {
        const key = `${i}:${j}`;
        const cell = this.cells.get(key) ?? [];
        cell.push(wall);
        this.cells.set(key, cell);
      }
    }
  }

  private sample(x: number, y: number, h: number) {
    const cell = this.cells.get(`${cellIndex(x)}:${cellIndex(y)}`);
    let cover = 0;
    for (const { a, dx, dy, length, height } of cell ?? []) {
      const u = x - a.x, v = y - a.y;
      // Yalnızca dışarı bakan yüzler; köşenin kendi iki duvarını sayma.
      const outward = u * dy - v * dx;
      if (height <= h || outward < 0.001) continue;
      const along = u * dx + v * dy;
      const distance = Math.hypot(outward, Math.max(0, -along, along - length));
      if (distance >= radius) continue;
      const elevation = Math.atan2(height - h, distance) / (Math.PI / 2);
      cover = Math.max(cover, elevation * (1 - distance / radius) * outward / distance);
    }
    return Math.round(255 * (1 - (h === 0 ? 0.22 : 0) - 0.26 * cover));
  }

  bake(positions: number[]) {
    const rgba = new Uint8Array(positions.length / 3 * 4);
    for (let i = 0, j = 0; i < positions.length; i += 3, j += 4) {
      const value = this.sample(positions[i], -positions[i + 2], positions[i + 1]);
      this.min = Math.min(this.min, value);
      this.max = Math.max(this.max, value);
      rgba.set([value, value, value, 255], j);
    }
    return rgba;
  }
}
