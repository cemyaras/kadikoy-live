import { MathUtils, Vector3 } from 'three/webgpu';
import { ferryBerth } from '../../render/landmarks/piers';

// Temsili seferler, gerçek kalkış saatleri değildir. Gün başına iki paralel hat.
export const period = 86400;
export const routes = ['Karaköy', 'Eminönü', 'Beşiktaş'] as const;
export const timetable = [
  { from: 0, until: 6, minutes: 20 },
  { from: 6, until: 10, minutes: 4 },
  { from: 10, until: 16, minutes: 6 },
  { from: 16, until: 20, minutes: 4 },
  { from: 20, until: 24, minutes: 10 },
];
const { direction, position } = ferryBerth;
export const transverse = new Vector3(direction.z, 0, -direction.x);
export const berths = [position, position.clone().addScaledVector(transverse, -47)];
const stops = berths.map((_, side) => {
  const calls: number[] = [];
  for (const {from, until, minutes} of timetable) {
    for (let t = from * 3600; t < until * 3600; t += minutes * 60) {
      calls.push(t + side * minutes * 30 + 22);
    }
  }
  return calls;
});

// Her çağrıda son 90 saniye yaklaşma, önceki 90 saniye açılma.
// İki hareket arasında iskelede beklenir. Devir görüş alanının dışındadır.
export function sailing(seconds: number, side: number, target = new Vector3()) {
  const t = MathUtils.euclideanModulo(seconds, period);
  const calls = stops[side];
  let lo = 0, hi = calls.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (calls[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  const until = (calls[lo] ?? calls[0] + period) - t;
  const outbound = until > 90;
  const index = MathUtils.euclideanModulo(outbound ? lo - 1 : lo, calls.length);
  const u = Math.max(0, outbound ? 180 - until : until);
  const distance = 178 * MathUtils.smoothstep(u, 0, 90);
  const slip = MathUtils.smoothstep(distance, 0, 74) * (side ? -9 : 9);
  target.copy(berths[side]).addScaledVector(direction, distance).addScaledVector(transverse, slip);
  const phase = u === 0 ? 'moored' : outbound ? 'departing' : 'arriving';
  return { position: target, route: routes[(2 * index + side) % 3], phase, distance };
}

export function fleetAt(seconds: number) {
  return berths.map((_, side) => sailing(seconds, side));
}
export type Fleet = ReturnType<typeof fleetAt>;
