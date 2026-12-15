import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Parts } from '../landmarks/parts';
import type { Kind } from './plan';

const iron = 0x354449, cream = 0xe6dac3, red = 0xb43c2b, gold = 0xf0c02e, wood = 0xab7143;

function tree(p: Parts, plane: boolean) {
  const bark = plane ? 0xab9980 : 0x695346;
  const leaves = plane ? [0x426342, 0x527842, 0x72904c] : [0x697e38, 0x89a044, 0xa0b857];
  p.add(new T.CylinderGeometry(0.14, plane ? 0.43 : 0.24, 4, 8), 0, 2, 0, bark);
  for (let i = 0; i < 3; i++) {
    p.frame.makeRotationY(i * 2 * Math.PI / 3);
    const spread = plane ? 1.45 : 0.7;
    p.add(new T.CylinderGeometry(0.07, 0.16, 2.6, 6).rotateZ(plane ? -0.66 : -0.35),
      spread / 2, 3.45, 0, bark);
    const lobe = new T.IcosahedronGeometry(1, 1);
    if (plane) lobe.scale(1.95, 1.75, 2.1);
    else lobe.scale(1.35, 2, 1.45);
    p.add(lobe, spread, 4.75 + 0.35 * i, 0, leaves[i % 2]);
  }
  const crown = new T.IcosahedronGeometry(1, 1);
  if (plane) crown.scale(2.3, 1.8, 2.2);
  else crown.scale(1.6, 2.6, 1.6);
  p.add(crown, 0, plane ? 6.6 : 6.1, 0, leaves[2]);
}

function cart(p: Parts) {
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.34, 0.34]) {
      p.add(new T.TorusGeometry(0.21, 0.035, 4, 12), x, 0.245, z, iron);
      p.box(x, 0.25, z, 0.04, 0.4, 0.04, red);
      p.box(x, 1.45, z, 0.045, 1.15, 0.045, red);
    }
  }
  p.box(0, 0.66, 0, 1.45, 0.62, 0.75, red);
  p.box(0, 0.98, 0, 1.54, 0.06, 0.83, wood);
  p.box(0, 1.93, 0, 1.7, 0.14, 1, red);
  for (let i = -4; i <= 4; i++) p.box(i * 0.19, 2.05, 0, 0.19, 0.12, 1.04, i % 2 ? cream : red);
  for (const x of [-0.32, 0, 0.32]) for (let i = 0; i < 4; i++) {
    p.add(new T.TorusGeometry(0.105, 0.035, 5, 12).rotateX(Math.PI / 2), x, 1.05 + 0.07 * i, 0.12, 0xd98a36);
  }
}

export function model(kind: Kind) {
  const p = new Parts();
  switch (kind) {
    case 'plane': case 'linden': tree(p, kind === 'plane'); break;
    case 'cart': cart(p); break;
    case 'house':
      p.box(0, 0.25, 0, 0.72, 0.5, 0.64, cream);
      const gable = new T.Shape().moveTo(-0.36, 0.5).lineTo(0, 0.7).lineTo(0.36, 0.5);
      p.add(new T.ExtrudeGeometry(gable, { depth: 0.64, bevelEnabled: false }), 0, 0, -0.32, cream);
      for (const s of [-1, 1]) {
        p.add(new T.BoxGeometry(0.54, 0.065, 0.78).rotateZ(-s * 0.5), s * 0.22, 0.59, 0, red);
      }
      p.add(new T.CircleGeometry(0.15, 14), 0, 0.19, 0.321, 0x30251e);
      p.add(new T.CylinderGeometry(0.11, 0.085, 0.07, 12), 0.28, 0.035, 0.48, 0x3d7a80);
      break;
    case 'post':
      p.add(new T.CylinderGeometry(0.095, 0.13, 0.69, 8), 0, 0.345, 0, iron);
      p.add(new T.CylinderGeometry(0.11, 0.11, 0.08, 8), 0, 0.59, 0, cream);
      p.add(new T.SphereGeometry(0.132, 10, 6), 0, 0.76, 0, red);
      break;
    case 'stop':
      for (const x of [-1.65, 1.65]) {
        p.box(x, 1.26, -0.55, 0.11, 2.52, 0.11, iron);
        p.box(x, 0.22, -0.15, 0.11, 0.44, 0.42, iron);
      }
      p.box(0, 1.39, -0.55, 3.24, 1.94, 0.055, 0x537577);
      p.box(0, 0.46, -0.15, 3.5, 0.09, 0.48, wood);
      p.box(0, 2.52, 0, 3.76, 0.17, 1.55, iron);
      p.box(0, 2.5, 0.78, 3.78, 0.12, 0.04, gold);
      p.box(1.02, 1.46, -0.5, 0.72, 1.04, 0.06, cream);
      for (let i = 0; i < 5; i++) p.box(1.02, 1.8 - i * 0.16, -0.46, 0.54, 0.04, 0.02, iron);
      break;
    case 'lamp':
      p.add(new T.CylinderGeometry(0.06, 0.12, 6, 8), 0, 3, 0, iron);
      p.box(0, 5.94, 0.68, 0.13, 0.12, 1.4, iron);
      p.box(0, 5.94, 1.42, 0.49, 0.18, 0.91, iron);
      p.box(0, 5.79, 1.42, 0.45, 0.14, 0.86, cream, 2.2);
      break;
  }
  return mergeGeometries(p.pieces);
}

// Uzak siluette üç ayrı yaprak kümesi ve gövde. Tepe geometrisi 68 üçgen.
export function distantTree() {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, tint: number) {
    const rgb = new T.Color(tint), n = g.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  add(new T.CylinderGeometry(0.16, 0.32, 4, 4, 1, true).translate(0,2,0), 0x8c7152);
  for (const [x,y,z,r,tint] of [[-1,4.7,0,2.38,0x59793e],[1,5.1,0.45,2.32,0x739045],[0,6.4,-0.7,2.22,0x86a451]]) {
    add(new T.IcosahedronGeometry(r,0).translate(x,y,z),tint);
  }
  return mergeGeometries(parts);
}
