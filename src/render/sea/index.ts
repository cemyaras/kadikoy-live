import * as T from 'three/webgpu';
import { attribute, mix, mx_noise_float, cameraPosition, color, positionWorld, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import type { createEnvironment } from '../environment';
import { ferryBerth } from '../landmarks/piers';
import { fleetAt } from '../../sim/ferry';
import { createFerry } from './ferry';

type Environment = ReturnType<typeof createEnvironment>;

export function addSea(scene: T.Scene, environment: Environment) {
  const sun = scene.children.find(child => child instanceof T.DirectionalLight);
  if (!sun) throw new Error('Deniz için ortam ışığı bulunamadı');
  const ferry = createFerry(environment.night);
  const ships = [ferry, ferry.clone()];
  scene.add(...ships);

  // Karo köşelerini oynatmadan dünya uzayında kesişen dalga eğimleri.
  const phase = uniform(0);
  const p = positionWorld.xz;
  const current = mx_noise_float(p.mul(0.047).add(phase.sin()));
  const drift = p.dot(vec2(0.14, -0.24)).sub(phase.mul(11)).sin();
  const swell = p.dot(vec2(0.73, 0.38)).add(phase.mul(24)).add(drift.mul(1.5)).add(current.mul(7)).sin();
  const cross = p.dot(vec2(0.52, -0.87)).add(phase.mul(19)).add(swell).sin();
  const chop = p.dot(vec2(-1.2, 2.3)).sub(phase.mul(39)).add(swell.mul(1.6)).add(cross.mul(2)).sin();
  const ripple = p.dot(vec2(2.8, 5.4)).add(phase.mul(57)).add(chop.mul(2)).add(cross.mul(3)).sin();
  const view = cameraPosition.sub(positionWorld);
  const detail = smoothstep(100, 480, view.length()).oneMinus();
  const noise = mx_noise_float(p.mul(vec2(0.29,0.63)).add(phase.sin()));
  const slope = chop.mul(0.048).mul(detail).add(ripple.mul(detail).mul(0.055)).add(noise.mul(0.15));
  const normal = vec3(swell.mul(0.11).sub(slope.mul(0.45)), 1, slope.add(swell.mul(0.04))).normalize();
  const halfway = view.normalize().add(uniform(sun.position).normalize()).normalize();
  const glint = normal.dot(halfway).max(0).pow(180).mul(sun.intensity);
  const shade = slope.add(swell.mul(0.045).add(cross.mul(0.05)).mul(detail)).add(current.mul(0.12)).add(1);
  const distance = attribute('_detail', 'float');
  const shallow = smoothstep(0, 22, distance).oneMinus();
  const foam = smoothstep(0.04, noise.mul(0.18).add(0.48), distance).oneMinus();
  const coast = mix(vec3(1, 1, 1), vec3(0.85, 1.29, 1.18), shallow).mul(uniform(environment.seaColor));
  const water = coast.mul(shade).add(uniform(sun.color).mul(glint)).add(coast.mul(foam).mul(1.7));

  // Gövdenin temas gölgesi ve aydınlık salonların kırık yansıması.
  const wake = ships.map(ship => uniform(0));
  let surface = water;
  ships.forEach((ship, index) => {
    const local = p.sub(uniform(ship.position).xz);
    const { x, z } = ferryBerth.direction;
    const across = local.dot(vec2(z, -x)).abs();
    const along = local.dot(vec2(x, z)).abs();
    const edge = across.add(along.sub(18).max(0).pow(2).mul(0.055));
    const shadow = smoothstep(6, 10, edge).mul(0.52).add(0.48);
    const light = smoothstep(7, 17, edge).oneMinus().mul(environment.night)
      .mul(smoothstep(0.045, 0.21, slope.add(cross.mul(0.07))));
    const trail = local.dot(vec2(x, z)).mul(wake[index].sign()).negate().sub(25);
    const foamLine = across.sub(trail.mul(0.17).add(4)).add(noise).abs();
    const wash = smoothstep(0, 2, foamLine).oneMinus().mul(smoothstep(0, 7, trail))
      .mul(smoothstep(8, 48, trail).oneMinus()).mul(wake[index].abs());
    surface = surface.mul(shadow).add(color(0xffb25e).mul(light).mul(0.36)).add(coast.mul(wash));
  });
  const material = new T.MeshBasicNodeMaterial({ name: 'sea' });
  // Sahnenin fogNode'u suyu da aynı ufka bağlar.
  material.colorNode = surface;
  scene.traverse(object => {
    if (object instanceof T.Mesh && object.material.name === 'sea') object.material = material;
  });

  return (seconds: number, clock = seconds) => {
    phase.value = T.MathUtils.euclideanModulo(seconds, 120) * (2 * Math.PI / 120);
    const fleet = fleetAt(clock);
    fleet.forEach(({ position, phase, distance }, i) => {
      ships[i].position.copy(position);
      wake[i].value = T.MathUtils.smoothstep(distance, 0, 45) * (phase === 'arriving' ? -1 : 1);
    });
    return fleet;
  };
}
