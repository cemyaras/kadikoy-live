/// <reference types="vite/client" />
import { test, expect } from '@playwright/test';
import { BufferGeometry, Float32BufferAttribute, type Mesh } from 'three/webgpu';
import { WallAO } from '../compiler/ao';
import { Mesh as TileMesh } from '../compiler/mesh';
import { loadTerrain, type Terrain } from '../src/terrain';
import { fitBuildings, type Part } from '../src/tiles/buildings';
import type {} from '../src/debug/kl';

test('iki karodaki tek binanın iç çukuru ve alan ağırlıklı çatı kotu ortaktır', async () => {
  const field = Buffer.alloc(5 * 3 * 4);
  for (let i = 0; i < 15; i++) field.writeFloatLE(i === 6 ? 2 : 4, i * 4);
  await loadTerrain(new URL('http://localhost/'), {
    uri: `data:application/octet-stream;base64,${field.toString('base64')}`,
    width: 5, height: 3, cell: 5, x0: -10, z0: 0, min: 2, max: 4, format: 'float32-le', license: 'test',
  });
  const pieces = [-10, 0].map(x => {
    const mesh = new TileMesh();
    mesh.add([[[x, 0], [x + 10, 0], [x + 10, 10], [x, 10], [x, 0]]], 12, new WallAO(250));
    const geometry = new BufferGeometry().setIndex(mesh.indices)
      .setAttribute('position', new Float32BufferAttribute(mesh.positions, 3));
    const parts: Part[] = [[1, mesh.positions.length / 3, mesh.indices.length]];
    return { geometry, parts };
  });
  fitBuildings(pieces, 5);
  // Sekiz hücrenin dördünde ortalama 3,5 m, diğerlerinde 4 m.
  for (const { geometry } of pieces) {
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBe(2);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(12 + 3.75);
  }
});

test('manifest ızgarası, bilineer kot ve Rıhtım–Altıyol profili', async ({ page }) => {
  const manifest = page.waitForResponse(r => r.url().endsWith('/tiles/manifest.json'));
  const binary = page.waitForResponse(r => r.url().endsWith('/tiles/terrain.bin'));
  await page.goto('/?webgl=1&cam=0,1060,0,0,0,0');
  await page.waitForFunction(() => window.__kl?.ready);
  const { version, terrain }: { version: number; terrain: Terrain } = await (await manifest).json();
  expect(version).toBe(2);
  const raw = await (await binary).body();
  const { width, height, x0, z0, cell } = terrain;
  expect(raw.length).toBe(width * height * 4);
  const read = (i: number) => raw.readFloatLE(i * 4);
  const col = Math.floor(width * 0.75), row = Math.floor(height * 0.35);
  const i = row * width + col;
  const result = await page.evaluate(async ({ module, x, z }) => {
    const { heightAt }: typeof import('../src/terrain') = await import(module);
    return {
      sample: heightAt(x, z), quay: heightAt(-213.61, 43.83),
      hill: heightAt(262.01, -133.82), bull: heightAt(293.4, 77.8),
    };
  }, { module: '/src/terrain/index.ts', x: x0 + (col + 0.25) * cell, z: z0 - (row + 0.75) * cell });
  expect(result.sample).toBeCloseTo((3 * read(i) + read(i + 1) + 9 * read(i + width) + 3 * read(i + width + 1)) / 16, 5);
  expect(result.quay).toBeCloseTo(1.6, 0);
  expect(result.hill - result.quay).toBeCloseTo(17.4, 0);
  expect(result.bull).toBeGreaterThan(result.quay);
});

test('kıyı denizle birleşir, yollar ve bina kesitleri araziye oturur', async ({ page }) => {
  await page.goto('/?webgl=1');
  await page.waitForFunction(() => window.__kl?.ready);
  const result = await page.evaluate(async ({ tiles, terrain }) => {
    const { loadTiles }: typeof import('../src/tiles') = await import(tiles);
    const { heightAt, surfaceAt }: typeof import('../src/terrain') = await import(terrain);
    const { group, fitTerrain } = await loadTiles();
    const layers: Mesh[] = [];
    group.traverse(object => {
      if ('isMesh' in object) layers.push(object as Mesh);
    });
    const original = layers.map(mesh => mesh.geometry.getAttribute('position').clone());
    fitTerrain();
    const sea = new Set<string>(), land = new Map<string, number>();
    let baseGap = -Infinity, roofGap = Infinity, bases = 0, roofs = 0;
    let longest = 0, roadError = 0, waterError = 0;
    layers.forEach(({ material, geometry }, m) => {
      if (Array.isArray(material)) throw new Error('Beklenmeyen çoklu malzeme');
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (material.name === 'buildings') {
          if (original[m].getY(i) === 0) {
            bases++;
            baseGap = Math.max(baseGap, y - heightAt(x, z));
          } else {
            roofs++;
            roofGap = Math.min(roofGap, y - heightAt(x, z));
          }
        } else if (material.name === 'sea') {
          sea.add(`${x}:${z}`);
          waterError = Math.max(waterError, Math.abs(y));
        } else if (material.name === 'land') {
          land.set(`${x}:${z}`, y);
        } else if (material.name === 'roads') {
          roadError = Math.max(roadError, Math.abs(y - surfaceAt(x, z) - 0.06));
        }
      }
      if (material.name !== 'roads') return;
      const index = geometry.index!;
      for (let i = 0; i < index.count; i++) {
        const a = index.getX(i), b = index.getX(i % 3 === 2 ? i - 2 : i + 1);
        longest = Math.max(longest, Math.hypot(p.getX(a) - p.getX(b), p.getZ(a) - p.getZ(b)));
      }
    });
    const shore = [...land.keys()].filter(k => sea.has(k));
    let coastError = 0;
    for (const key of shore) {
      const [x, z] = key.split(':').map(Number);
      waterError = Math.max(waterError, Math.abs(land.get(key)!));
      coastError = Math.max(coastError, Math.abs(heightAt(x, z)));
    }
    return { bases, roofs, baseGap, roofGap, longest, roadError, shore: shore.length, waterError, coastError };
  }, { tiles: '/src/tiles/index.ts', terrain: '/src/terrain/index.ts' });
  expect(result.bases).toBeGreaterThan(0);
  expect(result.roofs).toBe(result.bases);
  expect(result.baseGap).toBeLessThan(0.00001);
  expect(result.roofGap).toBeGreaterThan(0);
  expect(result.shore).toBeGreaterThan(100);
  expect(result.waterError).toBe(0);
  expect(result.coastError).toBeLessThan(0.1);
  expect(result.longest).toBeGreaterThan(0);
  expect(result.longest).toBeLessThanOrEqual(5.0001);
  expect(result.roadError).toBeLessThan(0.00001);
});
