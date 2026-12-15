import * as T from 'three/webgpu';
import { attribute, positionLocal, sin, uniform, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Fleet } from '../../sim/ferry';
import { flight, flock, maximum, visibleCount } from './flight';

function model(far: boolean) {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, tint: number, wing = false) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute('uv');
    const p = geo.getAttribute('position'), rgb = new T.Color(tint);
    const colors = new Float32Array(p.count * 3), weights = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      rgb.toArray(colors, i * 3);
      weights[i] = wing ? Math.abs(p.getX(i)) : 0;
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.setAttribute('wing', new T.BufferAttribute(weights, 1));
    parts.push(geo);
  }
  for (const sign of [-1, 1]) {
    const panel = (coords: number[], tint: number) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(coords,3));
      g.computeVertexNormals();
      add(g, tint, true);
    };
    const tip = sign * (far ? 1 : 0.78);
    const inner = [0,0,-0.18, sign*0.39,0.16,0.12, 0,0,0.15];
    panel([...inner, 0,0,-0.18, tip,0.03,-0.13, sign*0.39,0.16,0.12],0xf7f5e9);
    if (!far) panel([tip,0.03,-0.13, sign*0.39,0.16,0.12, sign*0.72,0.07,-0.03],0x39454c);
  }
  if (!far) {
    add(new T.IcosahedronGeometry(1,0).scale(0.11,0.12,0.34),0xfffdf6);
    add(new T.IcosahedronGeometry(0.12,0).translate(0,0.1,0.24),0xffffff);
    add(new T.ConeGeometry(0.04,0.15,5).rotateX(Math.PI/2).translate(0,0.1,0.39),0xe5a33a);
  }
  return mergeGeometries(parts);
}

export function addGulls(scene: T.Scene, camera: T.Camera, seed: number) {
  const birds = flock(seed);
  const time = uniform(0);
  const pools = [false,true].map(far => {
    const g = model(far);
    const motion = new T.InstancedBufferAttribute(new Float32Array(maximum * 2),2);
    g.setAttribute('motion',motion);
    const mat = new T.MeshStandardNodeMaterial({ vertexColors: true, side:T.DoubleSide, roughness: 0.86 });
    const state = attribute('motion','vec2');
    const weight = attribute('wing','float');
    const flap = sin(time.mul(13.4).add(state.x)).mul(0.49).mul(state.y);
    mat.positionNode = positionLocal.add(vec3(0, weight.mul(flap), 0));
    const mesh = new T.InstancedMesh(g,mat,maximum);
    mesh.frustumCulled = false;
    mesh.name = far ? 'gulls-far' : 'gulls';
    scene.add(mesh);
    return {mesh,motion};
  });
  const transform = new T.Matrix4();
  return (seconds: number, ships: Fleet, rain: number, night: number) => {
    time.value = seconds;
    for (const {mesh} of pools) mesh.count = 0;
    const count = visibleCount(night);
    for (let i = 0; i < count; i++) {
      const bird = birds[i];
      const {position, perch} = flight(bird,seconds,ships,rain);
      const velocity = flight(bird,seconds + 0.08,ships,rain).position.sub(position);
      const yaw = perch > 0.99 ? bird.offset : Math.atan2(velocity.x,velocity.z);
      const {mesh,motion} = pools[position.distanceToSquared(camera.position) < 145**2 ? 0 : 1];
      transform.makeRotationY(yaw).setPosition(position);
      if (perch > 0) transform.scale(new T.Vector3(1 - perch * 0.82,1,1));
      motion.setXY(mesh.count, bird.offset, (1 - perch) * Math.max(0, Math.cos(seconds*1.7 + bird.offset)));
      mesh.setMatrixAt(mesh.count++,transform);
    }
    for (const {mesh,motion} of pools) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = motion.needsUpdate = true;
    }
  };
}
