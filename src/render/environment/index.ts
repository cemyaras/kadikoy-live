import * as T from 'three/webgpu';
import { cameraPosition, fog, mix, positionWorld, positionWorldDirection, smoothstep, uniform, vec4 } from 'three/tsl';

export interface Weather {
  cloud: number;
  visibility: number; // metre
  precipitation: number;
}

export function weatherParams(name: string): Weather {
  switch (name) {
    case 'fog': return { cloud: 1, visibility: 120, precipitation: 0 };
    case 'overcast': return { cloud: 1, visibility: 1050, precipitation: 0 };
    case 'rain': return { cloud: 1, visibility: 620, precipitation: 0.8 };
    default: return { cloud: 0, visibility: 1650, precipitation: 0 };
  }
}

// EPSG:32635, altın sahne merkezindeki meridyen yakınsaması.
const convergence = T.MathUtils.degToRad(1.33);
const up = new T.Vector3(0, 1, 0);

export function createEnvironment(scene: T.Scene) {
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
  function gradient(y: typeof positionWorldDirection.y) {
    const water = mix(sea, horizon, smoothstep(-0.32, 0, y));
    return mix(water, sky, smoothstep(0, 0.48, y).sqrt());
  }
  scene.backgroundNode = gradient(positionWorldDirection.y);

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
  scene.fogNode = mix(vec4(gradient(ray.normalize().y), mist.a), mist, inside);

  function update(hour: number, { cloud, visibility: meters, precipitation }: Weather) {
    const angle = (hour - 6) * Math.PI / 12;
    const altitude = Math.sin(angle);
    const dark = 1 - T.MathUtils.smoothstep(altitude, -0.26, 0.12);
    const dusk = (1 - T.MathUtils.smoothstep(altitude, 0.05, 0.65)) * (1 - cloud) * (1 - dark);
    night.value = dark;
    visibility.value = meters;

    sun.position.set(Math.cos(angle), Math.max(altitude, 0.05), 0.4)
      .applyAxisAngle(up, convergence).setLength(550);
    sun.color.setHex(0xfff0d6).lerp(new T.Color(0xff9948), dusk).lerp(new T.Color(0xabcaff), dark);
    sun.intensity = T.MathUtils.lerp(3.2, 0.2, dark) * (1 - 0.6 * cloud) * (1 - 0.7 * precipitation);
    shadow.needsUpdate = true;

    sky.value.setHex(0x609cda).lerp(new T.Color(0x868ba9), dusk)
      .lerp(new T.Color(0x8293a0), cloud).lerp(new T.Color(0x0c1732), dark);
    horizon.value.setHex(0xdce9ee).lerp(new T.Color(0xffbe83), dusk)
      .lerp(new T.Color(0xb8c4cc), cloud).lerp(new T.Color(0x334665), dark);
    sea.value.setHex(0x3d7a80).lerp(new T.Color(0x776b71), dusk)
      .lerp(new T.Color(0x5e7470), cloud).lerp(new T.Color(0x142939), dark);
    ambient.color.copy(sky.value).lerp(horizon.value, 0.62);
    ambient.groundColor.setHex(0xb08c72).lerp(new T.Color(0x263452), dark);
    ambient.intensity = (1.95 - 0.65 * dusk + 0.55 * cloud) * (1 - 0.4 * precipitation);
  }

  return { update, night, seaColor: sea.value };
}
