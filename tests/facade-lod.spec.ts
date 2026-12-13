import { expect, test } from '@playwright/test';
import { BufferGeometry, Float32BufferAttribute } from 'three/webgpu';
import { WallAO } from '../compiler/ao';
import { Mesh } from '../compiler/mesh';
import { planApartments } from '../compiler/facade/plan';
import type {} from '../src/debug/kl';
import type {} from '../src/render/facade';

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
  // İlk yaklaşmada kamera yerden yaklaşık 63 m yukarıda: eski 100 m eşiği L0 açardı.
  const mid = await zoom(-4850);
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
  expect(await zoom(4850)).toEqual(far);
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
