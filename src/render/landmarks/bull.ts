import * as T from 'three/webgpu';
import { bullSite } from '../../../compiler/landmarks';
import { foundation, Parts } from './parts';

const bronze = 0x95633f, dark = 0x503e31, polish = 0xc28a50, patina = 0x52695b;
type Point = [number, number, number];

function statue() {
  const p = new Parts();
  function oval(x: number, y: number, z: number, w: number, h: number, d: number, angle = 0, tint = bronze) {
    p.add(new T.SphereGeometry(1, 10, 7).scale(w, h, d).rotateZ(angle), x, y, z, tint);
  }
  function limb(a: Point, b: Point, r: number, end: number, tint = bronze) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid = new T.Vector3(...a).addScaledVector(v, 0.5);
    const g = new T.CylinderGeometry(end, r, v.length(), 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
    p.add(g, mid.x, mid.y, mid.z, tint);
  }
  p.frame.makeTranslation(0, 0.34, 0);
  oval(0.17, 1.25, 0, 1.24, 0.58, 0.5, -0.04);
  oval(-0.66, 1.48, 0, 0.73, 0.66, 0.57, 0.33);
  oval(-1.12, 1.3, 0, 0.72, 0.48, 0.43, 0.63);
  oval(-1.59, 1.03, 0, 0.55, 0.34, 0.32, 0.93);
  oval(-1.87, 0.69, 0, 0.24, 0.18, 0.28, 0.55, dark);
  for (const s of [-1, 1]) {
    oval(-1.43, 1.33, s * 0.36, 0.17, 0.08, 0.21, 0.42, dark);
    oval(-1.68, 1.1, s * 0.304, 0.067, 0.046, 0.035, -0.2, polish);
    oval(-1.99, 0.71, s * 0.195, 0.06, 0.042, 0.034, 0.6, patina);
    const bend: Point = [-1.76, 1.32, s * 0.64], tip: Point = [-2.02, 1.47, s * 0.84];
    limb([-1.55, 1.33, s * 0.2], bend, 0.145, 0.1);
    limb(bend, tip, 0.104, 0.06, polish);
    limb(tip, [-2.17, 1.76, s * 0.79], 0.063, 0, polish);
    oval(-0.66, 1.24, s * 0.35, 0.4, 0.6, 0.25, -0.18);
    oval(1.01, 1.22, s * 0.29, 0.48, 0.59, 0.29, -0.46);
    for (const front of [false, true]) {
      const x = front ? -0.7 : 1, stride = s * (front ? 0.34 : -0.28);
      const knee: Point = [x + stride / 2 + (front ? 0 : 0.26), 0.55, s * 0.4];
      const foot: Point = [x + stride, 0.13, s * 0.46];
      limb([x, 1.19, s * 0.36], knee, 0.23, 0.118);
      oval(...knee, 0.134, 0.15, 0.128, 0, dark);
      limb(knee, foot, 0.12, 0.082, dark);
      limb([foot[0] - 0.045, 0, foot[2]], foot, 0.145, 0.092, patina);
    }
  }
  limb([1.22, 1.55, 0], [1.64, 1.39, 0.09], 0.084, 0.055);
  limb([1.64, 1.39, 0.09], [1.74, 0.85, 0.3], 0.056, 0.043);
  limb([1.74, 0.85, 0.3], [1.96, 0.6, 0.42], 0.046, 0.092, dark);
  return p;
}

// Şaşırtmalı çakıl örgüsü ve sekiz yapraklı göbek; mip seviyeleri uzakta deseni süzer.
function mosaic() {
  const size = 1024, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 6) {
    for (let x = y % 12 ? -4 : 0; x < size; x += 8) {
      const u = x + 4 - size / 2, v = y + 3 - size / 2;
      const r = Math.hypot(u, v) / (size / 2);
      const petal = 0.55 + 0.17 * Math.cos(8 * Math.atan2(v, u));
      const black = r > 0.81 ? Math.cos(96 * r) > 0 : Math.abs(r - petal) < 0.055 || r < 0.32;
      const value = (black ? 44 : 217) + 18 * Math.sin(u * 3 + v * 7);
      for (let j = 0; j < 6 && y + j < size; j++) {
        for (let i = Math.max(0, -x); i < 8 && x + i < size; i++) {
          const tone = ((i - 3.5) / 8) ** 2 + ((j - 2.5) / 6) ** 2 > 0.24 ? 97 : value;
          const k = ((y + j) * size + x + i) * 4;
          pixels[k] = tone + 5;
          pixels[k + 1] = tone;
          pixels[k + 2] = tone - 6;
          pixels[k + 3] = 255;
        }
      }
    }
  }
  const map = new T.DataTexture(pixels, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function addBull(scene: T.Scene) {
  const base = new Parts();
  const { low, high } = foundation(bullSite, 12.76);
  const depth = high + 0.17 - low;
  base.add(new T.CylinderGeometry(6.35, 6.38, depth, 64, 1, true), 0, 0.17 - depth / 2, 0, 0x817a6f);
  base.add(new T.RingGeometry(6.24, 6.35, 64).rotateX(-Math.PI / 2), 0, 0.17, 0, 0x817a6f);
  base.box(0, 0.25, 0, 4.55, 0.18, 1.65, 0x434341);
  const plinth = base.place(scene, bullSite, new T.MeshStandardMaterial({ vertexColors: true }), high);
  const disk = new T.Mesh(new T.CircleGeometry(6.24, 64), new T.MeshStandardMaterial({ map: mosaic() }));
  disk.rotation.x = -Math.PI / 2;
  disk.position.y = 0.17;
  disk.receiveShadow = true;
  plinth.add(disk);
  statue().place(scene, bullSite, new T.MeshStandardMaterial({
    vertexColors: true, metalness: 0.38, roughness: 0.47, flatShading: true,
  }), high);
}
