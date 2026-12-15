import type { tr } from './tr';

type Dict = { [K in keyof typeof tr]: { [P in keyof (typeof tr)[K]]: string } };

export const en: Dict = {
  app: { title: 'Kadıköy Live' },
  shell: {
    loading: 'Preparing city model…', controls: 'Controls', close: 'Close',
    places: 'Places', language: 'Language', tr: 'TR', en: 'EN', area: 'Kadıköy, Istanbul', coverage: '0.44 km²',
    scene: '3D city. Use arrow keys to pan, Shift and arrows to rotate.',
    north: 'Face north', closer: 'Zoom in', farther: 'Zoom out', reset: 'Reset view',
    locator: 'Mini map. Click to travel or use arrow keys to pan.', mapError: 'Map unavailable',
    guide: 'Navigation guide', pan: 'Pan', orbit: 'Orbit', zoom: 'Zoom',
    drag: 'Drag', right: 'Right-drag', rotate: 'Twist with two fingers',
    scroll: 'Scroll', pinch: 'Pinch', keys: 'Keyboard', arrows: 'Arrows / Shift + arrows',
    about: 'About and credits', sources: 'Sources',
  },
  storefronts: {
    shopBooks: 'BOOKS', shopFish: 'FISH', shopFlowers: 'FLOWERS',
    shopBakery: 'BAKERY', shopCafe: 'COFFEE', shopFruit: 'PRODUCE',
  },
  places: {
    shops: 'Market street', horizon: 'Peninsula',
    square: 'Pier Square', quay: 'Waterfront', market: 'Bazaar', mosque: 'Osmanağa',
    bull: 'Bull & Altıyol', overview: 'Bird’s-eye view',
  },
  credits: {
    intro: 'An open-source, non-commercial 3D simulation of Kadıköy from the piers to Altıyol, built with real geographic data.',
    osm: '© OpenStreetMap contributors · Map and derived data — ODbL',
    overture: 'Overture Maps · Building footprints including Microsoft ML — ODbL / CDLA-Permissive-2.0',
    gba: 'GlobalBuildingAtlas · Building heights (not used) — CC BY-NC 4.0',
    terrain: 'FABDEM V1-2 · Separate terrain layer — CC BY-NC-SA 4.0',
    dem: 'Copernicus DEM GLO-30 · FABDEM source © DLR 2010–2014, Airbus 2014–2018',
    transit: 'Istanbul Open Data · Transit schedules (GTFS)', software: 'Software and fonts',
    engine: 'three.js · MIT', icons: 'Lucide / Feather · ISC / MIT', sans: 'DM Sans · OFL 1.1',
    serif: 'Instrument Serif · OFL 1.1', inspiration: 'Inspiration', gemlik: 'Gemlik Live', indiranagar: 'Indiranagar Live',
  },
  debug: { backend: 'Backend', fps: 'FPS' },
  environment: {
    live: 'Istanbul time', time: 'Time', weather: 'Weather', manual: 'Manual',
    play: 'Play day cycle', pause: 'Pause day cycle', slider: 'Time of day',
  },
  liveWeather: {
    option: 'Live', loading: 'Loading weather…', ok: 'Live weather updated',
    timeout: 'Weather request timed out', invalid: 'Weather response invalid',
    network: 'Weather connection failed', source: 'Weather: Open-Meteo.com (CC BY 4.0)',
  },
  weather: {
    clear: 'Clear', partly: 'Partly cloudy', overcast: 'Overcast', rain: 'Rain',
    storm: 'Downpour/Storm', snow: 'Snow', fog: 'Fog',
  },
};
