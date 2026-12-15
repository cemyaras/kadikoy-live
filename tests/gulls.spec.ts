import { expect, test } from '@playwright/test';
import { flight, flock, visibleCount } from '../src/render/birds/flight';
import { fleetAt } from '../src/sim/ferry';
import { ferryBerth } from '../src/render/landmarks/piers';

test('martılar tohuma ve zamana bağlı, gece azalıyor ve yağmurda alçalıyor', () => {
  const t = 17 * 3600;
  const sample = (seed: number, rain: number) => flock(seed).map(b => flight(b,t,fleetAt(t),rain));
  const dry = sample(7,0);
  expect(sample(7,0)).toEqual(dry);
  expect(sample(8,0)).not.toEqual(dry);
  expect(visibleCount(0)).toBe(36);
  expect(visibleCount(1)).toBeLessThan(visibleCount(0));
  const wet = sample(7,1);
  const height = (birds: typeof dry) => birds.reduce((sum,b) => sum + b.position.y,0);
  expect(height(wet)).toBeLessThan(height(dry));
  expect(wet.some(b => b.perch === 1)).toBe(true);
});

test('martılar geliş ve kalkışta vapurun arkasına geçiyor, beklemede ayrılıyor', () => {
  const bird = flock(1)[0];
  for (const [time,sign] of [[21*3600-6,1],[21*3600+470,-1]]) {
    const fleet = fleetAt(time);
    const {position,follow} = flight(bird,time,fleet,0);
    expect(follow).toBe(1);
    expect(position.sub(fleet[0].position).dot(ferryBerth.direction)*sign).toBeGreaterThan(29);
  }
  expect(flight(bird,60,fleetAt(60),0).follow).toBe(0);
});
