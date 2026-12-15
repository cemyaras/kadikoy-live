import * as THREE from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { createDebugPanel } from './debug';
import { applyParams, createKl } from './debug/kl';
import { createEnvironment } from './render/environment';
import { addGulls } from './render/birds';
import { addApartments, planFacades } from './render/facade';
import { addBazaar } from './render/landmarks/bazaar';
import { addBull } from './render/landmarks/bull';
import { addPiers } from './render/landmarks/piers';
import { addSea } from './render/sea';
import { addShore } from './render/shore';
import { finishStreets } from './render/street/surface';
import { addStreet } from './render/street';
import { createSimulation } from './sim/environment';
import { heightAt } from './terrain';
import { loadTiles } from './tiles';
import { initLanguage } from './i18n';
import './styles/main.css';
import { addInterface } from './ui/panel';
import { addShell } from './ui/shell';

const params = new URLSearchParams(location.search);
const fixed0 = params.has('cam');

async function main() {
  initLanguage(params);
  const ready = fixed0 ? null : addShell();
  const renderer = new THREE.WebGPURenderer({
    antialias: true,
    forceWebGL: params.get('webgl') === '1',
  });
  const maxRatio = matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Tuvalin varsayılan piksel boyutu mobil yerleşim genişliğini büyütmesin.
  if (fixed0) Object.assign(renderer.domElement.style, { position: 'fixed', inset: '0', width: '100%', height: '100%' });
  else renderer.domElement.classList.add('stage');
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
  // Sabit kameralı çekimlerde (?cam=) kontrol kapalı; görüntü deterministik kalır.
  const controls = fixed ? null : new MapControls(camera, renderer.domElement);
  if (controls) {
    controls.target.set(-179, 0, -58);
    camera.position.set(-502, 365, -268);
    controls.update();
    controls.enableDamping = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 40;
    controls.maxDistance = 1600;
    controls.maxPolarAngle = Math.PI * 0.47;
  }
  const debugging = params.get('debug') === '1';
  const debug = !fixed && debugging ? createDebugPanel() : null;
  const isWebGPU = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const backend = isWebGPU ? 'WebGPU' : 'WebGL2';
  debug?.setBackend(backend);
  const kl = createKl(renderer, backend);

  function resize() {
    const { clientWidth: width, clientHeight: height } = renderer.domElement;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  resize();
  window.addEventListener('resize', resize);

  const tiles = await loadTiles();
  scene.add(tiles.group);
  const fitCamera = () => {
    const p = camera.position;
    if (controls) {
      const target = controls.target;
      const y = heightAt(target.x, target.z);
      p.y += y - target.y;
      target.y = y;
    }
    const ground = heightAt(p.x, p.z);
    p.y = Math.max(p.y, ground + (controls ? 1.5 : 0.15));
    if (controls) camera.lookAt(controls.target);
    camera.near = Math.max(0.1, (p.y - ground) / 100);
    camera.updateProjectionMatrix();
  };
  fitCamera();
  controls?.addEventListener('change', fitCamera);
  const facades = planFacades(scene, environment.night);
  tiles.fitTerrain();
  finishStreets(scene);
  addShore(scene);
  addPiers(scene, environment.night);
  const updateSea = addSea(scene, environment);
  addBazaar(scene, environment.night);
  addBull(scene);
  const apartments = addApartments(scene, camera, seed, environment.night, facades);
  controls?.addEventListener('change', apartments.update);
  const updateStreet = addStreet(scene, camera, seed, environment.night);
  controls?.addEventListener('change', updateStreet);
  if (debugging) window.__facade = apartments.counts;
  const ui = controls ? addInterface(controls, state) : null;
  const updateGulls = addGulls(scene, camera, seed);
  let previous = state.manual, start = state.seconds;
  function updateHarbor() {
    // Elle saat değiştiğinde tarifeyi taşı. Duran saatte de kıyı hareketi sürer.
    if (previous !== state.manual) {
      start = state.seconds;
      previous = state.manual;
    }
    const clock = state.manual === null
      ? state.liveHour * 3600 + (Date.now() % 1000) / 1000
      : state.manual * 3600 + state.seconds - start;
    const ships = updateSea(state.seconds, clock);
    updateGulls(state.seconds, ships, state.conditions.rain, environment.night.value);
  }
  if (fixed) updateHarbor();
  requestAnimationFrame(() => requestAnimationFrame(() => ready?.()));
  renderer.setAnimationLoop((now: number) => {
    if (!fixed) {
      tick(now);
      environment.update(state);
      updateHarbor();
      ui?.update(now);
    }
    if (!ui) controls?.update();
    renderer.render(scene, camera);
    debug?.tick(now);
    kl.afterRender(now);
  });
}

main().catch((err) => {
  console.error(err);
});
