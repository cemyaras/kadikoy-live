import * as T from 'three/webgpu';
import { tr } from '../../i18n/tr';
import { Pool } from './pool';

export const storefronts = ['shopBooks', 'shopFish', 'shopFlowers', 'shopBakery', 'shopCafe', 'shopFruit'] as const;
export type Store = typeof storefronts[number];
export const fabrics: Record<Store, number> = {
  shopBooks: 0x864336, shopFish: 0x285273, shopFlowers: 0x96506b,
  shopBakery: 0xd28b36, shopCafe: 0x2e5c45, shopFruit: 0x9f3428,
};

interface Parts {
  add(g: T.BufferGeometry, color: number, bottom?: number, top?: number, glow?: number): void;
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, shade?: number): void;
  panel(x: number, y: number, z: number, w: number, h: number, color: number, low?: number, high?: number, glow?: number): void;
}

const wood = 0x885434, cream = 0xf6e3bc, brass = 0xce994b;
export function display(p: Parts, kind: Store) {
  const fabric = fabrics[kind];
  p.panel(0.54, 1.08, 0.164, 1.96, 1.69, kind === 'shopFish' ? 0x73959b : 0x976342, 0.32, 0.85);
  p.panel(0.54, 1.79, 0.18, 1.8, 0.05, 0xffdca3, 1, 1, 0.9);
  p.box(0.54, 0.37, 0.26, 2, 0.54, 0.26, wood);
  if (kind === 'shopBooks' || kind === 'shopBakery') {
    for (const y of [0.67,1.04,1.41]) {
      p.box(0.54,y,0.24,1.97,0.055,0.18,wood);
      if (kind === 'shopBooks') {
        const covers = [0x324855,0xb96645,0xd5a640,0x537367,cream];
        for (let i=0; i<15; i++) {
          const h = 0.17 + ((i*7 + Math.round(y*10)) % 5)*0.03;
          p.panel(i*0.127-0.35,y+0.035+h/2,0.23,0.108,h,covers[i%5],0.55,1.15);
        }
      } else for (let i=0; i<4; i++) {
        p.add(new T.SphereGeometry(1,7,4).scale(0.195,0.11,0.095)
          .translate(-0.16+i*0.46, y+0.13,0.27), i%2 ? 0xd79545 : 0xecc17b,0.58,1.12);
      }
    }
    p.box(0.52,1.05,0.4,0.044,1.7,0.06,cream);
    return;
  }
  if (kind === 'shopCafe') {
    p.panel(0.52,1.08,0.18,1.96,1.3,0x253e39);
    p.box(0.55,0.77,0.42,2.15,0.13,0.71,wood);
    for (const x of [0,0.96]) {
      p.box(x,1.67,0.36,0.018,0.83,0.018,wood);
      p.add(new T.CylinderGeometry(0.065,0.18,0.16,8).translate(x,1.33,0.36),brass,1,1,0.7);
      p.add(new T.CylinderGeometry(0.095,0.065,0.13,8).translate(x,0.91,0.54),cream);
      p.add(new T.CylinderGeometry(0.22,0.22,0.09,10).translate(x,0.6,1.02),fabric);
      for (const dx of [-0.13,0.13]) p.box(x+dx,0.27,1.02,0.052,0.6,0.12,wood);
    }
    return;
  }
  if (kind === 'shopFlowers') {
    for (let i=0; i<5; i++) {
      const x = i*0.46-0.39, y = i%2 ? 0.62 : 0, z = i%2 ? 0.37 : 0.79;
      p.add(new T.CylinderGeometry(0.2,0.125,0.37,8).translate(x,y+0.185,z),0xbc6a4c,0.6,1);
      for (const side of [-1,1]) {
        p.box(x+side*0.08,y+0.53,z,0.075,0.45,0.07,0x436337);
        p.add(new T.SphereGeometry(0.146,6,4).translate(x+side*0.1,y+0.73+side*0.08,z),
          [0xf9b13f,0xb33145,cream,0xe37999,0xa96184][i],0.6,1.1);
      }
    }
    return;
  }
  const fish = kind === 'shopFish';
  p.box(0.54,0.45,0.72,2.06,0.42,0.93,fish ? 0x436580 : wood);
  for (let i=0; i<3; i++) {
    const x = -0.14+i*0.68;
    p.box(x,0.68,0.72,0.65,0.15,0.93,fish ? 0xc5d7d6 : 0xc8975c);
    for (let j=0; j<3; j++) {
      const produce = new T.SphereGeometry(1,6,4);
      if (fish) produce.scale(0.26,0.074,0.105);
      else produce.scale(0.19,0.16,0.17);
      p.add(produce.translate(x,0.84,0.42+j*0.29),fish ? 0x819aa6 : [0xc63d25,0xe7a72b,0x82a044][i],0.6,1.12);
    }
    p.box(x,0.56,1.2,0.24,0.15,0.02,cream);
  }
}

// Fiziksel tabelalar yerel dilde kalır. Her tür için tek doku ve paylaşılan düzlem.
export function shopSigns(scene: T.Scene, capacity: number) {
  const pools = new Map<Store, Pool>();
  if (typeof document === 'undefined') return pools;
  for (const kind of storefronts) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 80;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = new T.Color(fabrics[kind]).getStyle();
    ctx.fillRect(0,0,512,80);
    ctx.strokeStyle = ctx.fillStyle = '#fff1ce';
    ctx.lineWidth = 2;
    ctx.strokeRect(6,6,500,68);
    ctx.font = 'bold 49px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(tr.storefronts[kind],256,57,460);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const panel = new T.PlaneGeometry(3.38,0.47).translate(0,2.94,0.34);
    const material = new T.MeshBasicNodeMaterial({ map });
    pools.set(kind, new Pool(scene, material, panel, capacity));
  }
  return pools;
}
