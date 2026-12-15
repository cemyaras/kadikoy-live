import closeIcon from 'lucide-static/icons/x.svg?raw';
import license from 'lucide-static/LICENSE?url';
import { getDict } from '../i18n';
import { action, caption, el, text } from './dom';

export function credits() {
  const dialog = el('dialog', 'glass');
  const header = el('div', 'row');
  const title = el('h2');
  title.id = 'about-title';
  title.append(caption('about'));
  dialog.setAttribute('aria-labelledby', title.id);
  const close = action(closeIcon, 'close');
  close.onclick = () => dialog.close();
  header.append(title, close);
  const intro = el('p');
  intro.append(text(() => getDict().credits.intro));
  dialog.append(header, intro);
  function link(href: string, name: () => string) {
    const a = el('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(text(name));
    dialog.append(a);
  }
  function source(key: keyof ReturnType<typeof getDict>['credits'], url: string) {
    link(url, () => getDict().credits[key]);
  }
  source('osm', 'https://www.openstreetmap.org/copyright');
  source('overture', 'https://docs.overturemaps.org/attribution/');
  source('gba', 'https://doi.org/10.5194/essd-17-6647-2025');
  source('terrain', 'https://doi.org/10.1088/1748-9326/ac4d4f');
  source('dem', 'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM');
  source('transit', 'https://data.ibb.gov.tr/');
  link('https://open-meteo.com/', () => getDict().liveWeather.source);
  const software = el('h3');
  software.append(text(() => getDict().credits.software));
  dialog.append(software);
  source('engine', 'https://threejs.org/');
  source('icons', license);
  source('sans', `${import.meta.env.BASE_URL}fonts/dm-sans-license.txt`);
  source('serif', `${import.meta.env.BASE_URL}fonts/instrument-serif-license.txt`);
  const inspiration = el('h3');
  inspiration.append(text(() => getDict().credits.inspiration));
  dialog.append(inspiration);
  source('indiranagar', 'https://indiranagar-live.vercel.app/');
  source('gemlik', 'https://github.com/cemyaras/gemlik-live');
  return dialog;
}
