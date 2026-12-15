/// <reference types="vite/client" />
import { test, expect } from '@playwright/test';
import * as T from 'three/webgpu';
import { uniform } from 'three/tsl';
import { bullSite, landmarks } from '../compiler/landmarks';
import { addBazaar } from '../src/render/landmarks/bazaar';
import { addBull } from '../src/render/landmarks/bull';
import { addPiers } from '../src/render/landmarks/piers';
import { addStreet } from '../src/render/street';
import { WallAO } from '../compiler/ao';
import { Mesh as TileMesh } from '../compiler/mesh';
import { heightAt, loadTerrain, type Terrain } from '../src/terrain';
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
    const geometry = new T.BufferGeometry().setIndex(mesh.indices)
      .setAttribute('position', new T.Float32BufferAttribute(mesh.positions, 3));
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

async function slope() {
  const field = Buffer.alloc(16);
  [1, 21, 3, 23].forEach((h, i) => field.writeFloatLE(h, i * 4));
  await loadTerrain(new URL('http://localhost/'), {
    uri: `data:application/octet-stream;base64,${field.toString('base64')}`,
    width: 2, height: 2, cell: 800, x0: -400, z0: 400, min: 1, max: 23, format: 'float32-le', license: 'test',
  });
}

test('sokak örnekleri düşey, lamba lekesi ve temas gölgeleri eğimi izler', async () => {
  await slope();
  const scene = new T.Scene(), camera = new T.Camera();
  camera.position.set(-160, 12, -110);
  scene.add(new T.Mesh(new T.PlaneGeometry(12, 110).rotateX(-Math.PI / 2).translate(-160, 0, -110),
    new T.MeshStandardMaterial({ name: 'roads' })));
  const update = addStreet(scene, camera, 1, uniform(1));
  const kinds = new Set<string>();
  let patches = 0;
  for (const mesh of scene.children) {
    if (!mesh.visible || !(mesh instanceof T.Mesh)) continue;
    if (mesh instanceof T.InstancedMesh) {
      kinds.add(mesh.name);
      for (let i = 0; i < mesh.count; i++) {
        const matrix = new T.Matrix4();
        mesh.getMatrixAt(i, matrix);
        const { x, y, z } = new T.Vector3().setFromMatrixPosition(matrix);
        expect(Math.abs(y - heightAt(x, z))).toBeLessThanOrEqual(0.1);
        expect(new T.Vector3().setFromMatrixColumn(matrix, 1).normalize().y).toBeCloseTo(1);
      }
    } else if (mesh.material.transparent) {
      patches++;
      const p = mesh.geometry.getAttribute('position');
      let error = 0;
      for (let i = 0; i < p.count; i++) {
        error = Math.max(error, Math.abs(p.getY(i) - heightAt(p.getX(i), p.getZ(i))));
      }
      expect(error).toBeLessThanOrEqual(0.1);
    }
  }
  expect(kinds.has('lamp')).toBe(true);
  expect(kinds.has('plane') || kinds.has('linden')).toBe(true);
  expect(kinds.has('stop')).toBe(true);
  expect(patches).toBe(2);
  camera.position.y = 500;
  update();
  const far = scene.children.filter(o => o.visible);
  expect(far.filter(o => o.name !== 'tree-canopy')).toHaveLength(1);
  expect(far.find(o => o.name === 'tree-canopy')).toBeDefined();
});

test('temeller eğimi kapatır, iskeleler sıfırda ve bağlantılar karada biter', async () => {
  await slope();
  const scene = new T.Scene();
  addBazaar(scene, uniform(1));
  addBull(scene);
  addPiers(scene, uniform(1));
  scene.updateMatrixWorld();
  for (const site of [landmarks.mosque, landmarks.church, bullSite]) {
    const mesh = scene.getObjectByName(site.id) as T.Mesh;
    const disk = mesh.children[0];
    const top = mesh.position.y + (disk?.position.y ?? 0);
    const bottom = new T.Box3().setFromObject(mesh).min.y;
    const p = mesh.geometry.getAttribute('position');
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(v.y - bottom) > 0.001) continue;
      const h = heightAt(v.x, v.z);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    expect(low - bottom).toBeCloseTo(0.04, 2);
    expect(top - high).toBeCloseTo(site === bullSite ? 0.17 : 0.1, 2);
    if (site === bullSite) expect(disk.position.y).toBeCloseTo(0.17);
  }
  for (const [site, end] of [[landmarks.historicPier, -18.9], [landmarks.modernPier, -54]] as const) {
    const mesh = scene.getObjectByName(site.id) as T.Mesh;
    expect(mesh.position.y).toBe(0);
    const p = mesh.geometry.getAttribute('position');
    let samples = 0;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getZ(i) - end) > 0.001 || p.getY(i) < 0) continue;
      const v = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      expect(Math.abs(v.y - heightAt(v.x, v.z))).toBeLessThanOrEqual(0.1);
      samples++;
    }
    expect(samples).toBeGreaterThan(2);
  }
});

test('kıyı denizle birleşir, yollar ve bina kesitleri araziye oturur', async ({ page }) => {
  await page.goto('/?webgl=1');
  await page.waitForFunction(() => window.__kl?.ready);
  const result = await page.evaluate(async ({ tiles, terrain }) => {
    const { loadTiles }: typeof import('../src/tiles') = await import(tiles);
    const { heightAt, surfaceAt }: typeof import('../src/terrain') = await import(terrain);
    const { group, fitTerrain } = await loadTiles();
    const layers: T.Mesh[] = [];
    group.traverse(object => {
      if ('isMesh' in object) layers.push(object as T.Mesh);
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

test.describe('mobil sabit kamera', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  test('tuval ekranı taşırmaz ve mobil piksel bütçesine uyar', async ({page}) => {
    await page.goto('/?webgl=1&cam=0,1060,0,0,0,0,76');
    await page.waitForFunction(() => window.__kl?.ready);
    const canvas = page.locator('canvas');
    expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
    await expect(canvas).toHaveAttribute('width', '585');
  });
});
