import * as T from 'three/webgpu';
import { color, mix, positionWorld, step, uv } from 'three/tsl';
import { landmarks } from '../../../compiler/landmarks';
import { surfaceAt } from '../../terrain';
import { boundary } from '../street/surface';

export function pierZone(v: T.Vector3) {
  return [landmarks.historicPier, landmarks.modernPier].some((site, i) => {
    const x = v.x - site.x, z = v.z - site.z;
    const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
    const u = x*c - z*s, w = x*s + z*c;
    return i ? Math.abs(u) < 18 && Math.abs(w) < 56 :
      u > -23 && u < 17 && w > -21 && w < 28;
  });
}

export function shoreline(scene: T.Scene) {
  const land = boundary(scene, 'land');
  return [...boundary(scene, 'sea').values()].filter(([a,b]) =>
    land.has(`${b.x},${b.z}:${a.x},${a.z}`));
}

export function addShore(scene: T.Scene) {
  const edges = shoreline(scene);
  const stone: number[] = [], paving: number[] = [], rails: number[] = [], coords: number[] = [];
  const posts: T.Matrix4[] = [];
  const normals = new Map<string, T.Vector3>();
  const key = (v: T.Vector3) => v.x + ':' + v.z;
  for (const [a,b] of edges) {
    const normal = new T.Vector3(a.z-b.z, 0, b.x-a.x).normalize();
    for (const v of [a,b]) {
      const k = key(v);
      normals.set(k, (normals.get(k) ?? new T.Vector3()).add(normal));
    }
  }
  function offset(v: T.Vector3, d: number, lift: number) {
    const p = v.clone().addScaledVector(normals.get(key(v))!.clone().normalize(), d);
    p.y = (d ? surfaceAt(p.x,p.z) : 0) + lift;
    return p;
  }
  function quad(dst: number[], a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
    for (const v of [a,b,c,b,d,c]) dst.push(v.x,v.y,v.z);
  }
  let since = 0;
  for (const [a,b] of edges) {
    const length = a.distanceTo(b);
    const pier = [a,b,a.clone().lerp(b,0.5)].some(pierZone);
    const lift = pier ? 0 : 0.19;
    quad(stone,offset(a,0,-1.6),offset(b,0,-1.6),offset(a,0,lift),offset(b,0,lift));
    if (pier) continue;
    quad(stone,offset(a,0,lift),offset(b,0,lift),offset(a,0.6,lift),offset(b,0.6,lift));
    quad(stone,offset(a,0.6,lift),offset(b,0.6,lift),offset(a,0.6,0.07),offset(b,0.6,0.07));
    quad(paving,offset(a,0.6,0.07),offset(b,0.6,0.07),offset(a,3.4,0.07),offset(b,3.4,0.07));
    quad(rails,offset(a,0.24,lift),offset(b,0.24,lift),offset(a,0.24,1.28),offset(b,0.24,1.28));
    const n = Math.max(1, Math.round(length / 0.21));
    coords.push(0,0,n,0,0,1,n,0,n,1,0,1);
    since += length;
    if (since >= 6) {
      since = 0;
      posts.push(new T.Matrix4().makeTranslation(offset(a,0.93,0.46)));
    }
  }
  function add(name: string, points: number[], material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points,3));
    g.computeVertexNormals();
    material.side = T.DoubleSide;
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return g;
  }
  const masonry = new T.MeshStandardNodeMaterial({ flatShading: true });
  const seam = positionWorld.x.add(positionWorld.z).mul(0.7).fract().min(positionWorld.y.mul(2).fract());
  masonry.colorNode = mix(color(0x857865), color(0xd7c5a5), step(0.04,seam));
  add('quay',stone,masonry);
  add('promenade',paving,new T.MeshStandardMaterial({ color: 0xd1bea3 }));
  const fence = new T.MeshStandardNodeMaterial({ color: 0x26373a, alphaTest: 0.5 });
  const bars = step(0.8,uv().x.fract());
  fence.opacityNode = bars.max(step(0.93,uv().y)).max(step(0.065,uv().y.sub(0.17).abs()).oneMinus());
  add('railing',rails,fence).setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  const bollards = new T.InstancedMesh(new T.CylinderGeometry(0.14,0.18,0.78,8),
    new T.MeshStandardMaterial({color:0x45494a}),posts.length);
  posts.forEach((matrix,i) => bollards.setMatrixAt(i,matrix));
  scene.add(bollards);
  return { edges: edges.length, posts: posts.length };
}
