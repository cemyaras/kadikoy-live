import { crc32, deflateSync } from 'node:zlib';
import type { Layer, Rings } from './mesh.js';

function uint32(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function chunk(name: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([uint32(data.length), body, uint32(crc32(body))]);
}

// Kuzey yukarı, merkez sahne orijini. Bir piksel 2 × 2 m; kot verisi içermez.
export function minimap(polygons: [number, number, Layer, string, number, Rings][]) {
  let width = 0, height = 0;
  for (const [, , layer, , , rings] of polygons) {
    if (layer !== 'land' && layer !== 'sea') continue;
    for (const [x, y] of rings[0]) {
      width = Math.max(width, Math.ceil(Math.abs(x)));
      height = Math.max(height, Math.ceil(Math.abs(y)));
    }
  }
  const stride = width + 1; // PNG satır başında filtre 0.
  const pixels = Buffer.alloc(stride * height);
  const palette = { sea: 0, land: 1, buildings: 2, roads: 3, paving: 3, walk: 1, paint: 3 };
  for (const [, , layer, , , rings] of polygons) {
    if (layer === 'sea') continue;
    const rows = rings[0].map(([, y]) => Math.ceil((height - y - 1) / 2));
    const end = Math.max(...rows);
    for (let row = Math.min(...rows); row < end; row++) {
      const y = height - 2 * row - 1;
      const cuts: number[] = [];
      for (const ring of rings) {
        for (let i = 1; i < ring.length; i++) {
          const [x0, y0] = ring[i - 1], [x1, y1] = ring[i];
          if ((y0 >= y) === (y1 >= y)) continue;
          const x = x0 + (x1 - x0) * (y - y0) / (y1 - y0);
          cuts.push(Math.ceil((width + x - 1) / 2));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2) {
        for (let col = cuts[i]; col < cuts[i + 1]; col++) {
          const p = row * stride + 1 + col;
          pixels[p] = Math.max(pixels[p], palette[layer]);
        }
      }
    }
  }
  // Yol yüzeyi birleşik geliyor. Geniş kesimlerin içini ayrı renkle vurgula.
  const map = Buffer.from(pixels);
  for (let p = stride + 1; p < pixels.length - stride; p++) {
    if (pixels[p] === 3 && pixels[p - 1] === 3 && pixels[p + 1] === 3 &&
        pixels[p - stride] === 3 && pixels[p + stride] === 3) map[p] = 4;
  }
  const header = Buffer.concat([uint32(width), uint32(height), Buffer.from([8, 3, 0, 0, 0])]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('PLTE', Buffer.from('3d7a80e6dac3bdb3a2f4f1e6d6a35c', 'hex')),
    chunk('IDAT', deflateSync(map)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
