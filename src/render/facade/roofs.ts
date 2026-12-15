import * as T from 'three/webgpu';
import { materialColor, positionWorld } from 'three/tsl';
import type { Building } from '../../../compiler/facade/plan';

const clay = [0xb4553c, 0xca7049, 0x9e5037, 0x995440, 0xbd684d, 0xaa6145];
const deck = [0x908c81, 0xaaa18d, 0x968f82, 0xb6ac99, 0x858580];
const plaster = [0xe6dac3, 0xd6a35c, 0xbdb3a2, 0xe8c5ab, 0xf1e6d1, 0xcbd8c0,
  0xe6b3a4, 0xb5c6c6, 0xe2d196, 0xd7c1bc, 0xac7963, 0x827c79];
type V = T.Vector2;

// Çatı ve cepheler farklı akışlar kullanır. Yakın sokakta aynı aile daha sık seçilir.
export function finishBlocks(scene: T.Scene, blocks: Building[], seed: number) {
  const colors = new Map<Building, T.Color>();
  const neighbors = new Map<string, Set<number>>();
  const palette = plaster.map(() => 0);
  const tile = new Batch(), concrete = new Batch();
  const stats = { pitched: 0, terrace: 0, attic: 0, low: 0, lowPitched: 0, triangles: 0, palette, conflicts: 0 };
  for (const block of blocks) {
    const { roof: center, pieces, height } = block;
    const { geometry, vertices } = pieces[0];
    const pos = geometry.getAttribute('position');
    const top = pos.getY(vertices[1]);
    const code = geometry.getAttribute('_detail')?.getX(vertices[0]) ?? 0;
    let h = seed ^ 2166136261;
    for (const c of String(code || block.id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const pick = (n: number) => ((h = Math.imul(h, 1664525) + 1013904223 >>> 0) / 4294967296 * n) | 0;
    const levels = Math.max(1, Math.round(height / 3.2));
    const keys = pieces.flatMap(p => p.ring.map(v => v.toArray().join(',')));
    const unavailable = new Set(keys.flatMap(k => [...(neighbors.get(k) ?? [])]));
    const district = Math.floor((center.y - 0.18 * center.x) / 42);
    let tone = pick(5) === 0 ? pick(12) : (pick(6) + Math.abs(district) % 4) % 10;
    if (center.x < -120 && pick(2)) tone = pick(5);
    for (let i = 0; i < plaster.length && unavailable.has(tone); i++) tone = (tone + 1) % plaster.length;
    if (unavailable.has(tone)) stats.conflicts++;
    for (const k of keys) {
      if (!neighbors.has(k)) neighbors.set(k, new Set());
      neighbors.get(k)!.add(tone);
    }
    palette[tone]++;
    const tint = new T.Color(plaster[tone]);
    colors.set(block, tint);
    const low = levels <= 4;
    if (low) stats.low++;
    const wantHip = code % 4 === 1 || (code % 4 === 0 && low);
    const ring = pieces[0].ring;
    const hip = wantHip && pieces.length === 1 && hipRoof(tile, ring, top, clay[pick(clay.length)]);
    const slab = deck[pick(deck.length)];
    if (hip) {
      stats.pitched++;
      if (low) stats.lowPitched++;
      block.equipment = false;
    } else {
      stats.terrace++;
      for (const { ring } of pieces) {
        ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length];
          if ((a.x === b.x && a.x % 250 === 0) || (a.y === b.y && a.y % 250 === 0)) return;
          const delta = b.clone().sub(a);
          if (delta.length() < 0.09) return;
          concrete.box(a.clone().lerp(b, 0.5), top, delta.length(), 0.52, 0.21, delta.angle(), 0xe1d5bd, false);
        });
      }
      // Merkeze oturan güvenli daireyi aşmadan geri çekilmiş kat ve baca.
      const r = clearance(ring, center);
      if (pieces.length === 1 && r > 2.1) {
        const angle = longest(ring).angle();
        if (r > 5.05 && (r > 9 || pick(3) === 0)) {
          block.equipment = false;
          stats.attic++;
          concrete.box(center, top, r * 1.4, 2.48, r, angle, plaster[tone]);
          concrete.box(center, top + 2.48, r * 1.5, 0.2, r * 1.1, angle, slab);
          const axis = new T.Vector2(Math.cos(angle),Math.sin(angle));
          const count = Math.floor(r / 1.4);
          for (let i = 0; i < count; i++) {
            const panel = center.clone().addScaledVector(axis,(i-(count-1)/2)*1.36);
            concrete.box(panel, top + 2.68, 1.26, 0.24, 2.2, angle, 0x40576a);
          }
          const tower = center.clone().addScaledVector(new T.Vector2(-axis.y,axis.x), r*0.31);
          concrete.box(tower, top + 2.68, 2.55, 1.45, 1.82, angle, 0xbdb3a2);
          concrete.box(tower, top + 4.13, 2.75, 0.15, 2, angle, 0x726e63);
        } else {
          const chimney = center.clone().addScaledVector(new T.Vector2(Math.cos(angle), Math.sin(angle)), r * 0.71);
          concrete.box(chimney, top, 0.78, 1.38, 0.67, angle, 0xaf795d);
          concrete.box(chimney, top + 1.38, 0.94, 0.16, 0.84, angle, 0x625c53);
        }
      }
    }
    for (const { geometry: g, vertices: ids } of pieces) {
      const facade = g.getAttribute('facade'), floors = g.getAttribute('floors'), style = g.getAttribute('styleSeed');
      const roofTint = g.getAttribute('roofTint');
      const rgb = new T.Color(slab);
      for (const i of ids) {
        facade.setXYZW(i, tint.r, tint.g, tint.b, 2);
        floors.setXY(i, top - height + height / levels, levels / height);
        style.setX(i, 1 + Math.abs(h % 65534));
        roofTint.setXYZ(i, rgb.r, rgb.g, rgb.b);
      }
    }
  }
  stats.triangles = tile.add(scene, true) + concrete.add(scene, false);
  return { colors, stats };
}

function longest(ring: V[]) {
  return ring.map((a, i) => ring[(i + 1) % ring.length].clone().sub(a))
    .reduce((a, b) => a.lengthSq() > b.lengthSq() ? a : b);
}

function clearance(ring: V[], p: V) {
  let inside = false, radius = Infinity;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], d = b.clone().sub(a);
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + d.x * (p.y - a.y) / d.y) inside = !inside;
    const t = p.clone().sub(a).dot(d) / (d.lengthSq() || 1);
    radius = Math.min(radius, p.distanceTo(a.clone().lerp(b, T.MathUtils.clamp(t, 0, 1))));
  });
  return inside ? radius : 0;
}

// Saat yönündeki çokgende iki mahya ucu da her kenarın iç yarı düzleminde kalmalı.
function hipRoof(batch: Batch, ring: V[], y: number, color: number) {
  const center = ring.reduce((a, b) => a.add(b), new T.Vector2()).divideScalar(ring.length);
  const axis = longest(ring).normalize();
  const ends = ring.map(p => p.clone().sub(center).dot(axis));
  const r = clearance(ring, center);
  if (r < 0.95) return false;
  const half = Math.max(0, Math.min(Math.max(...ends), -Math.min(...ends)) - r);
  const ridge = axis.multiplyScalar(half);
  const a = center.clone().sub(ridge), b = center.clone().add(ridge);
  const edge = (p: V, q: V, v: V) => q.clone().sub(p).cross(v.clone().sub(p));
  if (ring.some((p, i) => edge(p, ring[(i + 1) % ring.length], center) >= -0.0001)) return false;
  if (ring.some((p, i) => [a, b].some(v => edge(p, ring[(i + 1) % ring.length], v) >= 0))) {
    a.copy(center); b.copy(center);
  }
  const high = y + Math.min(3.8, r * 0.52);
  const point = (p: V, h: number) => new T.Vector3(p.x, h, p.y);
  const peak = (i: number) => point(ends[i] < 0 ? a : b, high);
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j];
    batch.face(point(p, y), point(q, y), peak(i), color);
    batch.face(point(q, y), peak(j), peak(i), color);
  });
  return true;
}

class Batch {
  positions: number[] = [];
  colors: number[] = [];
  face(a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: number) {
    if (new T.Triangle(a, b, c).getArea() < 0.00001) return;
    const rgb = new T.Color(tint);
    for (const p of [a, b, c]) {
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(rgb.r, rgb.g, rgb.b);
    }
  }
  box(center: V, y: number, w: number, height: number, d: number, angle: number, tint: number, ends = true) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const points = Array.from({ length: 8 }, (_, i) => {
      const x = i & 1 ? w / 2 : -w / 2, z = i & 2 ? d / 2 : -d / 2;
      return new T.Vector3(center.x + c*x - s*z, y + (i & 4 ? height : 0), center.y + s*x + c*z);
    });
    const quad = (a: number, b: number, c: number, d: number) => {
      this.face(points[a], points[b], points[c], tint);
      this.face(points[a], points[c], points[d], tint);
    };
    quad(4, 6, 7, 5); quad(0, 4, 5, 1); quad(2, 3, 7, 6);
    if (ends) { quad(0, 2, 6, 4); quad(1, 5, 7, 3); }
  }
  add(scene: T.Scene, tiled: boolean) {
    if (!this.positions.length) return 0;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    const mat = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.87 });
    if (tiled) {
      const grooves = positionWorld.x.mul(24).cos().mul(0.045).add(0.955);
      mat.colorNode = materialColor.rgb.mul(grooves).mul(positionWorld.y.mul(6).fract().mul(0.14).add(0.86));
    }
    const mesh = new T.Mesh(g, mat);
    mesh.name = tiled ? 'hip-roofs' : 'terraces';
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return this.positions.length / 9;
  }
}
