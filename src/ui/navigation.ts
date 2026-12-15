import north from 'lucide-static/icons/navigation-2.svg?raw';
import plus from 'lucide-static/icons/plus.svg?raw';
import minus from 'lucide-static/icons/minus.svg?raw';
import reset from 'lucide-static/icons/scan.svg?raw';
import sunset from 'lucide-static/icons/sunset.svg?raw';
import basket from 'lucide-static/icons/shopping-basket.svg?raw';
import ship from 'lucide-static/icons/ship.svg?raw';
import anchor from 'lucide-static/icons/anchor.svg?raw';
import store from 'lucide-static/icons/store.svg?raw';
import landmark from 'lucide-static/icons/landmark.svg?raw';
import signpost from 'lucide-static/icons/signpost.svg?raw';
import map from 'lucide-static/icons/map.svg?raw';
import { MathUtils, Spherical, Vector3 } from 'three/webgpu';
import type { MapControls } from 'three/addons/controls/MapControls.js';
import { bullSite, landmarks } from '../../compiler/landmarks';
import { getDict } from '../i18n';
import { action, el, icon, label, text } from './dom';

const symbols = { horizon: sunset, shops: basket, square: ship, quay: anchor, market: store, mosque: landmark, bull: signpost, overview: map };
const places = [
  { name: 'square', x: -286, z: -32, offset: [-82, 102, 54] },
  { name: 'quay', x: -188, z: -187, offset: [-106, 140, 90] },
  { name: 'market', x: -86, z: 94, offset: [-35, 104, 48] },
  { name: 'mosque', ...landmarks.mosque, offset: [-48, 97, 62] },
  { name: 'bull', ...bullSite, offset: [-45, 84, 42] },
  { name: 'shops', x: -85, z: 84, offset: [-30, 3, 45] },
  { name: 'horizon', x: -340, z: -141, offset: [157, 22, -18] },
  { name: 'overview', x: 0, z: 0, offset: [0, 1120, 255] },
] as const;

export function navigation(controls: MapControls, grid: HTMLElement, close: () => void) {
  const { object: camera, target } = controls;
  const current = () => new Spherical().setFromVector3(camera.position.clone().sub(target));
  const home = current();
  const center = target.clone();
  const buttons: HTMLButtonElement[] = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let animate: ((now: number) => void) | undefined;

  function select(index = -1) {
    buttons.forEach((button, i) => { button.ariaPressed = String(i === index); });
  }
  function fly(x: number, z: number, to: Spherical, duration = 850) {
    const start = performance.now();
    const origin = target.clone(), from = current();
    const angle = to.theta - from.theta;
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    animate = now => {
      const t = reduced.matches ? 1 : MathUtils.smoothstep(now - start, 0, duration);
      target.x = MathUtils.lerp(origin.x, x, t);
      target.z = MathUtils.lerp(origin.z, z, t);
      camera.position.setFromSphericalCoords(
        MathUtils.lerp(from.radius, to.radius, t), MathUtils.lerp(from.phi, to.phi, t), from.theta + turn * t,
      ).add(target);
      if (t === 1) animate = undefined;
    };
  }
  const cancel = () => { animate = undefined; select(); };
  controls.addEventListener('start', cancel);
  const canvas = controls.domElement as HTMLElement;
  canvas.tabIndex = 0;
  label(canvas, 'scene');
  canvas.addEventListener('keydown', event => { if ((event as KeyboardEvent).key.startsWith('Arrow')) cancel(); });
  controls.listenToKeyEvents(canvas);
  for (const [i, place] of places.entries()) {
    const button = el('button');
    button.ariaPressed = 'false';
    button.append(icon(symbols[place.name]), text(() => getDict().places[place.name]));
    button.onclick = () => {
      select(i);
      fly(place.x, place.z, new Spherical().setFromVector3(new Vector3(...place.offset)));
      close();
    };
    grid.append(button);
    buttons.push(button);
  }
  const tools = el('div', 'tools glass');
  const orient = action(north, 'north');
  const closer = action(plus, 'closer');
  const farther = action(minus, 'farther');
  const restore = action(reset, 'reset');
  tools.append(orient, closer, farther, restore);
  const compass = orient.querySelector('i')!;
  function rotateCompass() {
    compass.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`;
  }
  controls.addEventListener('change', rotateCompass);
  rotateCompass();
  function zoom(factor: number) {
    const view = current();
    view.radius = MathUtils.clamp(view.radius * factor, controls.minDistance, controls.maxDistance);
    fly(target.x, target.z, view, 260);
  }
  closer.onclick = () => zoom(0.7);
  farther.onclick = () => zoom(1 / 0.7);
  orient.onclick = () => {
    const view = current();
    view.theta = 0;
    fly(target.x, target.z, view, 500);
  };
  restore.onclick = () => { select(); fly(center.x, center.z, home); };
  return {
    tools,
    update(now: number) {
      // İlk uçuş karesinde önceki hareketin MapControls sönümünü tüket.
      controls.enableDamping = !animate;
      animate?.(now);
      controls.update();
      controls.enableDamping = true;
    },
    go(x: number, z: number) {
      select();
      const view = current();
      view.radius = Math.min(view.radius, 240);
      fly(x, z, view);
    },
  };
}
