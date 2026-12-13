import * as T from 'three/webgpu';
import { hash, instanceIndex, positionGeometry, screenSize, smoothstep, uniform, varying, vec2, vec4 } from 'three/tsl';

export function addPrecipitation(scene: T.Scene, seed: number) {
  const phase = uniform(0);
  const plane = new T.PlaneGeometry(2, 2);
  function layer(snow: boolean) {
    const strength = uniform(0);
    const id = instanceIndex.mul(4).add(seed >>> 0);
    const depth = hash(id);
    // Dakikada tam tur sayısı: faz sarılırken taneler yer değiştirmez.
    const cycles = depth.mul(snow ? 8 : 45).floor().add(snow ? 4 : 38);
    const fall = phase.mul(cycles).add(hash(id.add(1))).fract();
    const aspect = screenSize.y.div(screenSize.x);
    const wind = strength.mul(0.23).add(0.07);
    const drift = snow ? fall.mul(6.283185).sin().mul(0.025) : fall.mul(wind);
    const x = hash(id.add(2)).add(drift.mul(aspect)).fract();
    const center = vec2(x, fall.oneMinus()).mul(2.06).sub(1.03);
    const p = positionGeometry.xy;
    const size = depth.add(0.5).mul(snow ? 0.005 : 0.015);
    const shape = snow ? p : vec2(p.x.mul(0.075).sub(p.y.mul(wind)), p.y);
    const offset = shape.mul(size).mul(vec2(aspect, 1));
    const material = new T.MeshBasicNodeMaterial({
      transparent: true, depthTest: false, depthWrite: false, fog: false, color: snow ? 0xffffff : 0xd0e6f5,
    });
    material.vertexNode = vec4(center.add(offset), 0, 1);
    const fade = smoothstep(0, 0.15, strength.sub(hash(id.add(3)).mul(0.85)));
    material.opacityNode = varying(fade.mul(depth.add(0.4))).mul(snow ? 0.75 : 0.4)
      .mul(smoothstep(0.3, 1, varying(p).length()).oneMinus());
    const mesh = new T.InstancedMesh(plane, material, snow ? 950 : 2400);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1000;
    scene.add(mesh);
    return (value: number) => {
      strength.value = value;
      mesh.visible = value > 0;
    };
  }
  const drops = layer(false), flakes = layer(true);
  return (seconds: number, rain: number, snow: number) => {
    phase.value = (seconds % 60) / 60;
    drops(rain);
    flakes(snow);
  };
}
