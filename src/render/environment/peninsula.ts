import * as T from 'three/webgpu';
import { color, mix, positionWorldDirection, smoothstep, texture, uniform, vec2 } from 'three/tsl';

// Batı ufkuna ait temsili profil. Kırmızı kanal siluet derinliği, yeşil pencere ışığı.
// Coğrafi bina verisi değildir. Gökyüzü yönünden okunduğu için kamerayla dönmez.
export function profile(seed: number) {
  const width = 2048, height = 192;
  const rgba = new Uint8Array(width * height * 4);
  const span = (x: number, y: number, w: number, h: number, value: number, light = 0) => {
    const x1 = Math.min(width, Math.round(x+w)), y1 = Math.min(height, Math.round(y+h));
    for (let u = Math.max(0, Math.round(x)); u < x1; u++) {
      for (let v = Math.max(0, Math.round(y)); v < y1; v++) {
        const index = 4 * (v * width + u);
        rgba[index] = value;
        rgba[index + 1] = light;
        rgba[index + 3] = 255;
      }
    }
  };
  function dome(x: number, y: number, r: number) {
    span(x-r, y-23, 2*r, 24, 209);
    for (let i = -r; i <= r; i++) span(x+i,y,1,Math.sqrt(r*r-i*i)*0.82+1,209);
    span(x-1,y+r*0.77,2,8,209);
  }
  function complex(x: number, base: number, size: number, towers: number) {
    span(x-size*1.6, 0, size*3.2, base+9, 209);
    for (const side of [-1,1]) {
      dome(x+side*size*1.53,base+6,Math.floor(size/2));
      for (let i = 0; i < 4; i++) dome(x+side*(size*2+i*11),base-7,6);
    }
    dome(x,base+24,size);
    for (const side of [-1,1]) {
      dome(x+side*size,base+13,Math.floor(size*0.68));
      dome(x+side*size*1.55,base+5,Math.floor(size*0.42));
      for (let i = 0; i < towers/2; i++) {
        const u = x + side*(size*1.6+i*17);
        const top = base + size*2.6 - i*8;
        span(u-2,base-11,4,top-base+11,225);
        for (let j = 0; j < 3; j++) span(u-4,top-6-j*10,8,2,225);
        for (let j = 0; j < 17; j++) span(u-2+j/10,top+j,4-j/5,1,225);
      }
    }
  }
  let state = seed ^ 0x415441;
  const pick = (n: number) => Math.floor((state = (Math.imul(state,1664525)+1013904223)>>>0) / 4294967296*n);
  for (const layer of [0,1]) {
    if (layer) {
      complex(691,39,23,6);
      complex(953,48,28,4);
      span(913,32,80,32,209);
      for (let x = 887; x < 1018; x += 24) dome(x,42,9);
      complex(1320,40,20,4);
    }
    for (let x = 0; x < width;) {
      const w = 3 + pick(10);
      const hill = Math.sin(x*0.011 + layer) * 6 + Math.sin(x*0.024)*3;
      const h = (layer ? 24 : 42) + hill + pick(9);
      const value = layer ? 242 : 143;
      span(x,0,w,h,value);
      for (let u = 2; u < w-1; u += 4) {
        if (pick(3)) span(x+u,5+pick(Math.floor(h)-7),2,2,value,150+pick(106));
      }
      x += w;
    }
  }
  const map = new T.DataTexture(rgba,width,height);
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

export function peninsula(seed: number) {
  const direction = positionWorldDirection;
  const uv = vec2(direction.z.negate().mul(0.77).add(0.5), direction.y.mul(7.2).add(0.012));
  const city = texture(profile(seed),uv);
  const west = smoothstep(0.73,0.85,direction.x.negate());
  const visibility = uniform(0), dark = uniform(0);
  const ink = mix(color(0x5e6572),color(0x101d32),dark);
  const windows = color(0xffba64).mul(city.g).mul(dark);
  const opacity = city.r.mul(visibility).mul(west).mul(smoothstep(-0.005,0,direction.y));
  return { tint: ink.add(windows), opacity, visibility, dark };
}
