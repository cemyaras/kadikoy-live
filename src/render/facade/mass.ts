import * as T from 'three/webgpu';
import { attribute, color, hash, materialColor, mix, normalWorldGeometry, positionWorld, smoothstep, step } from 'three/tsl';
import type { createEnvironment } from '../environment';

export type Night = ReturnType<typeof createEnvironment>['night'];

export function prepareMass(mesh: T.Mesh, night: Night) {
  const source = mesh.material;
  if (!(source instanceof T.MeshStandardMaterial)) throw new Error('S2: bina malzemesi geçersiz');
  const geometry = mesh.geometry;
  geometry.setAttribute('facade', new T.BufferAttribute(new Float32Array(4 * geometry.attributes.position.count), 4));
  geometry.setAttribute('styleSeed', new T.BufferAttribute(new Float32Array(geometry.attributes.position.count), 1));

  // RGB: kitin sıvası. W: kitsiz (0), modüllü (1) veya uzak (2).
  const facade = attribute('facade', 'vec4');
  const n = normalWorldGeometry;
  const x = positionWorld.x.mul(n.z).sub(positionWorld.z.mul(n.x));
  const bay = x.div(3.6).fract().sub(0.5).abs();
  const floor = positionWorld.y.div(3.2).fract().sub(0.5).abs();
  const glass = smoothstep(0.25, 0.37, bay).oneMinus().mul(smoothstep(0.2, 0.33, floor).oneMinus());
  const seed = attribute('styleSeed', 'float');
  const panes = glass.mul(step(1.5, facade.w)).mul(step(3.2, positionWorld.y));
  const tint = mix(facade.rgb, color(0x3d7a80), panes);
  const wall = step(0.5, facade.w).mul(step(0.5, n.y.abs()).oneMinus());
  const material = new T.MeshStandardNodeMaterial({
    name: source.name, color: source.color, roughness: source.roughness, metalness: source.metalness,
    flatShading: true, vertexColors: geometry.hasAttribute('color'),
  });
  // Kiremit sıraları S2 çatı üçgenlerinde kalır; içbükey planlarda taşma olmaz.
  const ripple = positionWorld.x.mul(28).cos().mul(0.12).add(0.88);
  const rows = positionWorld.z.mul(3).fract().mul(0.25).add(0.75);
  const tiles = color(0xb4553c).mul(mix(0.77, ripple.mul(rows), step(1.5, facade.w).oneMinus()));
  material.colorNode = mix(mix(materialColor.rgb, tint, wall), tiles, step(0.5, seed).mul(step(0.5, n.y)));
  const cell = x.div(3.6).floor().add(200).mul(16).add(positionWorld.y.div(3.2).floor());
  const lit = step(0.6, hash(cell.add(seed.abs().round()).toUint()));
  material.emissiveNode = color(0xffb25e).mul(night).mul(panes).mul(wall).mul(lit);
  mesh.material = material;
}
