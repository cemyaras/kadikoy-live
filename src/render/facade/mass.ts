import * as T from 'three/webgpu';
import { attribute, color, hash, mix, normalWorldGeometry, positionWorld, smoothstep, step } from 'three/tsl';
import type { createEnvironment } from '../environment';

export type Night = ReturnType<typeof createEnvironment>['night'];

export function prepareMass(mesh: T.Mesh, night: Night) {
  const source = mesh.material;
  if (!(source instanceof T.MeshStandardMaterial)) throw new Error('S2: bina malzemesi geçersiz');
  const geometry = mesh.geometry;
  geometry.setAttribute('facade', new T.BufferAttribute(new Float32Array(4 * geometry.attributes.position.count), 4));
  geometry.setAttribute('roofTint', new T.BufferAttribute(new Float32Array(3 * geometry.attributes.position.count), 3));
  geometry.setAttribute('styleSeed', new T.BufferAttribute(new Float32Array(geometry.attributes.position.count), 1));
  geometry.setAttribute('floors', new T.BufferAttribute(new Float32Array(2 * geometry.attributes.position.count), 2));

  // RGB: kitin sıvası. W: kitsiz (0), modüllü (1) veya uzak (2).
  const facade = attribute('facade', 'vec4');
  const n = normalWorldGeometry;
  const x = positionWorld.x.mul(n.z).sub(positionWorld.z.mul(n.x));
  const bay = x.div(3.6).fract().sub(0.5).abs();
  const floors = attribute('floors', 'vec2');
  const level = positionWorld.y.sub(floors.x).mul(floors.y).add(1);
  const floor = level.fract().sub(0.5).abs();
  const glass = smoothstep(0.24, 0.27, bay).oneMinus().mul(smoothstep(0.26, 0.3, floor).oneMinus());
  const seed = attribute('styleSeed', 'float');
  const panes = glass.mul(step(1, level));
  const trim = smoothstep(0.37, 0.46, floor).mul(0.12).add(0.88);
  const ground = mix(color(0x455354), facade.rgb, smoothstep(0.72, 1, level));
  const coating = ground.mul(trim).mul(attribute('color', 'vec4').r);
  const glassTone = mix(color(0x293a41), color(0x63818a), level.fract());
  const reveal = smoothstep(0.27, 0.31, bay).oneMinus().mul(smoothstep(0.31, 0.35, floor).oneMinus());
  const trimTint = mix(coating, color(0xe8decb), reveal.mul(step(1, level)).mul(0.86));
  const mullion = smoothstep(0.008, 0.027, bay);
  const tint = mix(trimTint, glassTone, panes.mul(mullion));
  const wall = step(0.5, facade.w).mul(step(0.5, n.y.abs()).oneMinus());
  const material = new T.MeshStandardNodeMaterial({
    name: source.name, color: source.color, roughness: source.roughness, metalness: source.metalness,
    flatShading: true, vertexColors: geometry.hasAttribute('color'),
  });
  material.colorNode = mix(attribute('roofTint', 'vec3'), tint, wall);
  const cell = x.div(3.6).floor().add(200).mul(16).add(level.floor());
  const lit = step(0.6, hash(cell.add(seed.abs().round()).toUint()));
  material.emissiveNode = color(0xffb25e).mul(night).mul(panes).mul(wall).mul(lit).mul(0.62);
  mesh.material = material;
}
