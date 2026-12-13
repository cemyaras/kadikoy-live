import * as T from 'three/webgpu';
import { planApartments } from '../../../compiler/facade/plan';
import { prepareMass } from './mass';
import { equipment, modules, plaster } from './modules';
import { Pool, type Instance } from './pool';

declare global {
  interface Window {
    __facade?: ReturnType<typeof addApartments>['counts'];
  }
}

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
    if (object.material.name === 'buildings') {
      buildings.push(object.geometry);
      prepareMass(object);
    }
    if (object.material.name === 'roads') roads.push(object);
  });
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const apartments = planApartments(buildings, p => {
    ray.ray.origin.set(p.x, 1, p.y);
    return ray.intersectObjects(roads, false).length > 0;
  });
  if (!apartments.length) throw new Error('S3: uygun apartman bulunamadı');

  type Kind = keyof ReturnType<typeof modules>;
  const capacities = new Map<Kind, number>();
  const shops = ['shopRed', 'shopGreen', 'shopGold'] as const;
  const plans = apartments.map(({ id, height, roof, fronts, geometry, vertices }) => {
    const parts: (Instance & { kind: Kind })[] = [];
    function place(kind: Kind, matrix: T.Matrix4, color?: T.Color) {
      capacities.set(kind, (capacities.get(kind) ?? 0) + 1);
      parts.push({ kind, matrix, color, slot: -1 });
    }
    const pick = generator(id, seed);
    const tint = new T.Color(plaster[pick(plaster.length)]);
    const shop = shops[pick(shops.length)];
    const balcony = pick(2) ? 'solid' : 'glass';
    const phase = pick(2);
    const levels = Math.round(height / 3.2);
    const sy = height / (levels * 3.2);
    const roofMatrix = new T.Matrix4().makeRotationY(fronts[0].yaw).setPosition(roof.x, height, roof.y);
    for (const { center, width, yaw } of fronts) {
      const frame = new T.Matrix4().makeRotationY(yaw).setPosition(center.x, 0, center.y);
      const count = Math.max(2, Math.round(width / 3.6));
      const bay = (width - 0.36) / count;
      for (const side of [-1, 1]) {
        const post = new T.Matrix4().makeScale(1, height, 1).setPosition(side * (width / 2 - 0.1), 0, 0);
        place('corner', post.premultiply(frame));
      }
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count / 2) * bay;
        for (let level = 0; level < levels; level++) {
          const matrix = new T.Matrix4().makeScale(bay / 3.6, sy, 1)
            .setPosition(x, level * 3.2 * sy, 0).premultiply(frame);
          if (level === 0) {
            place(shop, matrix);
          } else {
            place('wall', matrix, tint);
            place('window', matrix);
            if ((i + phase) % 2 === 0) place(balcony, matrix);
          }
        }
      }
    }
    const facade = geometry.getAttribute('facade');
    for (const i of vertices) facade.setXYZW(i, tint.r, tint.g, tint.b, 2);
    return { roof, parts, equipment: { matrix: roofMatrix, slot: -1 }, facade, vertices, level: 2 };
  });

  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  const roofs = new Pool(scene, material, equipment(), plans.length);
  const kits = [modules(false), modules(true)].map(kit =>
    new Map(Array.from(capacities, ([kind, n]) => [kind, new Pool(scene, material, kit[kind], n)])));

  function update() {
    const { x, y, z } = camera.position;
    for (const plan of plans) {
      const { roof, level, facade, vertices } = plan;
      const d2 = (roof.x - x) ** 2 + y ** 2 + (roof.y - z) ** 2;
      const next = d2 < 60 ** 2 ? 0 : d2 <= 350 ** 2 ? 1 : 2;
      if (next === level) continue;
      const before = kits.at(level), after = kits.at(next);
      for (const part of plan.parts) {
        before?.get(part.kind)!.remove(part);
        after?.get(part.kind)!.add(part);
      }
      if (!before && after) roofs.add(plan.equipment);
      if (before && !after) roofs.remove(plan.equipment);
      if (next === 2 || level === 2) {
        for (const i of vertices) facade.setW(i, next === 2 ? 2 : 1);
        facade.needsUpdate = true;
      }
      plan.level = next;
    }
  }

  function counts() {
    const [l0, l1] = kits.map(kit => Array.from(kit.values()).reduce((sum, { mesh }) =>
      sum + (mesh.visible ? mesh.count : 0), 0));
    return { l0, l1, roofs: roofs.mesh.count, l2: plans.filter(p => p.level === 2).length };
  }
  update();
  return { update, counts };
}
