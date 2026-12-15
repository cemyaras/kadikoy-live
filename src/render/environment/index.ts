import * as T from 'three/webgpu';
import { color, cameraPosition, fog, mix, mx_noise_float, positionWorld, positionWorldDirection, smoothstep, uniform, vec4 } from 'three/tsl';
import type { EnvironmentState } from '../../sim/environment';
import { peninsula } from './peninsula';
import { addPrecipitation } from './precipitation';

// EPSG:32635, altın sahne merkezindeki meridyen yakınsaması.
const convergence = T.MathUtils.degToRad(1.33);
const up = new T.Vector3(0, 1, 0);

export function createEnvironment(scene: T.Scene, seed: number) {
  const precipitation = addPrecipitation(scene, seed);
  const ambient = new T.HemisphereLight();
  const sun = new T.DirectionalLight();
  scene.add(ambient, sun);
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.mapSize.set(2048, 2048);
  Object.assign(shadow.camera, { left: -480, right: 480, top: 480, bottom: -480, near: 1, far: 1100 });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.32;
  shadow.bias = -0.00012;
  shadow.autoUpdate = false;

  const sky = uniform(new T.Color());
  const horizon = uniform(new T.Color());
  const sea = uniform(new T.Color());
  const night = uniform(0);
  const visibility = uniform(0);
  function gradient(y: typeof positionWorldDirection.y, x: typeof positionWorldDirection.x) {
    const west = smoothstep(0.15, 0.68, x.negate());
    const water = mix(sea, horizon, smoothstep(-0.19, 0, y).mul(0.23));
    const air = mix(horizon, sky, smoothstep(0, 0.48, y).sqrt());
    const skyline = mix(water, air, smoothstep(-0.003, 0.0005, y));
    const inland = mix(sea, air, smoothstep(-0.32, -0.025, y));
    return mix(inland, skyline, west);
  }
  const cover = uniform(0);
  const dir = positionWorldDirection;
  const uv = dir.xz.div(dir.y.max(0).add(0.12));
  const noise = mx_noise_float(uv).add(mx_noise_float(uv.mul(3)).mul(0.4));
  const clouds = smoothstep(0.35, 0.75, noise.mul(0.65).add(cover))
    .mul(smoothstep(0, 0.18, dir.y)).mul(cover.mul(3).min(1));
  const coast = peninsula(seed);
  const solar = uniform(new T.Vector3());
  const disc = dir.sub(solar).length();
  const halo = smoothstep(0.002,0.2,disc).oneMinus().pow(3).mul(0.48);
  const light = smoothstep(0.017,0.019,disc).oneMinus().add(halo).mul(cover.oneMinus());
  const backdrop = mix(gradient(dir.y, dir.x), horizon.mul(noise.mul(0.26).add(0.94)), clouds);
  const glitter = mx_noise_float(dir.xz.mul(115).add(dir.y.mul(1700)));
  const shimmer = smoothstep(0, 0.055, dir.z.sub(solar.z).add(glitter.mul(0.03)).abs()).oneMinus();
  const waterMask = smoothstep(-0.002,0,dir.y).oneMinus().mul(smoothstep(-0.19,-0.06,dir.y)).mul(smoothstep(0.15,0.68,dir.x.negate()));
  const path = shimmer.mul(glitter.mul(0.6).add(0.48)).mul(smoothstep(0,0.22,solar.y.abs()).oneMinus())
    .mul(cover.oneMinus()).mul(smoothstep(0.8,0.92,dir.x.negate()));
  const sunset = backdrop.add(color(0xffcc74).mul(light).mul(1.65))
    .add(sea.mul(glitter.mul(0.12)).add(color(0xffc073).mul(path)).mul(waterMask));
  scene.backgroundNode = mix(sunset,coast.tint,coast.opacity);

  // Kutu coğrafi eksenlerde yaklaşık 715 × 610 m. Son metrede sis arka planla aynı ışını örnekler.
  const c = Math.cos(convergence), s = Math.sin(convergence);
  const east = positionWorld.x.mul(c).sub(positionWorld.z.mul(s)).abs();
  const south = positionWorld.z.mul(c).add(positionWorld.x.mul(s)).abs();
  const ray = positionWorld.sub(cameraPosition);
  const width = cameraPosition.y.mul(0.12).clamp(48, 125);
  const inside = smoothstep(2, width, east.negate().add(357)).mul(smoothstep(2, width, south.negate().add(305)));
  const distance = ray.length().sub(cameraPosition.y.max(0).mul(0.85));
  const haze = smoothstep(visibility.div(6), visibility, distance);
  const mist = fog(horizon, haze);
  scene.fogNode = mix(vec4(gradient(ray.normalize().y, ray.normalize().x), mist.a), mist, inside);

  const shadowPosition = new T.Vector3();
  let lastHour = -1, lastRain = 0, lastSnow = 0;
  function update({ hour, conditions, seconds }: EnvironmentState) {
    const { cloud, visibility: meters, rain, snow } = conditions;
    precipitation(seconds, rain, snow);
    if (hour === lastHour && cloud === cover.value && meters === visibility.value &&
        rain === lastRain && snow === lastSnow) return;
    lastHour = hour;
    lastRain = rain;
    lastSnow = snow;
    cover.value = cloud;
    const angle = (hour - 6) * Math.PI / 12;
    const altitude = Math.sin(angle);
    const dark = 1 - T.MathUtils.smoothstep(altitude, -0.26, 0.12);
    const dusk = (1 - T.MathUtils.smoothstep(altitude, 0.05, 0.65)) * (1 - cloud) * (1 - dark);
    night.value = dark;
    visibility.value = meters;

    coast.visibility.value = 0.85 * T.MathUtils.smoothstep(meters, 180, 1320);
    coast.dark.value = dark;
    solar.value.set(Math.cos(angle), altitude, 0.4).applyAxisAngle(up, convergence).normalize();
    sun.position.set(Math.cos(angle), Math.max(altitude, 0.05), 0.4)
      .applyAxisAngle(up, convergence).setLength(550);
    sun.color.setHex(0xfff0d6).lerp(new T.Color(0xffb16b), dusk).lerp(new T.Color(0xabcaff), dark);
    sun.intensity = T.MathUtils.lerp(3.05, 0.28, dark) * (1 - 0.6 * cloud) * (1 - 0.7 * (rain + snow));
    if (shadowPosition.distanceToSquared(sun.position) > 0.01) {
      shadowPosition.copy(sun.position);
      shadow.needsUpdate = true;
    }

    sky.value.setHex(0x609cda).lerp(new T.Color(0x868ba9), dusk)
      .lerp(new T.Color(0x8293a0), cloud).lerp(new T.Color(0x0c1732), dark);
    horizon.value.setHex(0xdce9ee).lerp(new T.Color(0xffbe83), dusk)
      .lerp(new T.Color(0xb8c4cc), cloud).lerp(new T.Color(0x475977), dark);
    sea.value.setHex(0x3d7a80).lerp(new T.Color(0x4b7881), dusk)
      .lerp(new T.Color(0x5e7470), cloud).lerp(new T.Color(0x1b3b49), dark)
      .lerp(horizon.value, (1 - T.MathUtils.smoothstep(meters, 120, 620)) * 0.35);
    for (const tone of [sky.value, horizon.value, sea.value]) {
      tone.multiplyScalar(1 - 0.6 * rain).lerp(new T.Color(0xd8e6f3), snow * (0.38 - 0.32 * dark));
    }
    ambient.color.copy(sky.value).lerp(horizon.value, 0.62);
    ambient.groundColor.setHex(0xc6a48a).lerp(new T.Color(0x45425b), dark);
    ambient.intensity = (2.06 - 0.24 * dusk + 0.55 * cloud) * (1 - 0.46 * rain + 0.12 * snow);
  }

  return { update, night, seaColor: sea.value };
}
