import * as THREE from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { createDebugPanel } from './debug';
import { applyParams, createKl } from './debug/kl';
import { addApartments } from './render/facade';
import { loadTiles } from './tiles';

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

  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 1, 3000);
  camera.position.set(-570, 760, 260);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x6b6558, 1.2));
  const sun = new THREE.DirectionalLight(0xfff2d6, 2);
  sun.position.set(10, 20, 8);
  scene.add(sun);

  const { seed, fixed } = applyParams(params, camera, sun, scene);
  // Kuşbakışında yol ile zemin arasındaki 6 cm'yi derinlik tamponunda ayır.
  const fitNear = () => {
    camera.near = Math.max(0.1, camera.position.y / 100);
    camera.updateProjectionMatrix();
  };
  fitNear();
  // Sabit kameralı çekimlerde (?cam=) kontrol kapalı; görüntü deterministik kalır.
  const controls = fixed ? null : new MapControls(camera, renderer.domElement);
  if (controls) {
    controls.enableDamping = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 40;
    controls.maxDistance = 1600;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.addEventListener('change', fitNear);
  }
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

  await loadTiles(scene);
  const apartments = addApartments(scene, camera, seed);
  if (debug) console.info(`S3: ${apartments} apartman`);
  renderer.setAnimationLoop((now: number) => {
    controls?.update();
    renderer.render(scene, camera);
    debug?.tick(now);
    kl.afterRender(now);
  });
}

main().catch((err) => {
  console.error(err);
});
