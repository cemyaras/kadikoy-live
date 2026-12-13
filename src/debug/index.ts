import { getDict } from '../i18n';

export interface DebugPanel {
  setBackend(name: string): void;
  tick(now: number): void;
}

export function createDebugPanel(): DebugPanel {
  const t = getDict().debug;
  const el = document.createElement('div');
  el.id = 'debug-panel';
  el.style.cssText =
    'position:fixed;top:8px;left:8px;padding:4px 8px;background:rgba(0,0,0,.6);' +
    'color:#fff;font:12px monospace;z-index:10;pointer-events:none;white-space:pre';
  document.body.appendChild(el);

  let backend = '-';
  let fps = 0;
  let frames = 0;
  let last = performance.now();
  const render = () => {
    el.textContent = `${t.backend}: ${backend}\n${t.fps}: ${fps}`;
  };
  render();

  return {
    setBackend(name) {
      backend = name;
      render();
    },
    tick(now) {
      frames++;
      if (now - last >= 500) {
        fps = Math.round((frames * 1000) / (now - last));
        frames = 0;
        last = now;
        render();
      }
    },
  };
}
