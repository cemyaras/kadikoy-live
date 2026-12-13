import * as T from 'three/webgpu';
import { attribute, color } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { createEnvironment } from '../environment';
import { Parts } from '../landmarks/parts';
import { ferryBerth } from '../landmarks/piers';

export const period = 120;
const { position, direction } = ferryBerth;
const offshore = new T.Vector3(direction.z, 0, -direction.x);

// Çift uçlu vapur: 48 sn yaklaşma, 24 sn bekleme, 48 sn açılma.
// Tam saatte yaklaşmanın son 22 saniyesi kalır.
export function ferryPosition(seconds: number, target = new T.Vector3()) {
  const phase = T.MathUtils.euclideanModulo(seconds + 26, period);
  const travel = Math.min(phase, period - phase, 48);
  const t = (1 + Math.cos(Math.PI * travel / 48)) / 2;
  return target.copy(position).addScaledVector(direction, 68 * t)
    .addScaledVector(offshore, 12 * T.MathUtils.smoothstep(t, 0, 1));
}

const white = 0xfff9e9, navy = 0x192b38, glass = 0x244956, wood = 0xaa6235;

function deck(length: number, width: number, height: number) {
  const outline = new T.Shape();
  const l = length / 2, w = width / 2;
  outline.moveTo(w, -l * 0.62).lineTo(w, l * 0.62)
    .quadraticCurveTo(w, l * 0.94, 0, l).quadraticCurveTo(-w, l * 0.94, -w, l * 0.62)
    .lineTo(-w, -l * 0.62).quadraticCurveTo(-w, -l * 0.94, 0, -l)
    .quadraticCurveTo(w, -l * 0.94, w, -l * 0.62);
  return new T.ExtrudeGeometry(outline, { depth: height, curveSegments: 6, bevelEnabled: false })
    .rotateX(-Math.PI / 2);
}

function cabin(p: Parts, y: number, width: number, bays: number) {
  p.box(0, y + 1.2, 0, width, 2.5, bays * 4 + 2, white);
  for (const sign of [-1, 1]) {
    for (let i = -bays; i <= bays; i++) {
      p.box(sign * width / 2, y + 1.4, 2 * i, 0.1, 1.32, 1.68, glass, 0.85);
      if (i % 2 === 0) p.box(sign * (width / 2 + 0.75), y + 1.2, 2 * i, 0.12, 2.5, 0.12, white);
    }
    for (let i = -2; i <= 2; i++) {
      p.box(i * 1.8, y + 1.4, sign * (bays * 2 + 1), 1.48, 1.32, 0.1, glass, 0.85);
    }
  }
}

function bow(p: Parts, y: number, length: number, width: number) {
  const arc = new T.QuadraticBezierCurve3(
    new T.Vector3(width, y, length * 0.62), new T.Vector3(width, y, length * 0.94),
    new T.Vector3(0, y, length),
  );
  const points = arc.getPoints(8);
  for (const sign of [-1, 1]) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const angle = Math.atan2(sign * (b.x - a.x), b.z - a.z);
      const rail = new T.BoxGeometry(0.1, 0.12, a.distanceTo(b) + 0.05).rotateY(angle);
      p.add(rail, sign * (a.x + b.x) / 2, y + 1, (a.z + b.z) / 2, wood);
      p.box(sign * a.x, y + 0.5, a.z, 0.09, 1, 0.09, white);
    }
  }
  p.box(0, y + 0.5, length, 0.09, 1, 0.09, white);
}

export function createFerry(night: ReturnType<typeof createEnvironment>['night']) {
  const p = new Parts();
  p.add(deck(58, 14, 2.5), 0, -1, 0, navy);
  p.add(deck(58.4, 14.5, 0.38), 0, 0.58, 0, 0x101c24);
  p.add(deck(58, 14, 0.85), 0, 1.5, 0, white);
  p.add(deck(54, 13.8, 0.4), 0, 4.4, 0, white);
  p.add(deck(46, 12.8, 0.35), 0, 7.1, 0, white);
  p.add(deck(45, 12.3, 0.1), 0, 7.45, 0, 0x819596);
  cabin(p, 1.9, 11.4, 10);
  cabin(p, 4.8, 9.6, 8);
  for (const side of [1, -1]) {
    p.frame.makeRotationY(side === 1 ? 0 : Math.PI);
    for (const [y, length] of [[2.35, 28.5], [4.8, 26.5]]) {
      bow(p, y, length, 6.5);
      p.box(6.5, y + 1, 0, 0.1, 0.12, length * 1.24, wood);
      for (let i = -8; i <= 8; i++) p.box(6.5, y + 0.5, i * 1.9, 0.07, 1, 0.07, white);
    }
    for (const x of [-2.4, 2.4]) {
      p.add(new T.CylinderGeometry(0.32, 0.35, 0.75, 10), x, 2.72, 25.4, navy);
      p.add(new T.CylinderGeometry(0.46, 0.46, 0.12, 10), x, 3.1, 25.4, navy);
    }
    p.box(0, 5.2, 20.5, 5.6, 0.8, 0.65, wood);
    for (const z of [-12, 12]) {
      p.add(new T.TorusGeometry(0.46, 0.13, 6, 16).rotateY(Math.PI / 2), 6.6, 5.45, z, 0xff501c);
    }
    p.box(0, 7.98, 14, 8.6, 0.88, 5.6, white);
    p.box(0, 9, 14, 8.5, 1.2, 5.5, glass, 0.55);
    for (let i = -3; i <= 3; i++) p.box(i * 1.36, 9, 16.78, 0.14, 1.2, 0.14, white);
    p.box(0, 9.74, 14, 9.4, 0.32, 6.3, white);
    p.add(new T.CylinderGeometry(0.07, 0.16, 5, 8), 0, 12.35, 13.5, white);
    p.box(0, 13.1, 13.5, 3.6, 0.13, 0.14, white);
    p.add(new T.SphereGeometry(0.17, 8, 6), 0, 14.9, 13.5, white, 2);
  }
  p.frame.identity();
  p.box(0, 8.1, 0, 6, 1.2, 9, white);
  p.add(new T.CylinderGeometry(1.55, 1.85, 5.7, 24), 0, 11.5, 0, 0xf0c02e, 0.2);
  p.add(new T.CylinderGeometry(1.6, 1.65, 1.55, 24), 0, 14.98, 0, 0x101419);
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75 });
  const windows = color(0xffb25e).mul(attribute('glow', 'float'));
  material.emissiveNode = windows.add(attribute('color', 'vec3').mul(0.12)).mul(night);
  const ferry = new T.Mesh(mergeGeometries(p.pieces), material);
  ferry.name = 'ferry';
  ferry.rotation.y = Math.atan2(direction.x, direction.z);
  ferry.receiveShadow = true;
  return ferry;
}
