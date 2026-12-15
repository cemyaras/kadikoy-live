import type { MapControls } from 'three/addons/controls/MapControls.js';
import menuIcon from 'lucide-static/icons/sliders-horizontal.svg?raw';
import closeIcon from 'lucide-static/icons/x.svg?raw';
import infoIcon from 'lucide-static/icons/info.svg?raw';
import { getDict, onLanguage, setLanguage, type Lang } from '../i18n';
import type { EnvironmentState } from '../sim/environment';
import version from '../../package.json';
import { credits } from './credits';
import { caption, el, icon, label, text } from './dom';
import { addEnvironmentControls } from './environment';
import { locator } from './locator';
import { navigation } from './navigation';

declare global {
  interface Window {
    __view?: () => { x: number; z: number; radius: number };
  }
}

function section(sidebar: HTMLElement, title: () => string) {
  const node = el('section');
  const heading = el('h2');
  heading.append(text(title));
  node.append(heading);
  sidebar.append(node);
  return node;
}

function guide(sidebar: HTMLElement, touch: boolean) {
  const details = el('details', 'guide');
  const summary = el('summary');
  summary.append(caption('guide'));
  const rows: [() => string, () => string][] = touch
    ? [[() => getDict().shell.pan, () => getDict().shell.drag],
      [() => getDict().shell.zoom, () => getDict().shell.pinch],
      [() => getDict().shell.orbit, () => getDict().shell.rotate]]
    : [[() => getDict().shell.pan, () => getDict().shell.drag],
      [() => getDict().shell.orbit, () => getDict().shell.right],
      [() => getDict().shell.zoom, () => getDict().shell.scroll],
      [() => getDict().shell.keys, () => getDict().shell.arrows]];
  const list = el('dl');
  for (const [name, how] of rows) {
    const term = el('dt');
    const description = el('dd');
    term.append(text(name));
    description.append(text(how));
    list.append(term, description);
  }
  details.append(summary, list);
  sidebar.append(details);
}

function languages(sidebar: HTMLElement) {
  const node = section(sidebar, () => getDict().shell.language);
  const row = el('div', 'grid lang');
  row.role = 'group';
  const buttons = (['tr', 'en'] as const).map((lang: Lang) => {
    const button = el('button');
    button.lang = lang;
    button.append(caption(lang));
    button.onclick = () => setLanguage(lang);
    row.append(button);
    return { lang, button };
  });
  onLanguage(() => {
    const current = document.documentElement.lang;
    for (const { lang, button } of buttons) button.ariaPressed = String(lang === current);
  });
  node.append(row);
}

export function addInterface(controls: MapControls, state: EnvironmentState) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const sidebar = el('aside', 'sidebar glass');
  sidebar.id = 'sidebar';
  const menu = el('button', 'menu glass');
  menu.setAttribute('aria-controls', sidebar.id);
  menu.append(icon(menuIcon), caption('controls'));
  const toggle = (open: boolean) => {
    sidebar.classList.toggle('open', open);
    menu.ariaExpanded = String(open);
  };
  toggle(false);
  menu.onclick = () => toggle(!sidebar.classList.contains('open'));
  const close = el('button', 'close');
  close.append(icon(closeIcon));
  label(close, 'close');
  close.onclick = () => toggle(false);
  sidebar.append(close);

  const places = section(sidebar, () => getDict().shell.places);
  const grid = el('div', 'grid places');
  places.append(grid);
  const nav = navigation(controls, grid, () => toggle(false));
  const sync = addEnvironmentControls(sidebar, state);
  languages(sidebar);
  guide(sidebar, touch);

  const about = credits();
  const info = el('button', 'about');
  info.append(icon(infoIcon), caption('about'));
  info.onclick = () => about.showModal();
  sidebar.append(info);

  const footer = el('footer', 'glass');
  const sources = el('button');
  sources.append(caption('sources'));
  sources.onclick = () => about.showModal();
  footer.append(
    text(() => `${getDict().shell.area} · ${getDict().shell.coverage}`), sources,
    text(() => `v${version.version}`),
  );
  document.body.append(sidebar, menu, nav.tools, locator(controls, nav.go, touch), footer, about);
  addEventListener('keydown', event => { if (event.key === 'Escape') toggle(false); });
  if (new URLSearchParams(location.search).get('debug') === '1') {
    window.__view = () => ({
      x: controls.target.x, z: controls.target.z, radius: controls.object.position.distanceTo(controls.target),
    });
  }
  return {
    update(now: number) {
      nav.update(now);
      sync(now);
    },
  };
}
