import * as T from 'three/webgpu';
import { attribute, color } from 'three/tsl';
import { landmarks } from '../../../compiler/landmarks';
import type { createEnvironment } from '../environment';
import { foundation, Parts } from './parts';

const stone = 0xe6dac3, trim = 0xfff4d9, brick = 0xb4553c, lead = 0x6f7a80;
const gold = 0xe0ac48, glass = 0x29484f, ochre = 0xf2bd4d;
const halfPi = Math.PI / 2;

function arch(p: Parts, x: number, y: number, z: number, r: number, h = y) {
  const door = h === y;
  if (door) {
    p.box(x, y / 2, z, 2 * r + 0.38, y, 0.5, stone);
    z += 0.27;
  }
  for (const border of [0.19, 0]) {
    const w = r + border;
    const shape = new T.Shape().moveTo(-w, -h).lineTo(w, -h);
    shape.absarc(0, 0, w, 0, Math.PI, false).lineTo(-w, -h);
    p.add(new T.ShapeGeometry(shape, 5), x, y, z + (border ? 0 : 0.045),
      border ? trim : door ? 0x603b2b : glass, border || door ? 0 : 0.85);
  }
  p.box(x, y - h / 2, z, 0.09, h, 0.14, stone);
  p.box(x, y - h, z, 2 * r + 0.55, 0.18, 0.42, trim);
}

function mosque() {
  const p = new Parts();
  p.box(0, 5, 0, 21, 10, 14.6, stone);
  p.box(0, 0.45, 0, 21.6, 0.9, 15.2, lead);
  for (let y = 1.3; y < 10; y += 0.92) p.box(0, y, 0, 21.1, 0.27, 14.7, brick);
  for (let i = 0; i < 4; i++) {
    p.frame.makeRotationY(i * halfPi);
    const z = i % 2 ? 10.63 : 7.43, bays = i % 2 ? 2 : 3;
    for (let j = -bays; j <= bays; j++) {
      if (i === 2 && !j) arch(p, 0, 4, z, 1.25);
      else arch(p, j * 2.9, 4, z, 0.79, 2.35);
      arch(p, j * 2.9, 8.15, z, 0.58, 1.45);
    }
  }
  p.frame.identity();
  p.box(0, 9.98, 0, 21.5, 0.5, 15.1, trim);
  p.box(0, 10.35, 0, 22, 0.32, 15.6, lead);
  p.add(new T.CylinderGeometry(7, 7, 2.4, 16), 1, 11.6, 0, stone);
  for (let i = 0; i < 16; i++) {
    p.frame.makeRotationY((i + 0.5) * Math.PI / 8).setPosition(1, 0, 0);
    arch(p, 0, 11.9, 6.91, 0.47, 0.94);
  }
  p.frame.makeTranslation(1, 0, 0);
  p.add(new T.CylinderGeometry(7.35, 7.1, 0.4, 16), 0, 12.78, 0, lead);
  p.add(new T.SphereGeometry(7.1, 24, 8, 0, Math.PI * 2, 0, halfPi).scale(1, 0.83, 1), 0, 12.9, 0, lead);
  p.add(new T.ConeGeometry(0.35, 2.5, 8), 0, 19.7, 0, gold);
  p.frame.makeTranslation(-9, 0, -5.6);
  p.add(new T.CylinderGeometry(1.08, 1.45, 13, 12), 0, 16, 0, stone);
  p.add(new T.CylinderGeometry(1.95, 1.1, 1.3, 12), 0, 22, 0, trim);
  p.add(new T.CylinderGeometry(1.94, 1.94, 1.1, 12, 1, true), 0, 23.17, 0, stone);
  p.add(new T.CylinderGeometry(0.82, 0.94, 6.5, 12), 0, 25.8, 0, trim);
  p.add(new T.ConeGeometry(1.14, 7.8, 12), 0, 32.9, 0, lead);
  p.add(new T.ConeGeometry(0.18, 2.2, 8), 0, 37, 0, gold);
  return p;
}

function church() {
  const p = new Parts();
  p.box(0, 5.1, 1.3, 13.4, 10.2, 10.8, ochre);
  p.box(0, 0.55, 1.3, 13.7, 1.1, 11.1, stone);
  p.add(new T.CylinderGeometry(2.6, 2.6, 8, 12), 6.6, 4, -1.6, ochre);
  p.add(new T.ConeGeometry(2.9, 1.9, 12), 6.6, 8.94, -1.6, brick);
  for (let i = 0; i < 4; i++) {
    p.frame.makeRotationY(i * halfPi).setPosition(0, 0, 1.3);
    const z = i % 2 ? 6.75 : 5.45;
    for (const x of [-3.6, 0, 3.6]) {
      if (i === 1 && x > 0) continue;
      if (i === 3 && !x) arch(p, 0, 5, z, 1.4);
      else arch(p, x, 7.1, z, 0.95, 4.7);
    }
    for (const x of [-5.1, 5.1]) p.box(x, 5.4, z, 0.46, 8.8, 0.28, stone);
  }
  p.frame.makeTranslation(0, 0, 1.3);
  p.box(0, 10, 0, 14, 0.55, 11.5, trim);
  const gable = new T.Shape().moveTo(-5.4, 0).lineTo(0, 3.1).lineTo(5.4, 0);
  p.add(new T.ExtrudeGeometry(gable, { depth: 13.4, bevelEnabled: false }).rotateY(halfPi),
    -6.7, 10.21, 0, ochre);
  for (const side of [-1, 1]) {
    p.add(new T.BoxGeometry(14.6, 0.32, 6.95).rotateX(side * 0.52), 0, 11.88, side * 2.94, brick);
  }
  p.frame.makeTranslation(-3.4, 0, -6.25);
  p.box(0, 7.6, 0, 4.8, 15.2, 4.8, ochre);
  for (const y of [1, 10, 15.1, 20.5]) p.box(0, y, 0, 5.4, 0.56, 5.4, trim);
  for (let i = 0; i < 4; i++) {
    p.frame.makeRotationY(i * halfPi).setPosition(-3.4, 0, -6.25);
    arch(p, 0, 13, 2.45, 0.72, 1.64);
    p.box(1.87, 17.8, 1.87, 0.94, 5, 0.94, trim);
    p.box(0, 19.88, 1.87, 3.1, 0.8, 0.85, ochre);
  }
  p.add(new T.CylinderGeometry(0.5, 0.98, 1.95, 10), 0, 18.53, 0, 0x93612d);
  p.add(new T.SphereGeometry(0.3, 8, 5), 0, 17.46, 0, gold);
  p.add(new T.ConeGeometry(3.88, 3.6, 4).rotateY(halfPi / 2), 0, 22.56, 0, brick);
  p.box(0, 25, 0, 0.22, 2.55, 0.22, gold);
  p.box(0, 25.42, 0, 0.2, 0.23, 1.54, gold);
  return p;
}

export function addBazaar(scene: T.Scene, night: ReturnType<typeof createEnvironment>['night']) {
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.84 });
  material.emissiveNode = color(0xffb25e).mul(attribute('glow', 'float')).mul(night);
  function place(p: Parts, site: typeof landmarks.mosque, width: number, depth: number) {
    const { low, high } = foundation(site, width, depth);
    const floor = high + 0.1;
    p.frame.identity();
    p.box(0, (low - floor) / 2, 0, width, floor - low, depth, stone);
    p.place(scene, site, material, floor);
  }
  place(mosque(), landmarks.mosque, 22, 16.6);
  place(church(), landmarks.church, 18.8, 18);
}
