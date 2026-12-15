import { MathUtils, Vector3 } from 'three/webgpu';
import { landmarks } from '../../../compiler/landmarks';
import { ferryBerth } from '../landmarks/piers';
import { transverse, type Fleet } from '../../sim/ferry';

export const maximum = 36;
const { direction } = ferryBerth;
const pier = landmarks.modernPier;
const twoPi = Math.PI * 2;

export function flock(seed: number) {
  return Array.from({length: maximum}, (_, i) => {
    let h = 2166136261;
    for (const ch of `gull:${seed}:${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296;
    const offset = next() * twoPi, cycles = 10 + Math.floor(next() * 12);
    const radius = 11 + 22 * next(), altitude = 10 + next() * 17;
    const lateral = 15 * (next() - 0.5), tail = 32 + next() * 15;
    const bank = i % 2 ? -1 : 1;
    // İskele yan korkuluklarının üst yatayı. Yanaşma açıklığını boş bırak.
    const rail = new Vector3(pier.x, 2, pier.z).addScaledVector(transverse, bank > 0 ? 13.9 : -16.4)
      .addScaledVector(direction, -39 + (i * 13 % 42));
    if (i === 5 || i === 17 || i === 29) {
      rail.set(pier.x, 0.84, pier.z).addScaledVector(transverse,14.25)
        .addScaledVector(direction, 2 - (i - 5) / 12 * 10);
    }
    const center = new Vector3(-277 + 95 * next(), 0, -112 - 108 * next());
    return { i, offset, cycles, radius, altitude, lateral, tail, bank, rail, center };
  });
}
export type Bird = ReturnType<typeof flock>[number];

export function visibleCount(night: number) {
  return Math.round(maximum - 28 * night);
}

export function flight(bird: Bird, time: number, fleet: Fleet, rain: number) {
  const { i, offset, cycles, radius, altitude, lateral, tail, bank, rail, center } = bird;
  const angle = offset + time * twoPi * cycles / 300;
  const wing = 1 - 0.7 * rain;
  const p = center.clone().lerp(rail, rain * 0.63);
  p.x += Math.cos(angle) * radius * wing;
  p.z += Math.sin(angle) * radius * wing * bank;
  p.y = 5 + (altitude - 5) * wing + Math.sin(angle * 2) * 1.4;
  let follow = 0;
  if (i % 3 !== 2) {
    const boat = fleet[i % 2];
    follow = MathUtils.smoothstep(boat.distance, 0, 20) * (1 - MathUtils.smoothstep(boat.distance, 62, 114)) * wing;
    const wake = boat.position.clone().addScaledVector(direction, boat.phase === 'arriving' ? tail : -tail)
      .addScaledVector(transverse, lateral + Math.sin(angle) * 5);
    wake.y = 6 + altitude * 0.35 + 2 * Math.cos(angle);
    p.lerp(wake, follow);
  }
  const perch = i % 3 === 2 ? MathUtils.smoothstep(Math.cos(time * twoPi / 60 + offset), 0.48 - rain * 0.32, 0.9) : 0;
  p.lerp(rail, perch);
  // Çatı, bacalar ve üst güverteye yaklaşırken kademeli olarak yüksel.
  const local = new Vector3(p.x - pier.x, 0, p.z - pier.z);
  const clear = (u: number, extent: number) => 1 - MathUtils.smoothstep(Math.abs(u), extent, extent + 4);
  const above = clear(local.dot(direction),42) * clear(local.dot(transverse),9.5);
  p.y = Math.max(p.y, 11 * above);
  for (const boat of fleet) {
    local.subVectors(p, boat.position);
    p.y = Math.max(p.y, 17 * clear(local.dot(direction),17) * clear(local.dot(transverse),5));
  }
  return { position: p, follow, perch };
}
