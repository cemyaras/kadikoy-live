import * as T from 'three/webgpu';
import { attribute, color } from 'three/tsl';
import { landmarks } from '../../../compiler/landmarks';
import type { createEnvironment } from '../environment';
import { localHeight, Parts } from './parts';

const { historicPier, modernPier } = landmarks;
const white = 0xfff9e9, stone = 0xbdb3a2, cream = 0xe6dac3, slate = 0x6f7a80;
const glass = 0x305259, iron = 0x24373e, tile = 0xca4b31, brass = 0xe0a744;
const halfPi = Math.PI / 2;
const berthEdge = 14.25;
const rotation = new T.Matrix4().makeRotationY(modernPier.yaw);

// Vapur merkezi su seviyesinde, güneybatı kenarından 8 m açıkta; baş açık denize bakar.
export const ferryBerth = {
  position: new T.Vector3(berthEdge + 8, 0, 10).applyMatrix4(rotation)
    .add(new T.Vector3(modernPier.x, 0, modernPier.z)),
  direction: new T.Vector3(0, 0, 1).applyMatrix4(rotation),
};

function historic() {
  const p = new Parts();
  p.box(-8.4, 0.17, 16.7, 26, 0.84, 19.6, stone);
  p.box(-8.4, 0.48, 26.4, 26, 0.24, 0.35, cream);
  for (const x of [-20, -12, -4, 3]) {
    p.add(new T.CylinderGeometry(0.22, 0.25, 0.55, 8), x, 0.85, 25.7, iron);
    p.add(new T.CylinderGeometry(0.33, 0.33, 0.13, 8), x, 1.13, 25.7, brass);
  }
  p.box(-1, 0.21, 0, 29.8, 0.9, 17.8, cream);
  const arch = new T.Shape();
  arch.moveTo(-2, 0).lineTo(-1.58, 0);
  arch.absarc(0, 0, 1.58, Math.PI, 0, true);
  arch.lineTo(2, 0).lineTo(2, 2.2).lineTo(-2, 2.2).closePath();
  const span = new T.ExtrudeGeometry(arch, { depth: 0.45, bevelEnabled: false, curveSegments: 8 });
  for (let face = 0; face < 4; face++) {
    p.frame.makeRotationY(face * halfPi).setPosition(-1, 0, 0);
    const bays = face % 2 ? 4 : 7, z = face % 2 ? 14 : 8;
    p.box(0, 3.55, z - 0.86, bays * 4 - 1.2, 5.8, 0.24, glass, 1.35);
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * 4;
      p.add(span.clone(), x, 4.25, z - 0.45, white, 0.12);
      p.box(x, 3.25, z - 0.67, 0.11, 5.2, 0.15, iron);
      p.box(x, 4.25, z - 0.65, 3.6, 0.14, 0.14, iron);
      p.box(x, 5.95, z + 0.05, 0.32, 0.58, 0.23, cream);
      const post = x - 2, depth = i === 0 ? z : z - 0.23;
      p.box(post, 2.45, depth, 0.84, 3.6, 0.84, white, 0.08);
      p.box(post, 1, depth, 1.04, 0.7, 1.04, cream);
      p.box(post, 4.15, depth, 1.08, 0.28, 1.08, white, 0.16);
    }
  }
  p.frame.makeTranslation(-1, 0, 0);
  p.box(0, 6.65, 0, 28.9, 0.42, 16.9, white, 0.24);
  p.box(0, 6.96, 0, 30, 0.22, 18, 0x743527);
  // Üst dört köşeyi kısa bir mahyaya çek; uçlarda da eğimli çatı yüzü kalır.
  const roof = new T.BoxGeometry(30, 3.6, 18);
  const pos = roof.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) pos.setXYZ(i, pos.getX(i) * 0.4, 1.8, pos.getZ(i) * 0.02);
  }
  roof.computeVertexNormals();
  p.add(roof, 0, 8.85, 0, tile, 0.025);
  p.box(0, 10.65, 0, 12.4, 0.24, 0.52, 0xcf6845);
  p.add(new T.CylinderGeometry(2.52, 2.52, 2.9, 12), 0, 10.75, 0, white, 0.1);
  p.add(new T.CylinderGeometry(2.8, 2.8, 0.26, 12), 0, 12.2, 0, cream, 0.16);
  p.add(new T.SphereGeometry(2.65, 20, 10, 0, 2 * Math.PI, 0, halfPi), 0, 12.3, 0, slate);
  p.add(new T.ConeGeometry(0.22, 1.5, 8), 0, 15.55, 0, brass);
  p.add(new T.SphereGeometry(0.25, 8, 6), 0, 16.1, 0, brass);
  for (let i = 0; i < 12; i++) {
    p.frame.makeRotationY((i + 0.5) * Math.PI / 6).setPosition(-1, 0, 0);
    p.box(0, 11.4, 2.44, 0.55, 0.92, 0.1, glass, 1.2);
  }
  return p;
}

function railing(p: Parts, width: number, edge: number) {
  const z = edge - 0.35;
  for (const y of [1.3, 1.95]) p.box(0, y, z, width, 0.09, 0.09, iron);
  const count = Math.ceil(width / 2);
  for (let i = 0; i <= count; i++) {
    p.box(width * (i / count - 0.5), 1.35, z, 0.09, 1.25, 0.09, iron);
  }
  for (let x = -width / 2 + 5; x < width / 2; x += 10) {
    p.box(x, 0.22, edge, 0.65, 1.04, 0.44, iron);
    for (let i = 0; i < 4; i++) {
      const ring = new T.TorusGeometry(0.46, 0.12, 5, 4, halfPi).rotateZ(i * halfPi);
      p.add(ring, x, 1.47, z + 0.18, i % 2 ? 0xff501c : white);
    }
  }
}

function modern() {
  const p = new Parts();
  p.box(berthEdge - 15.5, 0.23, 1, 31, 1.06, 90, stone);
  p.box(0, 3.75, 0, 16, 6, 80, glass, 0.23);
  p.box(0, 1.12, 0, 17, 0.74, 81, cream);
  p.box(0, 4.23, 0, 18, 0.88, 82, cream);
  p.box(0, 6.9, 0, 19.4, 0.8, 83, cream, 0.035);
  p.box(0, 7.34, 0, 18.8, 0.12, 82.4, stone);
  p.box(0, 8.15, -6, 9, 1.55, 42, slate);
  p.box(0, 9, -6, 10, 0.34, 43, cream);
  // Boydan boya çatı feneri, derzler ve rıhtıma bakan saçak.
  for (let i = -4; i <= 4; i++) {
    p.box(0, 9.22, -6 + i*4.6, 6.25, 0.14, 4.25, 0x69888d, 0.08);
    p.box(0, 9.33, -6 + i*4.6, 0.19, 0.13, 4.42, cream);
  }
  for (const x of [-7,7]) {
    p.box(x, 7.45, 0, 0.22, 0.14, 81, white);
    for (const z of [-36,-18,0,18,36]) {
      p.box(x, 7.5, z, 3.6, 0.15, 0.18, cream);
      p.box(x, 4.88, z, 0.38, 0.18, 0.38, white, 1.1);
    }
  }
  p.box(0, 4.35, -42, 17, 0.32, 4.2, cream);
  for (let i = -4; i <= 4; i++) p.box(0, 8.1, -6 + i * 5, 9.4, 1.5, 0.28, cream);
  for (const side of [-1, 1]) {
    p.frame.makeRotationY(side * halfPi);
    for (let i = -20; i <= 20; i++) {
      const column = i % 2 === 0;
      p.box(i * 2, 4, 8.08, column ? 0.5 : 0.12, 5.9, column ? 1.6 : 0.2, column ? cream : iron);
    }
    if (side < 0) {
      p.frame.setPosition(0, 0, 1);
      railing(p, 88, 31 - berthEdge);
    }
  }
  // Yanaşma merkezinde 6 m geçiş bırak.
  p.frame.makeRotationY(halfPi).setPosition(0, 0, -18);
  railing(p, 50, berthEdge);
  p.frame.setPosition(0, 0, 29);
  railing(p, 32, berthEdge);
  p.frame.identity();
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) p.box(i * 2, 4, side * 40, 0.22, 5.9, 0.48, cream);
  }
  p.frame.makeTranslation(berthEdge - 15.5, 0, 0);
  railing(p, 30, 46);
  return p;
}

function approach(p: Parts, site: typeof historicPier, edge: number, deck: number) {
  const ramp = new T.BoxGeometry(12, 1, 10, 12, 1, 10);
  const pos = ramp.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = edge + pos.getZ(i) - 5;
    const ground = localHeight(site, x, z);
    const top = T.MathUtils.lerp(deck, ground + 0.08, (edge - z) / 10);
    pos.setXYZ(i, x, pos.getY(i) > 0 ? Math.max(top, ground + 0.08) : -0.1, z);
  }
  ramp.computeVertexNormals();
  p.frame.identity();
  p.add(ramp, 0, 0, 0, stone);
  return p;
}

export function addPiers(scene: T.Scene, night: ReturnType<typeof createEnvironment>['night']) {
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8 });
  material.emissiveNode = color(0xffb25e).mul(attribute('glow', 'float')).mul(night);
  approach(historic(), historicPier, -8.9, 0.66).place(scene, historicPier, material, 0);
  approach(modern(), modernPier, -44, 0.76).place(scene, modernPier, material, 0);
}
