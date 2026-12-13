import * as T from 'three/webgpu';
import { cameraPosition, color, positionWorld, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import type { createEnvironment } from '../environment';
import { ferryBerth } from '../landmarks/piers';
import { createFerry, ferryPosition, period } from './ferry';

type Environment = ReturnType<typeof createEnvironment>;

export function addSea(scene: T.Scene, environment: Environment) {
  const sun = scene.children.find(child => child instanceof T.DirectionalLight);
  if (!sun) throw new Error('Deniz için ortam ışığı bulunamadı');
  const ferry = createFerry(environment.night);
  scene.add(ferry);

  // Karo köşelerini oynatmadan dünya uzayında kesişen dalga eğimleri.
  const phase = uniform(0);
  const p = positionWorld.xz;
  const drift = p.dot(vec2(0.14, -0.24)).sub(phase.mul(11)).sin();
  const swell = p.dot(vec2(0.73, 0.38)).add(phase.mul(24)).add(drift.mul(1.5)).sin();
  const cross = p.dot(vec2(0.52, -0.87)).add(phase.mul(19)).add(swell).sin();
  const chop = p.dot(vec2(-1.2, 2.3)).sub(phase.mul(39)).add(swell.mul(1.6)).add(cross.mul(2)).sin();
  const ripple = p.dot(vec2(2.8, 5.4)).add(phase.mul(57)).add(chop.mul(2)).add(cross.mul(3)).sin();
  const view = cameraPosition.sub(positionWorld);
  const detail = smoothstep(100, 480, view.length()).oneMinus();
  const slope = chop.mul(0.09).add(ripple.mul(detail).mul(0.07));
  const normal = vec3(swell.mul(0.11).sub(slope.mul(0.45)), 1, slope.add(swell.mul(0.04))).normalize();
  const halfway = view.normalize().add(uniform(sun.position).normalize()).normalize();
  const glint = normal.dot(halfway).max(0).pow(180).mul(sun.intensity);
  const shade = slope.add(swell.mul(0.06)).add(cross.mul(0.08)).add(1);
  const water = uniform(environment.seaColor).mul(shade).add(uniform(sun.color).mul(glint));

  // Gövdenin temas gölgesi ve aydınlık salonların kırık yansıması.
  const local = p.sub(uniform(ferry.position).xz);
  const { x, z } = ferryBerth.direction;
  const across = local.dot(vec2(z, -x)).abs();
  const along = local.dot(vec2(x, z)).abs();
  const edge = across.add(along.sub(18).max(0).pow(2).mul(0.055));
  const shadow = smoothstep(6, 10, edge).mul(0.52).add(0.48);
  const light = smoothstep(7, 17, edge).oneMinus().mul(environment.night)
    .mul(smoothstep(0.045, 0.21, slope.add(cross.mul(0.07))));
  const material = new T.MeshBasicNodeMaterial({ name: 'sea' });
  // Sahnenin fogNode'u suyu da aynı ufka bağlar.
  material.colorNode = water.mul(shadow).add(color(0xffb25e).mul(light).mul(0.36));
  scene.traverse(object => {
    if (object instanceof T.Mesh && object.material.name === 'sea') object.material = material;
  });

  return (seconds: number) => {
    phase.value = T.MathUtils.euclideanModulo(seconds, period) * (2 * Math.PI / period);
    ferryPosition(seconds, ferry.position);
  };
}
