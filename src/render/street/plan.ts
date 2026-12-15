import { Mesh, Triangle, Vector3, type Scene } from 'three/webgpu';
import { bullSite, landmarks } from '../../../compiler/landmarks';
import { heightAt } from '../../terrain';

const radius = { stop: 2.1, lamp: 0.25, cart: 1.15, house: 0.7, post: 0.18, plane: 0.5, linden: 0.4 };
export type Kind = keyof typeof radius;
export function isTree(kind: Kind) {
  return kind === 'plane' || kind === 'linden';
}

function clearance(kind: Kind) {
  return isTree(kind) ? 3.6 : radius[kind];
}

interface Site {
  kind: Kind;
  point: Vector3;
  yaw: number;
  scale: number;
}

const reserves = [
  [landmarks.modernPier, 55], [landmarks.historicPier, 41], [landmarks.mosque, 32],
  [landmarks.church, 30], [bullSite, 25],
] as const;

// S2 yol birleşiminde OSM kimliği yok. Yönlü dış kenar + örnek sırası yerel özellik kimliği.
function rank(a: Vector3, b: Vector3, i: number, seed: number) {
  let h = 2166136261;
  for (const c of `${a.x},${a.z}:${b.x},${b.z}:${i}:${seed}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (Math.imul(h, 1664525) + 1013904223) >>> 0;
}

function surfaces(scene: Scene) {
  const edges: [Vector3, Vector3][] = [];
  let district = false;
  const cells = new Map<string, { triangle: Triangle; layer: string }[]>();
  const cell = (v: number) => Math.floor(v / 20);
  scene.traverse(mesh => {
    if (!(mesh instanceof Mesh) || Array.isArray(mesh.material)) return;
    const layer = mesh.material.name === 'paving' ? 'roads' : mesh.material.name;
    if (layer === 'land') district = true;
    if (!['sea', 'roads', 'buildings'].includes(layer)) return;
    const { index, attributes: { position } } = mesh.geometry;
    if (!index) throw new Error(`S2: ${layer} indisleri eksik`);
    const points = Array.from({ length: position.count }, (_, i) =>
      new Vector3(position.getX(i), 0, position.getZ(i)));
    const boundary = new Map<number, [Vector3, Vector3]>();
    for (let i = 0; i < index.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const [a, b, c] = ids.map(j => points[j]);
      const triangle = new Triangle(a, b, c);
      if (!triangle.getArea()) continue; // Duvar yerine çatının izdüşümünü kullan.
      const face = { triangle, layer };
      for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++) {
        for (let z = cell(Math.min(a.z, b.z, c.z)); z <= cell(Math.max(a.z, b.z, c.z)); z++) {
          const key = `${x}:${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key)!.push(face);
        }
      }
      if (layer !== 'roads') continue;
      ids.forEach((u, j) => {
        const v = ids[(j + 1) % 3];
        const key = Math.min(u, v) * points.length + Math.max(u, v);
        if (!boundary.delete(key)) boundary.set(key, [points[u], points[v]]);
      });
    }
    edges.push(...boundary.values());
  });
  const closest = new Vector3();
  function clear(p: Vector3, r: number, facade: number, shore: number) {
    const d = Math.max(facade, shore);
    for (let x = cell(p.x - d); x <= cell(p.x + d); x++) {
      for (let z = cell(p.z - d); z <= cell(p.z + d); z++) {
        for (const { layer, triangle } of cells.get(`${x}:${z}`) ?? []) {
          const gap = layer === 'roads' ? r : layer === 'sea' ? shore : facade;
          if (triangle.closestPointToPoint(p, closest).distanceToSquared(p) < gap * gap) return false;
        }
      }
    }
    return true;
  }
  function road(p: Vector3) {
    return cells.get(`${cell(p.x)}:${cell(p.z)}`)?.some(f => f.layer === 'roads' && f.triangle.containsPoint(p));
  }
  return { edges, clear, road, district };
}

export function planStreet(scene: Scene, seed: number) {
  const { edges, clear, road, district } = surfaces(scene);
  const candidates = edges.flatMap(([a, b]) => {
    if ((a.x === b.x && a.x % 250 === 0) || (a.z === b.z && a.z % 250 === 0)) return [];
    const length = a.distanceTo(b);
    const n = Math.floor(length / 1.25);
    const outward = new Vector3(a.z - b.z, 0, b.x - a.x).normalize();
    return Array.from({ length: n }, (_, i) => {
      const order = rank(a, b, i, seed);
      const curb = a.clone().lerp(b, (i + 0.35 + (order % 301) / 1000) / n);
      return { curb, outward, order };
    });
  }).sort((a, b) => a.order - b.order);

  const sites: Site[] = [];
  function place(kind: Kind, spacing: number) {
    const tree = isTree(kind);
    const r = radius[kind];
    for (const { curb, outward, order } of candidates) {
      const point = curb.clone().addScaledVector(outward, r + (tree ? 1.55 : 0.45));
      const { x, z } = point;
      const square = x > -320 && x < -140 && z > -100 && z < 35;
      const quay = x > -200 && x < -105 && z > -190 && z < 15;
      const market = x > -195 && x < 90 && z > 0.18 * x - 4 && z < 235;
      const axis = x >= -150 && x < 345 && Math.abs(z - (0.18 * x + 13)) < 48;
      const zone = tree ? (district || quay || square || market || axis) :
        kind === 'lamp' || kind === 'stop' ? (quay || square || axis) : (square || market);
      if (!zone) continue;
      if (tree && (kind === 'plane') !== !!(order & 1)) continue;
      // 5 m'lik arazi kırpması uzun bordürleri böler; durağın iki ucunda da yolu yokla.
      if (kind === 'stop') {
        const along = new Vector3(outward.z, 0, -outward.x);
        if (![-2, 0, 2].every(s => [2, 4, 5.5].every(d =>
          road(curb.clone().addScaledVector(along, s).addScaledVector(outward, -d))))) continue;
      }
      if (Math.abs(x) > 350 || Math.abs(z) > 298) continue;
      if (reserves.some(([s, d]) => Math.hypot(x - s.x, z - s.z) < (tree && s === landmarks.mosque ? 19 : d) + r)) continue;
      if (sites.some(s => {
        const gap = s.kind === kind ? spacing : clearance(kind) + clearance(s.kind) + 1;
        return point.distanceToSquared(s.point) < gap * gap;
      })) continue;
      // S2'de kapı noktası yok; bütün cephe boyunca giriş ve tente payı bırak.
      if (!clear(point, r, r + (tree ? (kind === 'plane' ? 3.6 : 2.4) : 2.4), kind === 'lamp' ? 5.5 : r + 1)) continue;
      const yaw = tree ? order * 2 * Math.PI / 4294967296 : Math.atan2(-outward.x, -outward.z);
      sites.push({ kind, point, yaw, scale: tree ? 0.84 + (order % 29) / 100 : 1 });
    }
  }
  place('stop', 80);
  place('lamp', 23);
  place('cart', 85);
  place('house', 95);
  place('plane', 9);
  place('linden', 8);
  place('post', 8);
  if (district) {
    // Meydan ve cami avlusu çevresindeki boş ceplerde küçük kümeler.
    for (const [cx, cz, radius] of [[-205,-83,76],[-256,-13,43],[32,45,39],[284,76,34]]) {
      for (let u = -radius; u < radius; u += 9) for (let v = -radius; v < radius; v += 9) {
        const order = rank(new Vector3(cx,0,cz), new Vector3(u,0,v), 0, seed);
        const point = new Vector3(cx + u + order % 5, 0, cz + v + (order >>> 6) % 6);
        if (Math.hypot(u,v) > radius || order % 4 === 0) continue;
        if (reserves.some(([s,d]) => Math.hypot(point.x-s.x,point.z-s.z) < (s === landmarks.mosque ? 19 : d))) continue;
        if (!clear(point, 1.8, 5, 5) || sites.some(s => point.distanceToSquared(s.point) < 67)) continue;
        sites.push({ kind: 'plane', point, yaw: order % 360 * Math.PI / 180, scale: cx === 32 ? 1.38 : 1.12 });
      }
    }
  }
  // Aralık ve açıklık kontrolleri yatay izdüşümde tamamlandı.
  for (const { point } of sites) point.y = heightAt(point.x, point.z);
  return sites;
}
