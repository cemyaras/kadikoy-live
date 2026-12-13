import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function traffic() {
  const cars = [];
  for (let i = 0; i < 200; i++) {
    const car = new T.BoxGeometry(5, 2, 2);
    const direction = i % 2 ? 1 : -1;
    car.translate((i % 4) * 240 - 360, 1, Math.floor(i / 4) * 16 - 384);
    // Relative morph offsets keep all vehicle transforms on the GPU.
    const offsets = new T.BufferAttribute(new Float32Array(car.attributes.position.count * 3), 3);
    for (let v = 0; v < offsets.count; v++) offsets.setX(v, direction * 100);
    car.morphTargetsRelative = true;
    car.morphAttributes.position = [offsets];
    cars.push(car);
  }
  const mesh = new T.Mesh(mergeGeometries(cars), new T.MeshStandardMaterial({ color: 0xff5522 }));
  mesh.castShadow = true;
  return mesh;
}

export function city() {
  const scene = new T.Scene();
  scene.background = new T.Color(0xb9dafa);
  const camera = new T.OrthographicCamera(-720, 720, 405, -405, 1, 3000);
  camera.position.set(0, 900, 900);
  camera.lookAt(0, 0, 0);

  const sun = new T.DirectionalLight(0xffefd5, 3);
  sun.position.set(450, 1000, 300);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -700, right: 700, top: 700, bottom: -700, far: 2200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.5;
  scene.add(sun, new T.HemisphereLight(0xffffff, 0x777777, 1.4));

  function surface(width: number, depth: number, y: number, color: number) {
    const plane = new T.Mesh(new T.PlaneGeometry(width, depth), new T.MeshStandardMaterial({ color }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    plane.receiveShadow = true;
    scene.add(plane);
  }
  surface(1800, 1400, -1, 0x367c99);
  surface(980, 820, 0, 0x797875);

  const buildings = new T.BatchedMesh(3000, 24, 36, new T.MeshStandardMaterial({ color: 0xead4b6 }));
  const box = buildings.addGeometry(new T.BoxGeometry(11, 1, 10));
  buildings.castShadow = buildings.receiveShadow = true;
  const windows = new T.InstancedMesh(new T.BoxGeometry(1.6, 1.7, 0.3),
    new T.MeshStandardMaterial({ color: 0x334658 }), 50000);
  const matrix = new T.Matrix4();
  let index = 0;
  for (let id = 0; id < 3000; id++) {
    const x = (id % 60) * 16 - 472;
    const z = Math.floor(id / 60) * 16 - 392;
    const height = 16 + (Math.imul(id + 1, 2654435761) >>> 28);
    buildings.setMatrixAt(buildings.addInstance(box), matrix.makeScale(1, height, 1).setPosition(x, height / 2, z));
    const count = id < 2000 ? 17 : 16;
    for (let j = 0; j < count; j++) {
      windows.setMatrixAt(index++, matrix.makeTranslation(
        x + (j % 4) * 2.5 - 3.75, 2 + Math.floor(j / 4) * 3, z + 5));
    }
  }
  const cars = traffic();
  scene.add(buildings, windows, cars);
  return { scene, camera, animate(seconds: number) {
    cars.morphTargetInfluences![0] = Math.sin(seconds * 0.3);
  } };
}
