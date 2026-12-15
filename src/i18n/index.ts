import { en } from './en';
import { tr } from './tr';

export type Lang = 'tr' | 'en';

const dicts = { tr, en };
let language: Lang = 'tr';
const listeners: (() => void)[] = [];

export function getDict(lang: Lang = language) {
  return dicts[lang];
}

export function onLanguage(update: () => void) {
  listeners.push(update);
  update();
}

export function setLanguage(lang: Lang, updateUrl = true) {
  language = lang;
  document.documentElement.lang = lang;
  document.title = getDict().app.title;
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
  }
  try {
    localStorage.setItem('lang', lang);
  } catch (error) {
    console.warn(error);
  }
  for (const update of listeners) update();
}

export function initLanguage(params: URLSearchParams) {
  let lang = params.get('lang');
  if (lang !== 'tr' && lang !== 'en') {
    try {
      lang = localStorage.getItem('lang');
    } catch (error) {
      console.warn(error);
    }
  }
  setLanguage(lang === 'tr' || lang === 'en' ? lang : navigator.language.startsWith('tr') ? 'tr' : 'en', false);
}
