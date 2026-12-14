import * as THREE from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { createDebugPanel } from './debug';
import { applyParams, createKl } from './debug/kl';
import { createEnvironment } from './render/environment';
import { addApartments } from './render/facade';
import { addBazaar } from './render/landmarks/bazaar';
import { addBull } from './render/landmarks/bull';
import { addPiers } from './render/landmarks/piers';
import { addSea } from './render/sea';
import { addStreet } from './render/street';
import { createSimulation } from './sim/environment';
import { loadTiles } from './tiles';
import { addEnvironmentControls } from './ui/environment';
import { addShell } from './ui/shell';

const params = new URLSearchParams(location.search);
const fixed0 = params.has('cam');

async function main() {
  const ready = fixed0 ? null : addShell();
  const renderer = new THREE.WebGPURenderer({
    antialias: true,
    forceWebGL: params.get('webgl') === '1',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);
  await renderer.init();

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 1, 3000);
  camera.position.set(-570, 760, 260);
  camera.lookAt(0, 0, 0);

  const { seed } = applyParams(params, camera);
  const { state, tick, fixed } = createSimulation(params);
  const environment = createEnvironment(scene, seed);
  environment.update(state);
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
  const debugging = params.get('debug') === '1';
  const debug = !fixed && debugging ? createDebugPanel() : null;
  const isWebGPU = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const backend = isWebGPU ? 'WebGPU' : 'WebGL2';
  debug?.setBackend(backend);
  const kl = createKl(renderer, backend);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  await loadTiles(scene, environment.seaColor);
  addPiers(scene, environment.night);
  const updateSea = addSea(scene, environment);
  addBazaar(scene, environment.night);
  addBull(scene);
  const apartments = addApartments(scene, camera, seed, environment.night);
  controls?.addEventListener('change', apartments.update);
  const updateStreet = addStreet(scene, camera, seed, environment.night);
  controls?.addEventListener('change', updateStreet);
  if (debugging) window.__facade = apartments.counts;
  const sync = fixed ? null : addEnvironmentControls(state);
  if (fixed) updateSea(state.seconds);
  requestAnimationFrame(() => requestAnimationFrame(() => ready?.()));
  renderer.setAnimationLoop((now: number) => {
    if (!fixed) {
      tick(now);
      environment.update(state);
      updateSea(state.seconds);
      sync?.();
    }
    controls?.update();
    renderer.render(scene, camera);
    debug?.tick(now);
    kl.afterRender(now);
  });
}

main().catch((err) => {
  console.error(err);
});
