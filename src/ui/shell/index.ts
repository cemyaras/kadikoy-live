import { getDict } from '../../i18n';

const font = 'font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:white';
const chip = 'padding:8px 12px;background:#142939cc;border-radius:10px;pointer-events:none;z-index:5;position:fixed;' +
  'top:max(12px,env(safe-area-inset-top));';

function el(css: string, text = '') {
  const node = document.createElement('div');
  node.style.cssText = css;
  node.textContent = text;
  return node;
}

export function addShell() {
  const t = getDict().shell;
  const loading = el(
    'position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      `gap:16px;background:#0f2231;transition:opacity .5s;${font}`,
  );
  loading.setAttribute('aria-busy', 'true');
  const bar = el('width:160px;height:3px;border-radius:2px;background:#ffffff33;overflow:hidden');
  const fill = el('width:40%;height:100%;background:#7fc4ff;border-radius:2px');
  fill.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(250%)' }], {
    duration: 1200,
    iterations: Infinity,
    easing: 'ease-in-out',
  });
  bar.append(fill);
  loading.append(el('font-size:14px', t.title), bar, el('opacity:.75;letter-spacing:.06em;text-transform:none', t.loading));

  const header = el(`${chip}left:16px;${font}`, t.title);
  const area = el(`${chip}right:16px;${font}`, t.area);
  const touch = matchMedia('(pointer: coarse)').matches;
  const hints = el(
    'position:fixed;top:calc(max(12px,env(safe-area-inset-top)) + 44px);left:16px;z-index:5;pointer-events:none;' +
      'display:flex;gap:12px;font:12px system-ui,sans-serif;color:white;text-shadow:0 1px 3px #000a;transition:opacity .6s',
  );
  for (const text of touch ? [t.drag, t.pinch] : [t.drag, t.scroll]) hints.append(el('', text));
  document.body.append(loading, header, area, hints);

  const fade = () => { hints.style.opacity = '0'; };
  setTimeout(fade, 8000);
  addEventListener('pointerdown', fade, { once: true });

  return () => {
    loading.style.opacity = '0';
    loading.style.pointerEvents = 'none';
    setTimeout(() => loading.remove(), 600);
  };
}
