import { expect, test } from '@playwright/test';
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
  expect(mid.roofs + mid.l2).toBe(far.l2);
  const near = await zoom(-1250);
  expect(near.l0).toBeGreaterThan(0);
  expect(near.l1).toBeGreaterThan(0);
  expect(near.roofs + near.l2).toBe(far.l2);
  expect(await zoom(1250)).toEqual(mid);
  expect(await zoom(4850)).toEqual(far);
  expect(errors).toEqual([]);
  console.log({ far, mid, near });
});

test('sabit Çarşı kamerası kontrol hareketi olmadan doğru kitlerle başlar', async ({ page }) => {
  await page.goto('/?webgl=1&debug=1&seed=1&cam=-115,2,129,-85,5,84,65');
  await page.waitForFunction(() => window.__kl?.ready);
  const counts = await page.evaluate(() => window.__facade!());
  expect(counts.l0).toBeGreaterThan(0);
  expect(counts.l1).toBeGreaterThan(0);
  expect(counts.l2).toBeGreaterThan(0);
  console.log({ carsi: counts });
});
