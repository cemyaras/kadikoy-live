import menuIcon from 'lucide-static/icons/sliders-horizontal.svg?raw';
import closeIcon from 'lucide-static/icons/x.svg?raw';
import infoIcon from 'lucide-static/icons/info.svg?raw';
import pin from 'lucide-static/icons/map-pin.svg?raw';
import pointer from 'lucide-static/icons/mouse-pointer-2.svg?raw';
import chevron from 'lucide-static/icons/chevron-down.svg?raw';
import type { MapControls } from 'three/addons/controls/MapControls.js';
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

function placeSection(sidebar: HTMLElement, close: HTMLButtonElement) {
  const node = el('section');
  const heading = el('h2');
  heading.append(icon(pin), caption('places'));
  const header = el('div', 'row');
  header.append(heading, languages(), close);
  node.append(header);
  sidebar.append(node);
  return node;
}

function guide(sidebar: HTMLElement, touch: boolean) {
  const details = el('details', 'guide');
  const summary = el('summary');
  summary.append(icon(pointer), caption('guide'), icon(chevron));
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

function languages() {
  const row = el('div', 'grid lang');
  row.role = 'group';
  label(row, 'language');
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
  return row;
}

export function addInterface(controls: MapControls, state: EnvironmentState) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const sidebar = el('aside', 'sidebar glass');
  sidebar.id = 'sidebar';
  const menu = el('button', 'menu glass');
  menu.setAttribute('aria-controls', sidebar.id);
  menu.append(icon(menuIcon), caption('controls'));
  const mobile = matchMedia('(max-width: 760px)');
  const toggle = (open: boolean) => {
    sidebar.classList.toggle('open', open);
    menu.ariaExpanded = String(open);
    if (mobile.matches) {
      if (open) close.focus();
      else if (sidebar.contains(document.activeElement)) menu.focus();
    }
  };
  menu.ariaExpanded = 'false';
  mobile.addEventListener('change', () => toggle(false));
  menu.onclick = () => toggle(!sidebar.classList.contains('open'));
  const close = el('button', 'close');
  close.append(icon(closeIcon));
  label(close, 'close');
  close.onclick = () => toggle(false);

  const places = placeSection(sidebar, close);
  const grid = el('div', 'grid places');
  places.append(grid);
  const nav = navigation(controls, grid, () => toggle(false));
  const sync = addEnvironmentControls(sidebar, state);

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
    icon(pin), text(() => `${getDict().shell.area} · ${getDict().shell.coverage}`), sources,
    text(() => `v${version.version}`),
  );
  document.body.append(menu, sidebar, nav.tools, locator(controls, nav.go, touch), footer, about);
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
