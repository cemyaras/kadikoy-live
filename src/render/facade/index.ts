import * as T from 'three/webgpu';
import { planApartments } from '../../../compiler/facade/plan';
import { equipment, modules, plaster } from './modules';

function generator(id: string, seed: number) {
  let state = 2166136261;
  for (const c of `${id}:${seed}`) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return (count: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * count);
  };
}

export function addApartments(scene: T.Scene, camera: T.Camera, seed: number) {
  const buildings: T.BufferGeometry[] = [];
  const roads: T.Mesh[] = [];
  scene.updateMatrixWorld();
  scene.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    if (object.material.name === 'buildings') buildings.push(object.geometry);
    if (object.material.name === 'roads') roads.push(object);
  });
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const apartments = planApartments(buildings, p => {
    ray.ray.origin.set(p.x, 1, p.y);
    return ray.intersectObjects(roads, false).length > 0;
  });
  if (!apartments.length) throw new Error('S3: uygun apartman bulunamadı');

  const near = modules(false), far = modules(true), rooftop = equipment();
  const pools = new Map<T.BufferGeometry, { matrix: T.Matrix4; color?: number }[]>();
  function place(geometry: T.BufferGeometry, matrix: T.Matrix4, color?: number) {
    const pool = pools.get(geometry) ?? [];
    pool.push({ matrix, color });
    pools.set(geometry, pool);
  }
  const shops = ['shopRed', 'shopGreen', 'shopGold'] as const;
  for (const { id, height, roof, fronts } of apartments) {
    const distance = Math.hypot(roof.x - camera.position.x, roof.y - camera.position.z, camera.position.y);
    const kit = distance < 100 ? near : far;
    const pick = generator(id, seed);
    const tint = plaster[pick(plaster.length)];
    const shop = shops[pick(shops.length)];
    const balcony = pick(2) ? 'solid' : 'glass';
    const phase = pick(2);
    const levels = Math.round(height / 3.2);
    const sy = height / (levels * 3.2);
    place(rooftop, new T.Matrix4().makeRotationY(fronts[0].yaw).setPosition(roof.x, height, roof.y));
    for (const { center, width, yaw } of fronts) {
      const frame = new T.Matrix4().makeRotationY(yaw).setPosition(center.x, 0, center.y);
      const count = Math.max(2, Math.round(width / 3.6));
      const bay = (width - 0.36) / count;
      for (const side of [-1, 1]) {
        const post = new T.Matrix4().makeScale(1, height, 1).setPosition(side * (width / 2 - 0.1), 0, 0);
        place(kit.corner, post.premultiply(frame));
      }
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count / 2) * bay;
        for (let level = 0; level < levels; level++) {
          const matrix = new T.Matrix4().makeScale(bay / 3.6, sy, 1)
            .setPosition(x, level * 3.2 * sy, 0).premultiply(frame);
          if (level === 0) {
            place(kit[shop], matrix);
          } else {
            place(kit.wall, matrix, tint);
            place(kit.window, matrix);
            if ((i + phase) % 2 === 0) place(kit[balcony], matrix);
          }
        }
      }
    }
  }

  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  for (const [geometry, instances] of pools) {
    const mesh = new T.InstancedMesh(geometry, material, instances.length);
    instances.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      if (color !== undefined) mesh.setColorAt(i, new T.Color(color));
    });
    scene.add(mesh);
  }
  return apartments.length;
}
