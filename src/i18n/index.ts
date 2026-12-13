import { en } from './en';
import { tr } from './tr';

export type Lang = 'tr' | 'en';

const dicts = { tr, en };

export function getDict(lang: Lang = navigator.language.startsWith('tr') ? 'tr' : 'en') {
  return dicts[lang];
}
