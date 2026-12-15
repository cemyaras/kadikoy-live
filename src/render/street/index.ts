import * as T from 'three/webgpu';
import { attribute, color, smoothstep, uv } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, surfaceAt } from '../../terrain';
import type { Night } from '../facade/mass';
import { Pool } from '../facade/pool';
import { model, distantTree } from './models';
import { isTree, planStreet, type Kind } from './plan';

const footprint = {
  plane: [3.5, 3.5], linden: [2.5, 2.5], cart: [1.4, 0.9], house: [0.8, 0.75],
  stop: [2.9, 1.6], lamp: [0.5, 0.5], post: [0.38, 0.38],
};

// Tek düzlem eğimde kesilir. Lekeleri bir kez araziye ser, LOD'da sadece indisleri değiştir.
function patches(scene: T.Scene, material: T.Material, planes: T.PlaneGeometry[], order: number) {
  if (!planes.length) return;
  const geometry = mergeGeometries(planes);
  const mesh = new T.Mesh(geometry, material);
  mesh.visible = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  const index = geometry.index!;
  const original = index.array.slice();
  const size = planes[0].index!.count;
  return (visible: boolean[]) => {
    let count = 0;
    visible.forEach((show, i) => {
      if (!show) return;
      index.array.set(original.subarray(i * size, (i + 1) * size), count);
      count += size;
    });
    mesh.visible = count > 0;
    geometry.setDrawRange(0, count);
    index.needsUpdate = true;
  };
}

function drape(plane: T.PlaneGeometry, matrix: T.Matrix4, lift: number) {
  plane.applyMatrix4(matrix);
  const p = plane.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, surfaceAt(p.getX(i), p.getZ(i)) + lift);
  return plane;
}

export function addStreet(scene: T.Scene, camera: T.Camera, seed: number, night: Night) {
  const sites = planStreet(scene, seed);
  const sodium = color(0xffb25e);
  const solid = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 });
  solid.emissiveNode = sodium.mul(attribute('glow', 'float')).mul(night);
  const light = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  light.colorNode = sodium;
  const falloff = smoothstep(0, 0.5, uv().sub(0.5).length()).oneMinus();
  light.opacityNode = falloff.mul(night).mul(0.52);
  const patch = new T.PlaneGeometry(8, 8, 12, 12).rotateX(-Math.PI / 2).translate(0, 0, 1.42);
  const shade = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: 0x24190f });
  shade.opacityNode = falloff.mul(0.48);
  const ground = new T.PlaneGeometry(2, 2, 3, 3).rotateX(-Math.PI / 2);
  const shadows: T.PlaneGeometry[] = [], lights: T.PlaneGeometry[] = [];
  const pools = new Map<Kind, Pool>();
  const instances = sites.map(({ kind, point, yaw, scale }) => {
    let pool = pools.get(kind);
    if (!pool) {
      pool = new Pool(scene, solid, model(kind), sites.filter(s => s.kind === kind).length);
      pool.mesh.name = kind;
      pool.mesh.castShadow = isTree(kind);
      pools.set(kind, pool);
    }
    const matrix = new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale, scale, scale)).setPosition(point);
    const tree = isTree(kind);
    const [width, depth] = footprint[kind];
    const contact = matrix.clone().scale(new T.Vector3(width, 1, depth));
    shadows.push(drape(ground.clone(), contact, 0.018));
    if (kind === 'lamp') lights.push(drape(patch.clone(), matrix, 0.08));
    if (kind === 'cart' || kind === 'stop' || kind === 'house') {
      // Tekerler ve ayaklar yerel eğimi izlerken Y ekseni düşey kalır.
      const h = (x: number, z: number) => {
        const v = new T.Vector3(x, 0, z).applyMatrix4(matrix);
        return heightAt(v.x, v.z);
      };
      matrix.elements[1] = (h(width / 2, 0) - h(-width / 2, 0)) / width;
      matrix.elements[9] = (h(0, depth / 2) - h(0, -depth / 2)) / depth;
    }
    return { pool, matrix, point, tree, kind, slot: -1 };
  });
  const distant = instances.filter(i => i.tree);
  const far = new T.InstancedMesh(distantTree(), new T.MeshStandardMaterial({
    flatShading: true, vertexColors: true, roughness: 1
  }), distant.length);
  far.name = 'tree-canopy';
  far.frustumCulled = false;
  far.castShadow = far.receiveShadow = true;
  scene.add(far);
  const contacts = patches(scene, shade, shadows, 0);
  const spots = patches(scene, light, lights, 1);

  let first = true;
  function update() {
    let changed = first;
    first = false;
    for (const instance of instances) {
      const { tree, slot, pool, point } = instance;
      const d2 = camera.position.distanceToSquared(point);
      const visible = tree ? d2 <= 165 ** 2 : d2 < (instance.kind === 'lamp' ? 280 : 95) ** 2;
      if (visible === (slot >= 0)) continue;
      changed = true;
      if (visible) pool.add(instance);
      else {
        pool.remove(instance);
        instance.slot = -1;
      }
    }
    if (!changed) return;
    contacts?.(instances.map(p => p.slot >= 0));
    spots?.(instances.filter(p => p.kind === 'lamp').map(p => p.slot >= 0));
    far.count = 0;
    for (const { kind, slot, matrix } of distant) {
      if (slot >= 0) continue;
      const size = kind === 'plane' ? 1 : 0.73;
      far.setMatrixAt(far.count, matrix.clone().scale(new T.Vector3(size, 1, size)));
      far.setColorAt(far.count++, new T.Color(kind === 'plane' ? 0xd6eada : 0xfff6b9));
    }
    far.visible = far.count > 0;
    far.instanceMatrix.needsUpdate = true;
    if (far.instanceColor) far.instanceColor.needsUpdate = true;
  }
  update();
  return update;
}
