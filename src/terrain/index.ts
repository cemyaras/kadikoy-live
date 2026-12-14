export interface Terrain {
  uri: string;
  format: 'float32-le';
  width: number;
  height: number;
  cell: number;
  x0: number;
  z0: number;
  min: number;
  max: number;
  license: string;
}

let field: Terrain;
let samples: Float32Array;

export async function loadTerrain(base: URL, terrain: Terrain) {
  if (!terrain || terrain.format !== 'float32-le' || typeof terrain.uri !== 'string' ||
      ![terrain.width, terrain.height].every(n => Number.isInteger(n) && n >= 2) ||
      ![terrain.x0, terrain.z0, terrain.cell].every(Number.isFinite) || terrain.cell <= 0) {
    throw new Error('Geçersiz arazi manifesti');
  }
  const response = await fetch(new URL(terrain.uri, base));
  if (!response.ok) throw new Error(`${terrain.uri}: HTTP ${response.status}`);
  const data = new DataView(await response.arrayBuffer());
  if (data.byteLength !== terrain.width * terrain.height * 4) throw new Error('Arazi boyutu uyuşmuyor');
  const heights = new Float32Array(terrain.width * terrain.height);
  for (let i = 0; i < heights.length; i++) {
    heights[i] = data.getFloat32(4 * i, true);
    if (!Number.isFinite(heights[i])) throw new Error(`Geçersiz arazi kotu: ${i}`);
  }
  field = terrain;
  samples = heights;
}

// Güneybatıdan kuzeye doğru satırlar; sahne dışında en yakın kenarı uzat.
export function heightAt(x: number, z: number) {
  return sample(x, z, false);
}

// Yollar hücre merkezinde birleşen dört düz yüzü tam olarak izler.
export function surfaceAt(x: number, z: number) {
  return sample(x, z, true);
}

function sample(x: number, z: number, planar: boolean) {
  if (!field) throw new Error('Arazi henüz yüklenmedi');
  const { width, height, cell, x0, z0 } = field;
  const u = Math.max(0, Math.min(width - 1, (x - x0) / cell));
  const v = Math.max(0, Math.min(height - 1, (z0 - z) / cell));
  const col = Math.min(Math.floor(u), width - 2), row = Math.min(Math.floor(v), height - 2);
  const i = row * width + col, dx = u - col, dy = v - row;
  if (planar) {
    const a = samples[i], b = samples[i + 1], c = samples[i + width], d = samples[i + width + 1];
    // Bilineer dx*dy teriminin köşeler ve merkez arasındaki doğrusal karşılığı.
    const xy = Math.max(0, dx + dy - 1) + Math.min(dx, dy, 1 - dx, 1 - dy) / 2;
    return a + (b - a) * dx + (c - a) * dy + (d - b - c + a) * xy;
  }
  const south = samples[i] * (1 - dx) + samples[i + 1] * dx;
  const north = samples[i + width] * (1 - dx) + samples[i + width + 1] * dx;
  return south * (1 - dy) + north * dy;
}
