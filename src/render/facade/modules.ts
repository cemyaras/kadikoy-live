import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { display, fabrics, type Store } from './shops';

const cream = 0xe6dac3, stone = 0xbdb3a2, slate = 0x6f7a80, white = 0xf4f1e6;
const sea = 0x3d7a80, green = 0x2e5c45, tile = 0xb4553c, ochre = 0xd6a35c;


// Bir aks 3,6 × 3,2 m. +Z sokağa bakar. Düşey renk geçişleri ve çıkma
// altlarındaki gölgeler modül kurulurken lineer uzayda köşelere işlenir.
class Parts {
  pieces: T.BufferGeometry[] = [];

  add(g: T.BufferGeometry, color: number, bottom = 1, top = bottom, glow = 0) {
    const pos = g.getAttribute('position');
    const rgb = new T.Color(color);
    const colors = new Float32Array(pos.count * 3);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) - min.y) / (max.y - min.y || 1);
      const light = T.MathUtils.lerp(bottom, top, t);
      colors.set([rgb.r * light, rgb.g * light, rgb.b * light], 3 * i);
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('glow', new T.BufferAttribute(new Float32Array(pos.count).fill(glow), 1));
    this.pieces.push(g);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, shade = 1) {
    this.add(new T.BoxGeometry(w, h, d).translate(x, y, z), color, shade);
  }

  panel(x: number, y: number, z: number, w: number, h: number, color: number, low = 1, high = low, glow = 0) {
    this.add(new T.PlaneGeometry(w, h).translate(x, y, z), color, low, high, glow);
  }

  finish() {
    return mergeGeometries(this.pieces);
  }
}

function wall(distant: boolean) {
  const p = new Parts();
  p.panel(0, 1.6, 0.025, 3.6, 3.2, 0xffffff, 1, 0.83);
  if (distant) return p.finish();
  p.panel(0, 0.35, 0.03, 2.64, 0.7, 0xffffff, 0.99, 0.55);
  p.box(0, 3.14, 0.055, 3.6, 0.12, 0.11, 0xffffff, 1.12);
  return p.finish();
}

function windowAxis(distant: boolean, glow: number, market = false) {
  const p = new Parts();
  if (market) {
    for (const x of [-0.77, 0.77]) {
      p.panel(x, 1.6, 0.09, 1.24, 2.24, cream);
      p.panel(x, 1.6, 0.14, 1, 2, sea, 0.2, 0.8, glow);
      if (!distant) {
        for (const sign of [-1, 1]) {
          p.panel(x + sign * 0.61, 1.6, 0.18, 0.19, 2.1, 0x704638);
          for (let y = 0.7; y < 2.6; y += 0.2) p.panel(x + sign * 0.61, y, 0.19, 0.19, 0.045, 0x472f24);
        }
        p.panel(x, 2.05, 0.16, 1, 0.07, green);
        p.box(x, 0.49, 0.15, 1.33, 0.13, 0.3, white);
      }
    }
    return p.finish();
  }
  if (distant) {
    p.panel(0, 1.61, 0.13, 2.55, 1.88, white);
    p.panel(0, 1.61, 0.21, 2.4, 1.74, sea, 0.2, 0.85, glow);
    p.panel(0, 1.61, 0.29, 0.09, 1.74, cream);
    return p.finish();
  }
  p.panel(0, 1.59, 0.04, 2.7, 2.02, slate, 0.32);
  p.box(0, 1.61, 0.08, 2.55, 1.88, 0.1, white, 0.84);
  p.panel(0, 1.61, 0.14, 2.4, 1.74, sea, 0.2, 0.85, glow);
  p.panel(-0.88, 1.61, 0.15, 0.6, 1.74, stone, 0.35, 0.68);
  for (const x of [-0.57, 0.57]) p.panel(x, 1.61, 0.16, 0.065, 1.74, white);
  p.panel(0, 2.09, 0.17, 2.4, 0.055, white);
  p.box(0, 0.66, 0.14, 2.68, 0.12, 0.28, cream);
  return p.finish();
}

function balcony(solid: boolean, distant: boolean) {
  const p = new Parts();
  if (distant) {
    p.box(0, 0.53, 0.62, 3.46, 1.06, 1.24, solid ? stone : sea, 0.78);
    p.panel(0, 0.1, 1.3, 3.46, 0.2, cream);
    return p.finish();
  }
  p.box(0, 0.07, 0.62, 3.48, 0.18, 1.24, cream, 0.82);
  p.box(0, 0.19, 1.19, 3.48, 0.09, 0.13, white);
  if (solid) {
    p.box(0, 0.57, 1.17, 3.45, 0.71, 0.12, stone);
    p.panel(0, 0.57, 1.24, 3.22, 0.5, tile, 0.65, 0.9);
  } else {
    p.panel(0, 0.64, 1.17, 3.4, 0.78, sea, 0.42, 1.05);
    for (const x of [-0.56, 0.56]) p.box(x, 0.64, 1.19, 0.05, 0.93, 0.06, slate, 0.6);
  }
  for (const x of [-1.69, 1.69]) {
    p.box(x, 0.58, 0.65, 0.08, 0.86, 1.13, solid ? stone : slate);
    p.box(x, 1.08, 0.65, 0.08, 0.08, 1.13, slate, 0.48);
  }
  p.box(0, 1.08, 1.19, 3.48, 0.08, 0.09, slate, 0.48);
  return p.finish();
}

function shop(kind: Store, distant: boolean) {
  const fabric = fabrics[kind];
  const striped = ['shopFruit','shopFish','shopBakery'].includes(kind);
  const p = new Parts();
  p.box(0, -0.25, 0.06, 3.6, 0.5, 0.14, slate);
  p.panel(0, 1.6, 0.035, 3.6, 3.2, stone, 0.48, 0.9);
  if (distant) {
    p.panel(0, 1.32, 0.15, 3.14, 2.4, sea, 0.42, 0.12, 2);
    p.add(new T.BoxGeometry(3.44, 0.22, 1.34).rotateX(0.32).translate(0, 2.44, 0.78), fabric);
    return p.finish();
  }
  p.box(0, 1.33, 0.08, 3.32, 2.66, 0.12, slate, 0.28);
  p.panel(0, 1.32, 0.15, 3.14, 2.4, sea, 0.42, 0.12, 2);
  p.box(-1.04, 0.13, 0.22, 1.15, 0.16, 0.37, stone);
  p.box(-0.52, 1.31, 0.18, 0.09, 2.48, 0.08, cream, 0.74);
  p.box(-0.71, 1.14, 0.21, 0.05, 0.47, 0.08, white);
  display(p,kind);
  const drop = kind === 'shopFlowers' ? 0.32 : 0.52;
  p.panel(0.54, 2.47 - drop / 2, 0.18, 2.04, drop, slate, 0.82, 0.38);
  for (let y = 2.43; y > 2.47 - drop; y -= 0.14) {
    p.panel(0.54, y, 0.19, 2.04, 0.024, slate, 0.28);
  }
  p.box(0.54, 2.47 - drop, 0.2, 2.05, 0.07, 0.08, slate, 0.33);
  p.box(0, 2.92, 0.15, 3.5, 0.5, 0.3, fabric, 0.74);
  p.box(0, 3.19, 0.2, 3.6, 0.08, 0.4, cream);
  // Sokağa dik, iki yandan okunan küçük emaye tabela.
  p.box(1.52, 3.02, 0.84, 0.06, 0.07, 1.35, 0x39413e);
  p.box(1.52, 2.81, 1.12, 0.065, 0.43, 0.62, fabric);
  for (const side of [-1,1]) {
    const disc = new T.CircleGeometry(0.14,12).rotateY(side * Math.PI/2);
    p.add(disc.translate(1.52 + side*0.04, 2.81, 1.12), cream, 1, 1, 0.45);
  }
  const stripes = striped ? 11 : 1;
  for (let i = 0; i < stripes; i++) {
    const color = i % 2 ? cream : fabric;
    const w = 3.44 / stripes, x = -1.72 + (i + 0.5) * w;
    p.add(new T.BoxGeometry(w, 0.06, 1.34).rotateX(0.32).translate(x, 2.44, 0.78), color);
    p.panel(x, 2.13, 1.43, w, 0.22, color, 0.73, 1);
  }
  return p.finish();
}

function corner(distant: boolean) {
  const p = new Parts();
  p.box(0, 0.5, 0.08, 0.23, 1, 0.19, cream);
  if (distant) return p.finish();
  p.box(0, 0.5, 0.18, 0.12, 1, 0.04, stone);
  p.box(0, 0.07, 0.12, 0.3, 0.14, 0.25, slate);
  p.box(0, 0.99, 0.12, 0.4, 0.025, 0.32, white);
  return p.finish();
}

export function equipment(dish: boolean) {
  const p = new Parts();
  p.box(-0.38, 0.22, 0, 1.66, 0.46, 1.68, slate, 0.64);
  p.add(new T.CylinderGeometry(0.72, 0.72, 1.56, 12).translate(-0.38, 1.23, 0), stone, 0.54, 1);
  for (const y of [0.61, 1.79]) {
    p.add(new T.CylinderGeometry(0.75, 0.75, 0.1, 12).translate(-0.38, y, 0), slate);
  }
  p.add(new T.CylinderGeometry(0.36, 0.76, 0.21, 12).translate(-0.38, 2.11, 0), slate);
  if (!dish) return p.finish();
  p.box(0.87, 1.12, 0, 0.09, 2.25, 0.09, slate, 0.42);
  p.add(new T.SphereGeometry(0.53, 12, 6).scale(1, 1, 0.18).rotateX(-0.61).translate(0.87, 2.17, 0.12), white);
  p.box(0.87, 2.16, 0.46, 0.06, 0.06, 0.74, slate);
  p.box(0.87, 2.21, 0.83, 0.14, 0.16, 0.18, stone);
  return p.finish();
}

export function modules(distant: boolean) {
  const eave = new Parts();
  eave.add(new T.BoxGeometry(3.6, 0.15, 0.86).rotateX(0.49).translate(0, 3.08, 0.32), tile, 0.61, 1);
  if (!distant) eave.box(0, 2.85, 0.71, 3.6, 0.11, 0.12, stone);
  const iron = new Parts(), bay = new Parts(), cooler = new Parts(), loggia = new Parts();
  iron.box(0, 0.08, 0.58, 3.42, 0.16, 1.16, cream);
  iron.panel(0, 1.1, 1.16, 3.42, 0.1, 0x293e40);
  for (let i = -6; i <= 6; i += distant ? 3 : 1) iron.panel(i * 0.27, 0.6, 1.16, 0.05, 1, 0x293e40);
  bay.box(0, 1.52, 0.53, 2.88, 2.7, 1.04, cream);
  bay.panel(0, 1.65, 1.07, 2.62, 1.82, sea, 0.18, 0.78);
  for (const x of [-0.64, 0.64]) bay.panel(x, 1.65, 1.1, 0.085, 1.85, white);
  loggia.panel(0, 1.55, 0.31, 3.32, 2.96, 0x344345);
  loggia.panel(0, 1.64, 0.33, 2, 2.46, sea, 0.7, 0.28);
  for (const x of [-1.63, 1.63]) loggia.box(x, 1.6, 0.55, 0.28, 3.2, 1.1, cream);
  loggia.box(0, 0.45, 1, 3.38, 0.9, 0.2, stone);
  loggia.box(0, 3.1, 0.58, 3.45, 0.2, 1.16, cream);
  cooler.box(0.94, 0.43, 0.37, 0.84, 0.54, 0.51, white);
  if (!distant) cooler.add(new T.CircleGeometry(0.21, 10).translate(0.86, 0.43, 0.64), slate);
  return {
    bay: bay.finish(), iron: iron.finish(), cooler: cooler.finish(), loggia: loggia.finish(),
    wall: wall(distant), window: windowAxis(distant, 0), lit: windowAxis(distant, 1), corner: corner(distant),
    historic: windowAxis(distant, 0, true), historicLit: windowAxis(distant, 1, true), eave: eave.finish(),
    shopBooks: shop('shopBooks',distant), shopBakery: shop('shopBakery',distant),
    shopFruit: shop('shopFruit',distant), shopCafe: shop('shopCafe',distant),
    shopFlowers: shop('shopFlowers',distant), shopFish: shop('shopFish',distant),
    solid: balcony(true, distant), glass: balcony(false, distant),
  };
}
