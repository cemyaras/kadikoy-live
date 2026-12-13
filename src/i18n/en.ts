import type { tr } from './tr';

type Dict = { [K in keyof typeof tr]: { [P in keyof (typeof tr)[K]]: string } };

export const en: Dict = {
  app: { title: 'Kadıköy Live' },
  debug: { backend: 'Backend', fps: 'FPS' },
};
