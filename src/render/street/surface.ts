import * as T from 'three/webgpu';
import { cameraPosition, color, hash, mix, positionWorld, smoothstep } from 'three/tsl';

// Arazi ve karo kırpmasındaki ortak kenarlar ters yönde iki kez gelir.
export function boundary(scene: T.Scene, layer: string) {
  const edges = new Map<string, [T.Vector3, T.Vector3]>();
  scene.traverse(mesh => {
    if (!(mesh instanceof T.Mesh) || mesh.material.name !== layer) return;
    const { index, attributes: { position: p } } = mesh.geometry;
    const points = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i));
    const keys = points.map(v => v.x + ',' + v.z);
    for (let i = 0; i < index.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = index.getX(i+j), b = index.getX(i+(j+1)%3);
        if (!edges.delete(keys[b] + ':' + keys[a])) edges.set(keys[a] + ':' + keys[b], [points[a], points[b]]);
      }
    }
  });
  return edges;
}

export function finishStreets(scene: T.Scene) {
  const sides: number[] = [];
  for (const [a,b] of boundary(scene, 'walk').values()) {
    const c = a.clone(), d = b.clone();
    c.y -= 0.22; d.y -= 0.22;
    for (const v of [a,b,c,b,d,c]) sides.push(v.x,v.y,v.z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(sides, 3));
  g.computeVertexNormals();
  const curb = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x9b9387, side: T.DoubleSide }));
  curb.name = 'curbs';
  curb.receiveShadow = true;
  scene.add(curb);
  const materials = new Map<string,T.Material>();
  scene.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return;
    const name = mesh.material.name;
    if (!['roads','walk','paving','land','paint'].includes(name)) return;
    if (!materials.has(name)) {
      const mat = new T.MeshStandardNodeMaterial({ name, roughness: name === 'roads' ? 0.78 : 0.94, flatShading: true });
      const x = positionWorld.x, z = positionWorld.z;
      const broad = x.mul(0.27).sin().mul(z.mul(0.36).cos()).mul(0.035).add(0.965);
      const base = color(mesh.material.color);
      if (name === 'roads' || name === 'paint') mat.colorNode = base.mul(broad);
      else {
        const size = name === 'paving' ? 0.41 : name === 'walk' ? 0.68 : 1.6;
        const row = z.div(size);
        const col = x.div(size * 1.4).add(row.floor().mod(2).mul(0.5));
        const line = row.fract().min(col.fract());
        const variation = hash(row.floor().add(5000).mul(4096).add(col.floor()).toUint());
        const paver = variation.mul(0.12).add(0.88).mul(smoothstep(0, 0.045, line).mul(0.23).add(0.77));
        const fade = smoothstep(40, 130, positionWorld.sub(cameraPosition).length());
        mat.colorNode = base.mul(mix(paver, 0.93, fade)).mul(broad);
      }
      materials.set(name, mat);
    }
    mesh.material = materials.get(name)!;
  });
}
