import { getDict } from '../../i18n';
import { el } from '../dom';

export function addShell() {
  const loading = el('div', 'loading');
  loading.ariaBusy = 'true';
  loading.textContent = getDict().shell.loading;
  document.body.append(loading);
  return () => loading.remove();
}
