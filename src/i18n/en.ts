import type { tr } from './tr';

type Dict = { [K in keyof typeof tr]: { [P in keyof (typeof tr)[K]]: string } };

export const en: Dict = {
  app: { title: 'Kadıköy Live' },
  shell: {
    title: '3D EXPLORER', loading: 'Preparing city model…', area: 'AREA OVERVIEW',
    drag: 'Drag to orbit', scroll: 'Scroll to zoom', pinch: 'Pinch to zoom',
  },
  debug: { backend: 'Backend', fps: 'FPS' },
  environment: { live: 'Istanbul time', time: 'Time', weather: 'Weather' },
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
