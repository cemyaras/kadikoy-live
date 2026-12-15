import type { MapControls } from 'three/addons/controls/MapControls.js';
import pointer from 'lucide-static/icons/navigation-2.svg?raw';
import { caption, el, icon, label } from './dom';

export function locator(controls: MapControls, go: (x: number, z: number) => void, touch: boolean) {
  const card = el('div', 'locator glass');
  const map = el('button');
  label(map, 'locator');
  const image = el('img');
  image.alt = '';
  image.draggable = false;
  const arrow = icon(pointer);
  const dot = el('span', 'target');
  const hint = el('div', 'hint');
  hint.append(caption('drag'), ' · ', caption(touch ? 'pinch' : 'scroll'));
  map.append(image, dot, arrow);
  card.append(map, hint);
  const { target, object: camera } = controls;
  image.onload = () => {
    // Derleyicinin 2 m/piksel ölçeğinde yarı genişlik ve yükseklik (m).
    const w = image.naturalWidth, h = image.naturalHeight;
    const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
    function update() {
      const p = camera.position;
      const dx = p.x - target.x, dz = p.z - target.z;
      const left = (x: number) => `${50 + x / w * 50}%`;
      const top = (z: number) => `${50 + z / h * 50}%`;
      dot.style.left = left(target.x);
      dot.style.top = top(target.z);
      // Kamera dışarıdaysa görüş doğrusu ile çerçevenin kesişimini göster.
      const scale = Math.min(1,
        dx ? (Math.sign(dx) * w - target.x) / dx : Infinity,
        dz ? (Math.sign(dz) * h - target.z) / dz : Infinity);
      arrow.style.left = left(clamp(target.x + dx * scale, w));
      arrow.style.top = top(clamp(target.z + dz * scale, h));
      arrow.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-dx, dz)}rad)`;
      arrow.classList.toggle('outside', scale < 1);
    }
    controls.addEventListener('change', update);
    update();
    map.onclick = event => {
      const box = image.getBoundingClientRect();
      if (!event.detail) return go(0, 0);
      go(clamp(((event.clientX - box.left) / box.width * 2 - 1) * w, w),
        clamp(((event.clientY - box.top) / box.height * 2 - 1) * h, h));
    };
    map.onkeydown = event => {
      const { key } = event;
      if (!key.startsWith('Arrow')) return;
      event.preventDefault();
      const dx = key === 'ArrowLeft' ? -40 : key === 'ArrowRight' ? 40 : 0;
      const dz = key === 'ArrowUp' ? -40 : key === 'ArrowDown' ? 40 : 0;
      go(clamp(target.x + dx, w), clamp(target.z + dz, h));
    };
  };
  image.onerror = () => card.replaceChildren(caption('mapError'));
  image.src = import.meta.env.BASE_URL + (import.meta.env.DEV ? 'dist/tiles/' : 'tiles/') + 'minimap.png';
  return card;
}
