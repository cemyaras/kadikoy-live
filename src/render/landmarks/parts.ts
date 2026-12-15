import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { landmarks } from '../../../compiler/landmarks';
import { heightAt } from '../../terrain';

type Site = (typeof landmarks)[keyof typeof landmarks];

export function localHeight(site: Site, x: number, z: number) {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
  return heightAt(site.x + c * x + s * z, site.z - s * x + c * z);
}

// Döndürülmüş temelin kenarları ve içi; dairesel kaidede eş merkezli halkalar.
export function foundation(site: Site, width: number, depth?: number) {
  let low = Infinity, high = -Infinity;
  const rows = Math.ceil(depth ?? width / 2), columns = depth ? Math.ceil(width) : 64;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    for (let j = 0; j <= columns; j++) {
      const u = j / columns;
      const x = depth ? (u - 0.5) * width : Math.cos(u * 2 * Math.PI) * width / 2 * t;
      const z = depth ? (t - 0.5) * depth : Math.sin(u * 2 * Math.PI) * width / 2 * t;
      const h = localHeight(site, x, z);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
  }
  return { low: low - 0.04, high };
}

export class Parts {
  pieces: T.BufferGeometry[] = [];
  frame = new T.Matrix4();

  add(g: T.BufferGeometry, x: number, y: number, z: number, tint: number, glow = 0) {
    g.translate(x, y, z).applyMatrix4(this.frame);
    const n = g.getAttribute('position').count;
    const rgb = new T.Color(tint);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('glow', new T.BufferAttribute(new Float32Array(n).fill(glow), 1));
    this.pieces.push(g.index ? g.toNonIndexed() : g);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, glow = 0) {
    this.add(new T.BoxGeometry(w, h, d), x, y, z, tint, glow);
  }

  place(scene: T.Scene, site: Site, material: T.Material, elevation: number) {
    const mesh = new T.Mesh(mergeGeometries(this.pieces), material);
    mesh.name = site.id;
    mesh.position.set(site.x, elevation, site.z);
    mesh.rotation.y = site.yaw;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
}
