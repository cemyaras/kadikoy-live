import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { landmarks } from '../../../compiler/landmarks';

type Site = (typeof landmarks)[keyof typeof landmarks];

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

  place(scene: T.Scene, site: Site, material: T.Material) {
    const mesh = new T.Mesh(mergeGeometries(this.pieces), material);
    mesh.name = site.id;
    mesh.position.set(site.x, 0, site.z);
    mesh.rotation.y = site.yaw;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
}
