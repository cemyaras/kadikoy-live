import * as T from 'three/webgpu';
import { attribute, color, mix, step } from 'three/tsl';
import { planApartments } from '../../../compiler/facade/plan';
import { heightAt } from '../../terrain';
import { prepareMass, type Night } from './mass';
import { shopSigns, storefronts } from './shops';
import { finishBlocks } from './roofs';
import { equipment, modules } from './modules';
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

// Yol sorgusu ve K3 kat sayısı düz karolardan, kotlar fitTerrain sonrasında okunur.
export function planFacades(scene: T.Scene, night: Night) {
  const buildings: T.BufferGeometry[] = [];
  const roads: T.Mesh[] = [];
  scene.updateMatrixWorld();
  scene.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    if (object.material.name === 'buildings') {
      buildings.push(object.geometry);
      prepareMass(object, night);
    }
    if (['roads', 'paving'].includes(object.material.name)) roads.push(object);
  });
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const { apartments, excluded, blocks } = planApartments(buildings, p => {
    ray.ray.origin.set(p.x, 1, p.y);
    return ray.intersectObjects(roads, false).length > 0;
  });
  if (!apartments.length) throw new Error('S3: uygun apartman bulunamadı');
  return { apartments, excluded, blocks };
}

export function addApartments(scene: T.Scene, camera: T.Camera, seed: number, night: Night,
  { apartments, excluded, blocks }: ReturnType<typeof planFacades>) {
  const { colors, stats } = finishBlocks(scene, blocks, seed);
  type Kind = keyof ReturnType<typeof modules>;
  const capacities = new Map<Kind, number>();
  const signs = shopSigns(scene, apartments.length * 2);
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  const glow = attribute('glow', 'float');
  material.emissiveNode = mix(color(0xffb25e), color(0xf4f1e6), step(1.5, glow)).mul(glow.min(1)).mul(night);
  const roofs = [false, true].map(dish => {
    const pool = new Pool(scene, material, equipment(dish), apartments.length);
    pool.mesh.name = 'equipment';
    return pool;
  });
  const plans = apartments.map(block => {
    const { id, height, roof, fronts, pieces, market, detail, equipment } = block;
    const parts: (Instance & { kind: Kind })[] = [];
    function place(kind: Kind, matrix: T.Matrix4, color?: T.Color) {
      capacities.set(kind, (capacities.get(kind) ?? 0) + 1);
      parts.push({ kind, matrix, color, slot: -1 });
    }
    const pick = generator(id, seed);
    const tint = colors.get(block)!;
    const start = pick(storefronts.length);
    const labels: (Instance & {pool: Pool})[] = [];
    const balcony = (['solid', 'glass', 'iron', 'bay', 'loggia'] as const)[pick(5)];
    const phase = pick(2);
    const levels = Math.round(height / 3.2);
    const { geometry, vertices } = pieces[0];
    const position = geometry.getAttribute('position');
    const base = position.getY(vertices[0]), top = position.getY(vertices[1]);
    const span = top - base;
    const matrix = new T.Matrix4().makeRotationY(fronts[0].yaw).setPosition(roof.x, top, roof.y);
    const fixture = equipment ? { matrix, slot: -1, pool: roofs[pick(2)] } : null;
    const style = (market ? 1 : -1) * (1 + pick(65535));
    // Yokuşun üst ucunda da vitrine yer bırak; üst katlar tüm cephelerde aynı hizadadır.
    let first = base + span / levels;
    const bays = fronts.flatMap(({ center, width, yaw }) => {
      const frame = new T.Matrix4().makeRotationY(yaw).setPosition(center.x, base, center.y);
      const count = Math.max(1, Math.round(width / 3.6));
      const bay = (width - 0.36) / count;
      for (const side of [-1, 1]) {
        const post = new T.Matrix4().makeScale(1, span, 1).setPosition(side * (width / 2 - 0.1), 0, 0);
        place('corner', post.premultiply(frame));
      }
      return Array.from({ length: count }, (_, i) => {
        const point = new T.Vector3((i + 0.5 - count / 2) * bay, 0, 0).applyMatrix4(frame);
        const ground = heightAt(point.x, point.z);
        first = Math.max(first, ground + 2.5);
        return { i, bay, point, ground, yaw };
      });
    });
    const storey = (top - first) / (levels - 1);
    for (const { i, bay, point, ground, yaw } of bays) {
      const frame = new T.Matrix4().makeRotationY(yaw).setPosition(point.x, ground, point.z);
      const frontage = storefronts[(start + i * (phase ? 1 : 5)) % storefronts.length];
      const baseMatrix = frame.clone().scale(new T.Vector3(bay / 3.6, (first - ground) / 3.2, 1));
      place(frontage, baseMatrix);
      const pool = signs.get(frontage);
      if (pool && detail) labels.push({ matrix: baseMatrix, pool, slot: -1 });
      frame.scale(new T.Vector3(bay / 3.6, storey / 3.2, 1));
      for (let level = 1; level < levels; level++) {
        const matrix = frame.clone().setPosition(point.x, first + (level - 1) * storey, point.z);
        place('wall', matrix, tint);
        const lit = pick(5) < 2;
        if (market) {
          place(lit ? 'historicLit' : 'historic', matrix);
          if (level === levels - 1) place('eave', matrix);
        } else {
          place(lit ? 'lit' : 'window', matrix);
          if ((i + phase) % 2 === 0) place(balcony, matrix);
          else if (pick(5) === 0) place('cooler', matrix);
        }
      }
    }
    const masses = pieces.map(({ geometry, vertices }) => {
      const facade = geometry.getAttribute('facade'), styleSeed = geometry.getAttribute('styleSeed');
      const floors = geometry.getAttribute('floors');
      for (const i of vertices) {
        facade.setXYZW(i, tint.r, tint.g, tint.b, 2);
        styleSeed.setX(i, style);
        floors.setXY(i, first, 1 / storey);
      }
      return { facade, vertices };
    });
    return { roof, base, parts, labels, fixture, masses, market, detail, level: 2 };
  });

  const kits = [modules(false), modules(true)].map(kit =>
    new Map(Array.from(capacities, ([kind, n]) => {
      const pool = new Pool(scene, material, kit[kind], n);
      pool.mesh.name = kind;
      return [kind, pool] as const;
    })));

  function update() {
    const { x, y, z } = camera.position;
    for (const plan of plans) {
      const { roof, level, fixture } = plan;
      const d2 = (roof.x - x) ** 2 + (y - plan.base) ** 2 + (roof.y - z) ** 2;
      const next = plan.detail && d2 < 60 ** 2 ? 0 : d2 <= 350 ** 2 ? 1 : 2;
      if (next === level) continue;
      const before = kits.at(level), after = kits.at(next);
      for (const part of plan.parts) {
        before?.get(part.kind)!.remove(part);
        after?.get(part.kind)!.add(part);
      }
      if (level === 0) for (const label of plan.labels) label.pool.remove(label);
      if (next === 0) for (const label of plan.labels) label.pool.add(label);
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
    return { stats, l0, l1, roofs: roofCount, l2: plans.length - active.length, active: active.length,
      fixtures: active.filter(p => p.fixture).length, market: count(true), apartment: count(false), excluded,
      windows: instances('window') + instances('historic') + lit, lit, night: night.value };
  }
  update();
  return { update, counts };
}
