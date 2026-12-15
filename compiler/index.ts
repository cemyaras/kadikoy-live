import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { WallAO } from './ao.js';
import { glb } from './glb.js';
import { landmarks } from './landmarks/index.js';
import { Mesh, type Layer, type Rings } from './mesh.js';
import { minimap } from './minimap.js';
import type { Terrain } from '../src/terrain/index.js';

const { values } = parseArgs({ options: { area: { type: 'string' } } });
if (values.area !== 'golden') throw new Error('Kullanım: npm run compile -- --area golden');

const start = performance.now();
const size = 250;
const root = 'dist/tiles';
interface Geometry {
  shapes: Record<string, string>;
  crossings: number;
  crs: string;
  origin: [number, number];
  snapshot: string;
  heights: Record<string, number>;
  matches: [string, number, number][];
  polygons: [number, number, Layer, string, number, Rings][];
  terrain: Terrain;
}

const { shapes, crossings, crs, origin, snapshot, heights, matches, polygons, terrain }: Geometry = JSON.parse(execFileSync('uv', [
  'run', '--with-requirements', 'pipeline/requirements.txt', 'python', '-m', 'compiler.geometry', String(size),
  ...Object.values(landmarks).map(({ id }) => id),
], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 96 * 1024 * 1024 }));

for (const site of Object.values(landmarks)) {
  const match = matches.find(([id]) => id === site.id);
  if (!match || Math.hypot(match[1] - site.x, match[2] - site.z) > 0.5) {
    throw new Error(`Özel obje ile bina merkezi eşleşmiyor: ${site.id}`);
  }
}

const grid = new Map<string, { bounds: number[]; meshes: Map<Layer, Mesh>; parts: [number, number, number][] }>();
const features = new Map<string, number>();
const ao = new WallAO(size);
for (const [i, j, layer, fid, height, rings] of polygons) {
  const id = `${i}_${j}`;
  const bounds = [i * size, -(j + 1) * size, (i + 1) * size, -j * size];
  const tile = grid.get(id) ?? { bounds, meshes: new Map<Layer, Mesh>(), parts: [] as [number, number, number][] };
  const mesh = tile.meshes.get(layer) ?? new Mesh();
  mesh.add(rings, height, layer === 'buildings' ? ao : undefined);
  if (layer === 'buildings') {
    if (!features.has(fid)) features.set(fid, features.size);
    const shape = shapes[fid];
    const roof = !shape ? 0 : ['hipped', 'gabled', 'pyramidal', 'half-hipped'].includes(shape) ? 1 : 2;
    const code = (Number(fid.split('/')[1]) % 4000000) * 4 + roof;
    while (mesh.detail.length < mesh.positions.length / 3) mesh.detail.push(code);
    tile.parts.push([features.get(fid)!, mesh.positions.length / 3, mesh.indices.length]);
  }
  tile.meshes.set(layer, mesh);
  grid.set(id, tile);
}
if (!grid.size) throw new Error('Karo üretilmedi');

await MeshoptEncoder.ready;
rmSync(root, { recursive: true, force: true });
mkdirSync(root, { recursive: true });
copyFileSync(`data/canonical/${values.area}/${terrain.uri}`, `${root}/${terrain.uri}`);
const locator = minimap(polygons);
writeFileSync(`${root}/minimap.png`, locator);
// Yalnız gerçek kara-deniz sınırı, karo kenarları değil.
const land = new Set<string>();
for (const { meshes } of grid.values()) {
  const p = meshes.get('land')?.positions ?? [];
  for (let i = 0; i < p.length; i += 3) land.add(p[i] + ':' + p[i + 2]);
}
const edge: [number, number][] = [];
for (const { meshes } of grid.values()) {
  const p = meshes.get('sea')?.positions ?? [];
  for (let i = 0; i < p.length; i += 3) {
    if (land.has(p[i] + ':' + p[i + 2])) edge.push([p[i], p[i + 2]]);
  }
}
const tiles = Array.from(grid, ([id, { bounds, meshes, parts }]) => {
  // GitHub Pages model/gltf-binary'yi sıkıştırırken bazı dosyaları boş gönderiyor; .bin sıkıştırılmıyor.
  const uri = `${id}.bin`;
  const buildings = meshes.get('buildings');
  if (buildings) buildings.colors = ao.bake(buildings.positions);
  const sea = meshes.get('sea');
  if (sea) {
    const p = sea.positions;
    for (let i = 0; i < p.length; i += 3) {
      let d2 = 32 ** 2;
      for (const [x, z] of edge) d2 = Math.min(d2, (x - p[i]) ** 2 + (z - p[i + 2]) ** 2);
      sea.detail.push(Math.sqrt(d2));
    }
  }
  const bytes = glb(meshes);
  writeFileSync(`${root}/${uri}`, bytes);
  return { id, bounds, lod: 0, uri, bytes: bytes.length, parts };
});
const manifest = { version: 2, area: values.area, crs, origin, snapshot, tileSize: size, terrain, tiles };
writeFileSync(`${root}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');

const elapsed = ((performance.now() - start) / 1000).toFixed(2);
const total = tiles.reduce((sum, tile) => sum + tile.bytes, 0);
const report = [
  '# S2 — Altın sahne', '',
  'K3 yüksekliği saçak kotunu belirler. Eğimli çatılar bu kotun üzerine çıkar.',
  `İşaretlenen yaya geçidi sayısı ${crossings}. Kıyı uzaklık alanı ${edge.length} ortak köşeden örneklenir.`,
  `\`npm run compile -- --area golden\` · © OpenStreetMap katkıcıları (ODbL), ${snapshot}.`,
  `GeoParquet: ${crs}; sahne orijini (doğu, kuzey): ${origin.map(v => v.toFixed(3)).join(', ')} m.`,
  'Manifest sınırları [minX, minZ, maxX, maxZ], X doğu, Z güney. Tek LOD, GLB + EXT_meshopt_compression.',
  `Bina AO (COLOR_0, doğrusal RGB): ${ao.min}–${ao.max} / 255.`,
  `Mini harita: minimap.png, 2 m/piksel, ${locator.length} bayt (ODbL).`,
  `Ayrı arazi: FABDEM V1-2 (${terrain.license}), ${terrain.width} × ${terrain.height} float32, ` +
    `${terrain.min.toFixed(2)}–${terrain.max.toFixed(2)} m; ${terrain.width * terrain.height * 4} bayt.`,
  '',
  `**${tiles.length} karo** (${size} × ${size} m), toplam **${total} bayt**.`,
  '', '| Karo | GLB (bayt) |', '|---|---:|',
  ...tiles.map(t => `| ${t.id} | ${t.bytes} |`),
  '', '## Bina yükseklikleri (karo kesiminden önce)', '',
  '| height_source | Adet |', '|---|---:|',
  ...['osm_height', 'osm_levels', 'gba', 'rule'].map(k => `| ${k} | ${heights[k] ?? 0} |`),
  '', 'GBA lisans onayı beklediği için kullanılmadı. OSM yüksekliği veya kat sayısı yoksa',
  'bina tipi ve OSM kimliğiyle belirlenen kat sayısı kullanıldı (3,2 m/kat).',
  'Ayak izi olmayan nokta binalar dahil edilmedi.', '',
  '## Özel objeler', '',
  'Yükseklik sayıları kanoniktir. Karo kesiminden önce yalnızca şu gri kütleler çıkarıldı (merkez X, Z):', '',
  ...matches.map(([id, x, z]) => `- \`${id}\`: ${x}, ${z} m`), '',
];
mkdirSync('reports', { recursive: true });
writeFileSync('reports/s2-compile.md', report.join('\n'));
console.log(`${tiles.length} karo · ${total} bayt · ${elapsed} sn`);
