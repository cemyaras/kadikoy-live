import { expect, test } from '@playwright/test';
import { berths, fleetAt, sailing, timetable, transverse } from '../src/sim/ferry';
import { ferryBerth } from '../src/render/landmarks/piers';
import { ferryPosition, period } from '../src/render/sea/ferry';
import type {} from '../src/debug/kl';

const night = 21 * 3600;

test('Rıhtım gece çekiminde yaklaşır, yavaşlar, bağlantıda bekler ve ayrılır', () => {
  const distance = (offset: number) => ferryPosition(night + offset).distanceTo(ferryBerth.position);
  expect(ferryBerth.position.y).toBe(0);
  for (const offset of [0, 22, 46, 64, 94]) expect(ferryPosition(night + offset).y).toBe(0);
  expect(distance(0)).toBeGreaterThan(10);
  expect(distance(0) - distance(10)).toBeGreaterThan(distance(10) - distance(20));
  expect(distance(10)).toBeGreaterThan(distance(20));
  expect(distance(20)).toBeGreaterThan(0);
  for (const offset of [22, 34, 46]) expect(ferryPosition(night + offset)).toEqual(ferryBerth.position);
  // 21.00 tarifesinde sonraki yanaşma 21.10.22, kalkış 180 sn önce.
  const departure = 10 * 60 + 22 - 180;
  expect(distance(departure)).toBe(0);
  expect(distance(departure + 8)).toBeGreaterThan(0);
  expect(distance(departure + 18)).toBeGreaterThan(distance(departure + 8));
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

test('temsili seferler gün boyunca iki ayrı koridorda kalır', () => {
  let gap = Infinity, clearance = Infinity;
  const calls = Array(24).fill(0);
  const routes = new Set<string>();
  for (let t = 0; t < period; t++) {
    const [a,b] = fleetAt(t);
    gap = Math.min(gap, a.position.distanceTo(b.position));
    for (const [side, boat] of [a,b].entries()) {
      // Modern platformun yerel X sınırları −16,75 ve +14,25. Gövde yarı eni 7,25 m.
      const offset = boat.position.clone().sub(berths[side]).dot(transverse);
      const edge = side ? 8 - offset : 8 + offset;
      clearance = Math.min(clearance, edge - 7.25 - 0.22);
      if (boat.phase === 'moored' && sailing(t - 1, side).phase !== 'moored') {
        calls[Math.floor(t/3600)]++;
        routes.add(boat.route);
      }
    }
  }
  expect(gap).toBeGreaterThanOrEqual(46.99);
  expect(clearance).toBeGreaterThan(0.52);
  expect(routes.size).toBe(3);
  for (const {from,until,minutes} of timetable) {
    for (let h=from; h<until; h++) expect(calls[h]).toBe(120/minutes);
  }
  expect(calls[2]).toBeLessThan(calls[8]);
  for (const t of [0, 22, 8*3600+32, 75600, 86399]) expect(fleetAt(t)).toEqual(fleetAt(t+period));
});
