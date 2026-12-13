import type { tr } from './tr';

type Dict = { [K in keyof typeof tr]: { [P in keyof (typeof tr)[K]]: string } };

export const en: Dict = {
  app: { title: 'Kadıköy Live' },
  debug: { backend: 'Backend', fps: 'FPS' },
  environment: { live: 'Istanbul time', time: 'Time', weather: 'Weather' },
  weather: {
    clear: 'Clear', partly: 'Partly cloudy', overcast: 'Overcast', rain: 'Rain',
    storm: 'Downpour/Storm', snow: 'Snow', fog: 'Fog',
  },
};
