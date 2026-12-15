import { getDict, onLanguage } from '../i18n';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

export function text(label: () => string) {
  const span = el('span');
  onLanguage(() => { span.textContent = label(); });
  return span;
}

export type Label = keyof ReturnType<typeof getDict>['shell'];
export const caption = (key: Label) => text(() => getDict().shell[key]);

export function label(node: HTMLElement, key: Label) {
  onLanguage(() => { node.ariaLabel = getDict().shell[key]; });
}

export function icon(svg: string) {
  const node = el('i');
  node.ariaHidden = 'true';
  node.innerHTML = svg;
  return node;
}

export function action(svg: string, key: Label, visible = false) {
  const button = el('button');
  button.append(icon(svg));
  if (visible) button.append(caption(key));
  else onLanguage(() => { button.ariaLabel = button.title = getDict().shell[key]; });
  return button;
}
