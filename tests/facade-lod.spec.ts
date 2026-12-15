import { expect, test } from '@playwright/test';
import { BufferGeometry, Camera, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh as Mass,
  MeshStandardMaterial, Scene, Vector3 } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { WallAO } from '../compiler/ao';
import { Mesh } from '../compiler/mesh';
import { planApartments } from '../compiler/facade/plan';
import type {} from '../src/debug/kl';
import { addApartments } from '../src/render/facade';
import { prepareMass } from '../src/render/facade/mass';
import { heightAt, loadTerrain } from '../src/terrain';
import { fitBuildings } from '../src/tiles/buildings';

test('eğimde L0/L1 vitrinleri zeminden, katlar ve L2 deseni ortak döşemeden çatıya uzanır', async () => {
  const field = Buffer.alloc(16);
  [8, 10, 8, 10].forEach((h, i) => field.writeFloatLE(h, i * 4));
  await loadTerrain(new URL('http://localhost/'), {
    uri: `data:application/octet-stream;base64,${field.toString('base64')}`,
    width: 2, height: 2, cell: 10, x0: 0, z0: 20, min: 8, max: 10, format: 'float32-le', license: 'test',
  });
  const mesh = new Mesh();
  mesh.add([[[0, -10], [10, -10], [10, -20], [0, -20], [0, -10]]], 16, new WallAO(250));
  const geometry = new BufferGeometry().setIndex(mesh.indices)
    .setAttribute('position', new Float32BufferAttribute(mesh.positions, 3));
  const night = uniform(0), scene = new Scene(), camera = new Camera();
  prepareMass(new Mass(geometry, new MeshStandardMaterial()), night);
  const plan = planApartments([geometry], p => p.y < 10);
  fitBuildings([{ geometry, parts: [[1, mesh.positions.length / 3, mesh.indices.length]] }], 10);
  const { update } = addApartments(scene, camera, 1, night, plan);
  const floors = geometry.getAttribute('floors');
  const first = floors.getX(0);
  expect(first + 4 / floors.getY(0)).toBeCloseTo(25);
  for (const y of [12, 100]) {
    camera.position.set(5, y, 15);
    update();
    let shops = 0, roofs = 0;
    for (const pool of scene.children) {
      if (!(pool instanceof InstancedMesh)) continue;
      for (let i = 0; i < pool.count; i++) {
        const m = new Matrix4();
        pool.getMatrixAt(i, m);
        const v = new Vector3().setFromMatrixPosition(m);
        if (pool.name.startsWith('shop')) {
          shops++;
          expect(Math.abs(v.y - heightAt(v.x, v.z))).toBeLessThanOrEqual(0.1);
          expect(v.y + 3.2 * m.elements[5]).toBeCloseTo(first);
        } else if (pool.name === 'equipment') {
          roofs++;
          expect(v.y).toBeCloseTo(25);
        } else if (pool.name === 'corner') {
          expect(v.y).toBeCloseTo(8);
          expect(v.y + m.elements[5]).toBeCloseTo(25);
        }
      }
    }
    expect(shops).toBe(3);
    expect(roofs).toBe(1);
  }
});

test('hareketli kamera: L2 → L1 → L0 → L1 → L2', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/?webgl=1&debug=1&seed=1');
  await page.waitForFunction(() => window.__kl?.ready);

  async function zoom(deltaY: number) {
    if (deltaY) await page.locator('canvas').dispatchEvent('wheel', { deltaY });
    return page.evaluate(async () => {
      const frame = window.__kl!.metrics().frames;
      while (window.__kl!.metrics().frames === frame) await new Promise(requestAnimationFrame);
      return window.__facade!();
    });
  }

  const far = await zoom(0);
  expect(far).toMatchObject({ l0: 0, l1: 0, roofs: 0 });
  expect(far.l2).toBeGreaterThan(0);
  // İlk yaklaşmada kamera yerden yaklaşık 65 m yukarıda: eski 100 m eşiği L0 açardı.
  const mid = await zoom(-3400);
  expect(mid.l0).toBe(0);
  expect(mid.l1).toBeGreaterThan(0);
  expect(mid.roofs).toBeGreaterThan(0);
  expect(mid.roofs).toBe(mid.fixtures);
  expect(mid.active + mid.l2).toBe(far.l2);
  const near = await zoom(-1250);
  expect(near.l0).toBeGreaterThan(0);
  expect(near.l1).toBeGreaterThan(0);
  expect(near.roofs).toBe(near.fixtures);
  expect(near.active + near.l2).toBe(far.l2);
  expect(await zoom(1250)).toEqual(mid);
  expect(await zoom(3400)).toEqual(far);
  expect(errors).toEqual([]);
});

test('sabit Çarşı kamerası kontrol hareketi olmadan doğru kitlerle başlar', async ({ page }) => {
  await page.goto('/?webgl=1&debug=1&seed=1&t=12&cam=-115,2,129,-85,5,84,65');
  await page.waitForFunction(() => window.__kl?.ready);
  const counts = await page.evaluate(() => window.__facade!());
  expect(counts.l0).toBeGreaterThan(0);
  expect(counts.l1).toBeGreaterThan(0);
  expect(counts.l2).toBeGreaterThan(0);
  for (const type of [counts.market, counts.apartment]) {
    expect(type.close).toBeGreaterThan(0);
    expect(type.applied).toBe(type.eligible);
  }
  expect(counts.night).toBe(0);
  expect(counts.lit).toBeGreaterThan(0);
  expect(counts.lit).toBeLessThan(counts.windows);
  expect(counts.roofs).toBeLessThan(counts.active);
  console.log({ carsi: counts });
});

test('gece detay halkasının dışında yakında da en çok L1', async ({ page }) => {
  await page.goto('/?webgl=1&debug=1&seed=1&t=21&cam=155,2,-195,160,5,-140,65');
  await page.waitForFunction(() => window.__kl?.ready);
  const counts = await page.evaluate(() => window.__facade!());
  expect(counts.l0).toBe(0);
  expect(counts.l1).toBeGreaterThan(0);
  expect(counts.night).toBe(1);
  expect(counts.lit).toBeGreaterThan(0);
});

test('kesitler birleşir; dar çatı cepheyi elemez, kısmi ortak duvar vitrin almaz', () => {
  function block(x: number, z: number, w: number, d: number) {
    const mesh = new Mesh();
    mesh.add([[[x, -z], [x + w, -z], [x + w, -z - d], [x, -z - d], [x, -z]]], 16, new WallAO(250));
    return new BufferGeometry().setIndex(mesh.indices)
      .setAttribute('position', new Float32BufferAttribute(mesh.positions, 3));
  }
  const split = [block(240, 140, 10, 2.5), block(250, 140, 10, 2.5)];
  const { apartments } = planApartments(split, p => p.y < 140);
  expect(apartments).toHaveLength(1);
  expect(apartments[0].equipment).toBe(false);
  expect(apartments[0].fronts).toHaveLength(2);
  const main = block(240, 150, 10, 10);
  expect(planApartments([main], p => p.x > 250).apartments).toHaveLength(0);
  const neighbor = block(242, 147, 1.5, 3);
  expect(planApartments([main, neighbor], p => p.y < 150).apartments).toHaveLength(0);
});

test('bitişik kütlelerde renk ayrımı, çatı tipleri ve son üçgenler', async ({page}) => {
  await page.route('**/roof-test', route => route.fulfill({ contentType: 'text/html', body: '<main></main>' }));
  await page.goto('/roof-test');
  const result = await page.evaluate(async ([tiles, facade, roofs, environment]) => {
    const { loadTiles }: typeof import('../src/tiles') = await import(tiles);
    const { planFacades }: typeof import('../src/render/facade') = await import(facade);
    const { finishBlocks }: typeof import('../src/render/facade/roofs') = await import(roofs);
    const { group, fitTerrain } = await loadTiles();
    const scene = group as unknown as Scene;
    const { createEnvironment }: typeof import('../src/render/environment') = await import(environment);
    const { blocks } = planFacades(scene, createEnvironment(scene, 1).night);
    fitTerrain();
    const { stats, colors } = finishBlocks(scene, blocks, 1);
    const seen = new Map<string, Map<string,number>>();
    let adjacent = 0, same = 0, invalid = 0, triangles = 0;
    for (const [block,tint] of colors) {
      for (const piece of block.pieces) for (const p of piece.ring) {
        const key = p.toArray().join(',');
        if (!seen.has(key)) seen.set(key,new Map());
        const list = seen.get(key)!;
        if (list.has(block.id)) continue;
        for (const rgb of list.values()) {
          adjacent++;
          if (rgb === tint.getHex()) same++;
        }
        list.set(block.id,tint.getHex());
      }
    }
    for (const name of ['hip-roofs','terraces']) {
      const mesh = scene.getObjectByName(name) as Mass;
      const p = mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 3) {
        const a = mesh.position.clone().fromBufferAttribute(p,i);
        const b = mesh.position.clone().fromBufferAttribute(p,i+1);
        const c = mesh.position.clone().fromBufferAttribute(p,i+2);
        const normal = b.sub(a).cross(c.sub(a));
        if (!(normal.lengthSq() > 0) || !Number.isFinite(normal.lengthSq())) invalid++;
        triangles++;
      }
    }
    return { ...stats, adjacent, same, invalid, triangles };
  }, ['/src/tiles/index.ts','/src/render/facade/index.ts','/src/render/facade/roofs.ts','/src/render/environment/index.ts']);
  console.log(result);
  expect(result.palette.filter(n => n > 0).length).toBeGreaterThanOrEqual(10);
  expect(result.adjacent).toBeGreaterThan(500);
  expect(result.same).toBe(0);
  expect(result.invalid).toBe(0);
  expect(result.lowPitched / result.low).toBeGreaterThan(0.7);
  expect(result.terrace).toBeGreaterThan(result.attic);
  expect(result.attic).toBeGreaterThan(0);
});
