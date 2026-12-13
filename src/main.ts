import * as THREE from 'three/webgpu';
import { createDebugPanel } from './debug';
import { applyParams, createKl } from './debug/kl';

const params = new URLSearchParams(location.search);

async function main() {
  const renderer = new THREE.WebGPURenderer({
    antialias: true,
    forceWebGL: params.get('webgl') === '1',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);
  await renderer.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec5e6);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
  camera.position.set(8, 6, 12);
  camera.lookAt(0, 1, 0);

  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x6b6558, 1.2));
  const sun = new THREE.DirectionalLight(0xfff2d6, 2);
  sun.position.set(10, 20, 8);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x8a9179 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({ color: 0xc9b79c }),
  );
  cube.position.y = 1;
  scene.add(cube);

  const view = applyParams(params, camera, sun, scene);
  const debug = params.get('debug') === '1' ? createDebugPanel() : null;
  const isWebGPU = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const backend = isWebGPU ? 'WebGPU' : 'WebGL2';
  debug?.setBackend(backend);
  const kl = createKl(renderer, backend);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  renderer.setAnimationLoop((now: number) => {
    cube.rotation.y = (view.fixed ? 800 : now) * 0.0005;
    renderer.render(scene, camera);
    debug?.tick(now);
    kl.afterRender(now);
  });
}

main().catch((err) => {
  console.error(err);
});
