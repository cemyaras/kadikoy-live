import * as T from 'three/webgpu';
import { attribute, color, mix, step } from 'three/tsl';
import { planApartments } from '../../../compiler/facade/plan';
import { prepareMass, type Night } from './mass';
import { equipment, modules, plaster, stucco } from './modules';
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

export function addApartments(scene: T.Scene, camera: T.Camera, seed: number, night: Night) {
  const buildings: T.BufferGeometry[] = [];
  const roads: T.Mesh[] = [];
  scene.updateMatrixWorld();
  scene.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    if (object.material.name === 'buildings') {
      buildings.push(object.geometry);
      prepareMass(object, night);
    }
    if (object.material.name === 'roads') roads.push(object);
  });
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const { apartments, excluded } = planApartments(buildings, p => {
    ray.ray.origin.set(p.x, 1, p.y);
    return ray.intersectObjects(roads, false).length > 0;
  });
  if (!apartments.length) throw new Error('S3: uygun apartman bulunamadı');

  type Kind = keyof ReturnType<typeof modules>;
  const capacities = new Map<Kind, number>();
  const shops = ['shopRed', 'shopGreen', 'shopGold'] as const;
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  const glow = attribute('glow', 'float');
  material.emissiveNode = mix(color(0xffb25e), color(0xf4f1e6), step(1.5, glow)).mul(glow.min(1)).mul(night);
  const roofs = [false, true].map(dish => new Pool(scene, material, equipment(dish), apartments.length));
  const plans = apartments.map(({ id, height, roof, fronts, pieces, market, detail, equipment }) => {
    const parts: (Instance & { kind: Kind })[] = [];
    function place(kind: Kind, matrix: T.Matrix4, color?: T.Color) {
      capacities.set(kind, (capacities.get(kind) ?? 0) + 1);
      parts.push({ kind, matrix, color, slot: -1 });
    }
    const pick = generator(id, seed);
    const palette = market ? stucco : plaster;
    const tint = new T.Color(palette[pick(palette.length)]);
    const shop = shops[pick(shops.length)];
    const balcony = pick(2) ? 'solid' : 'glass';
    const phase = pick(2);
    const levels = Math.round(height / 3.2);
    const sy = height / (levels * 3.2);
    const matrix = new T.Matrix4().makeRotationY(fronts[0].yaw).setPosition(roof.x, height, roof.y);
    const fixture = equipment ? { matrix, slot: -1, pool: roofs[pick(2)] } : null;
    const style = (market ? 1 : -1) * (1 + pick(65535));
    for (const { center, width, yaw } of fronts) {
      const frame = new T.Matrix4().makeRotationY(yaw).setPosition(center.x, 0, center.y);
      const count = Math.max(1, Math.round(width / 3.6));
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
            const lit = pick(5) < 2;
            if (market) {
              place(lit ? 'historicLit' : 'historic', matrix);
              if (level === levels - 1) place('eave', matrix);
            } else {
              place(lit ? 'lit' : 'window', matrix);
              if ((i + phase) % 2 === 0) place(balcony, matrix);
            }
          }
        }
      }
    }
    const masses = pieces.map(({ geometry, vertices }) => {
      const facade = geometry.getAttribute('facade'), styleSeed = geometry.getAttribute('styleSeed');
      for (const i of vertices) {
        facade.setXYZW(i, tint.r, tint.g, tint.b, 2);
        styleSeed.setX(i, style);
      }
      return { facade, vertices };
    });
    return { roof, parts, fixture, masses, market, detail, level: 2 };
  });

  const kits = [modules(false), modules(true)].map(kit =>
    new Map(Array.from(capacities, ([kind, n]) => [kind, new Pool(scene, material, kit[kind], n)])));

  function update() {
    const { x, y, z } = camera.position;
    for (const plan of plans) {
      const { roof, level, fixture } = plan;
      const d2 = (roof.x - x) ** 2 + y ** 2 + (roof.y - z) ** 2;
      const next = plan.detail && d2 < 60 ** 2 ? 0 : d2 <= 350 ** 2 ? 1 : 2;
      if (next === level) continue;
      const before = kits.at(level), after = kits.at(next);
      for (const part of plan.parts) {
        before?.get(part.kind)!.remove(part);
        after?.get(part.kind)!.add(part);
      }
      if (fixture && !before && after) fixture.pool.add(fixture);
      if (fixture && before && !after) fixture.pool.remove(fixture);
      if (next === 2 || level === 2) {
        for (const { facade, vertices } of plan.masses) {
          for (const i of vertices) facade.setW(i, next === 2 ? 2 : 1);
          facade.needsUpdate = true;
        }
      }
      plan.level = next;
    }
  }

  function counts() {
    const [l0, l1] = kits.map(kit => Array.from(kit.values()).reduce((sum, { mesh }) =>
      sum + (mesh.visible ? mesh.count : 0), 0));
    const count = (market: boolean) => ({
      eligible: apartments.filter(p => p.market === market).length,
      applied: plans.filter(p => p.market === market &&
        p.masses.every(({ facade, vertices }) => vertices.every(i => facade.getW(i) === (p.level === 2 ? 2 : 1))) &&
        (p.level === 2 || p.parts.every(part => part.slot >= 0))).length,
      close: plans.filter(p => p.market === market && p.level === 0).length,
    });
    const roofCount = roofs.reduce((sum, r) => sum + r.mesh.count, 0);
    const active = plans.filter(p => p.level !== 2);
    const instances = (kind: Kind) => kits.reduce((sum, kit) => sum + (kit.get(kind)?.mesh.count ?? 0), 0);
    const lit = instances('lit') + instances('historicLit');
    return { l0, l1, roofs: roofCount, l2: plans.length - active.length, active: active.length,
      fixtures: active.filter(p => p.fixture).length, market: count(true), apartment: count(false), excluded,
      windows: instances('window') + instances('historic') + lit, lit, night: night.value };
  }
  update();
  return { update, counts };
}
