import * as T from 'three/webgpu';
import { attribute, color, smoothstep, uv } from 'three/tsl';
import type { Night } from '../facade/mass';
import { Pool } from '../facade/pool';
import { model } from './models';
import { isTree, planStreet, type Kind } from './plan';

const footprint = {
  plane: [3.5, 3.5], linden: [2.5, 2.5], cart: [1.4, 0.9], house: [0.8, 0.75],
  stop: [2.9, 1.6], lamp: [0.5, 0.5], post: [0.38, 0.38],
};

export function addStreet(scene: T.Scene, camera: T.Camera, seed: number, night: Night) {
  const sites = planStreet(scene, seed);
  const sodium = color(0xffb25e);
  const solid = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 });
  solid.emissiveNode = sodium.mul(attribute('glow', 'float')).mul(night);
  const light = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  light.colorNode = sodium;
  const falloff = smoothstep(0, 0.5, uv().sub(0.5).length()).oneMinus();
  light.opacityNode = falloff.mul(night).mul(0.52);
  const patch = new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2).translate(0, 0.075, 1.42);
  const shade = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: 0x24190f });
  shade.opacityNode = falloff.mul(0.48);
  const ground = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2).translate(0, 0.012, 0);
  const contacts = new Pool(scene, shade, ground, sites.length);
  const pools = new Map<Kind, Pool>();
  const lamps = sites.filter(s => s.kind === 'lamp').length;
  const spots = new Pool(scene, light, patch, lamps);
  spots.mesh.renderOrder = 1;
  const instances = sites.flatMap(({ kind, point, yaw, scale }) => {
    let pool = pools.get(kind);
    if (!pool) {
      pool = new Pool(scene, solid, model(kind), sites.filter(s => s.kind === kind).length);
      pools.set(kind, pool);
    }
    const matrix = new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale, scale, scale)).setPosition(point);
    const tree = isTree(kind);
    const [width, depth] = footprint[kind];
    const contact = matrix.clone().scale(new T.Vector3(width, 1, depth));
    const parts = [{ pool, matrix, point, tree, slot: -1 }];
    parts.push({ pool: contacts, matrix: contact, point, tree, slot: -1 });
    if (kind === 'lamp') parts.push({ pool: spots, matrix, point, tree, slot: -1 });
    return parts;
  });

  function update() {
    for (const instance of instances) {
      const { tree, slot, pool, point } = instance;
      const d2 = camera.position.distanceToSquared(point);
      const visible = tree ? d2 <= 350 ** 2 : d2 < 60 ** 2;
      if (visible && slot < 0) pool.add(instance);
      if (!visible && slot >= 0) {
        pool.remove(instance);
        instance.slot = -1;
      }
    }
  }
  update();
  return update;
}
