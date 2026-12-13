import { expect, test } from '@playwright/test';
import { ferryBerth } from '../src/render/landmarks/piers';
import { ferryPosition, period } from '../src/render/sea/ferry';
import type {} from '../src/debug/kl';

const night = 21 * 3600;

test('Rıhtım gece çekiminde yaklaşır, yavaşlar, bağlantıda bekler ve ayrılır', () => {
  const distance = (offset: number) => ferryPosition(night + offset).distanceTo(ferryBerth.position);
  expect(distance(0)).toBeGreaterThan(10);
  expect(distance(0) - distance(10)).toBeGreaterThan(distance(10) - distance(20));
  expect(distance(10)).toBeGreaterThan(distance(20));
  expect(distance(20)).toBeGreaterThan(0);
  for (const offset of [22, 34, 46]) expect(ferryPosition(night + offset)).toEqual(ferryBerth.position);
  expect(distance(54)).toBeGreaterThan(0);
  expect(distance(64)).toBeGreaterThan(distance(54));
});

test('döngü sınırında konum ve hız süreklidir, faz geçmişe bağlı değildir', () => {
  const first = ferryPosition(night);
  const step = 0.001;
  const before = ferryPosition(night + period - step);
  const after = ferryPosition(night + step);
  expect(before.distanceTo(after)).toBeLessThan(0.01);
  const incoming = first.clone().sub(before).divideScalar(step);
  const outgoing = after.sub(first).divideScalar(step);
  expect(incoming.distanceTo(outgoing)).toBeLessThan(0.001);
  expect(ferryPosition(night + period)).toEqual(first);
  expect(ferryPosition(night)).toEqual(first);
});

test('sabit gece çekiminde dalga ve vapur kareler arasında değişmez', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto('/?webgl=1&cam=-350,55,-270,-235,0,-75,42&t=21&seed=1');
  await page.waitForFunction(() => window.__kl?.ready);
  const first = await page.screenshot();
  const frame = await page.evaluate(() => window.__kl!.metrics().frames);
  await page.waitForFunction(n => window.__kl!.metrics().frames > n + 2, frame);
  expect(first.equals(await page.screenshot())).toBe(true);
  expect(errors).toEqual([]);
});
