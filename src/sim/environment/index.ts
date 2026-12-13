const presets = {
  clear:    { cloud: 0,    visibility: 1650, rain: 0,    snow: 0 },
  partly:   { cloud: 0.42, visibility: 1400, rain: 0,    snow: 0 },
  overcast: { cloud: 0.9,  visibility: 1050, rain: 0,    snow: 0 },
  rain:     { cloud: 0.96, visibility: 620,  rain: 0.48, snow: 0 },
  storm:    { cloud: 1,    visibility: 325,  rain: 1,    snow: 0 },
  snow:     { cloud: 0.82, visibility: 450,  rain: 0,    snow: 0.8 },
  fog:      { cloud: 1,    visibility: 120,  rain: 0,    snow: 0 },
};
export type Weather = keyof typeof presets;
export const modes = Object.keys(presets) as Weather[];

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', timeStyle: 'medium', hourCycle: 'h23' });
function istanbul(ms: number) {
  const [h, m, s] = clock.format(ms).split(':').map(Number);
  return h + m / 60 + s / 3600;
}

export function createSimulation(params: URLSearchParams, ms = Date.now()) {
  const fixed = params.has('cam');
  const t = params.get('t')?.trim();
  const manual = t && Number.isFinite(Number(t)) ? ((Number(t) % 24) + 24) % 24 : fixed ? 10 : null;
  const weather = modes.find(mode => mode === params.get('weather')) ?? 'clear';
  const hour = manual ?? istanbul(ms);
  const conditions = { ...presets[weather] };
  const state = { manual, hour, liveHour: hour, weather, conditions, seconds: hour * 3600 };
  let last: number | undefined;
  let sampled = manual === null ? Math.floor(ms / 1000) : -1;

  function tick(now: number, wall = Date.now()) {
    if (fixed) return;
    const dt = (now - (last ?? now)) / 1000;
    last = now;
    state.seconds += dt;
    if (state.manual === null && Math.floor(wall / 1000) !== sampled) {
      sampled = Math.floor(wall / 1000);
      state.liveHour = istanbul(wall);
    }
    const blend = 1 - Math.exp(-3 * dt);
    // Gece yarısında 23:59 → 00:00 geçişi öğleden geçmez.
    const target = state.manual ?? state.liveHour;
    const delta = (target - state.hour + 36) % 24 - 12;
    state.hour = Math.abs(delta) < 0.0003 ? target : (state.hour + delta * blend + 24) % 24;
    const next = presets[state.weather];
    for (const key of ['cloud', 'visibility', 'rain', 'snow'] as const) {
      const diff = next[key] - conditions[key];
      conditions[key] = Math.abs(diff) < 0.0001 ? next[key] : conditions[key] + diff * blend;
    }
  }
  return { state, tick, fixed };
}

export type EnvironmentState = ReturnType<typeof createSimulation>['state'];
