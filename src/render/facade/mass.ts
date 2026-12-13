import * as T from 'three/webgpu';
import { attribute, color, materialColor, mix, normalWorldGeometry, positionWorld, smoothstep, step } from 'three/tsl';

export function prepareMass(mesh: T.Mesh) {
  const source = mesh.material;
  if (!(source instanceof T.MeshStandardMaterial)) throw new Error('S2: bina malzemesi geçersiz');
  const geometry = mesh.geometry;
  geometry.setAttribute('facade', new T.BufferAttribute(new Float32Array(4 * geometry.attributes.position.count), 4));

  // RGB: kitin sıvası. W: kitsiz (0), modüllü (1) veya uzak (2).
  const facade = attribute('facade', 'vec4');
  const n = normalWorldGeometry;
  const x = positionWorld.x.mul(n.z).sub(positionWorld.z.mul(n.x));
  const bay = x.div(3.6).fract().sub(0.5).abs();
  const floor = positionWorld.y.div(3.2).fract().sub(0.5).abs();
  const glass = smoothstep(0.25, 0.37, bay).oneMinus().mul(smoothstep(0.2, 0.33, floor).oneMinus());
  const tint = mix(facade.rgb, color(0x3d7a80), glass.mul(step(1.5, facade.w)));
  const wall = step(0.5, facade.w).mul(step(0.5, n.y.abs()).oneMinus());
  const material = new T.MeshStandardNodeMaterial({
    name: source.name, color: source.color, roughness: source.roughness, metalness: source.metalness,
    flatShading: true, vertexColors: geometry.hasAttribute('color'),
  });
  material.colorNode = mix(materialColor.rgb, tint, wall);
  mesh.material = material;
}
