import { getDict } from '../../i18n';
import { modes, type EnvironmentState } from '../../sim/environment';
import { createLiveWeather, type LiveStatus } from '../../sim/environment/live';

export function addEnvironmentControls(state: EnvironmentState) {
  const dict = getDict();
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);' +
    'display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;width:max-content;max-width:92vw;' +
    'padding:6px;background:#142939e6;color:white;border-radius:12px;font:14px system-ui';
  const label = document.createElement('label');
  const live = document.createElement('input');
  live.type = 'checkbox';
  live.checked = state.manual === null;
  label.style.cssText = 'display:flex;align-items:center;min-height:40px;gap:4px';
  label.append(live, dict.environment.live);
  const time = document.createElement('input');
  time.type = 'time';
  time.setAttribute('aria-label', dict.environment.time);
  const weather = document.createElement('select');
  weather.setAttribute('aria-label', dict.environment.weather);
  weather.add(new Option(dict.liveWeather.option, 'live'));
  for (const mode of modes) weather.add(new Option(dict.weather[mode], mode));
  weather.value = state.weather;
  time.style.cssText = weather.style.cssText = 'height:40px;border:0;border-radius:7px;padding:0 6px;font-size:16px';
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'flex-basis:100%;text-align:center;font-size:12px;opacity:.85';
  status.hidden = true;
  const source = document.createElement('a');
  source.href = 'https://open-meteo.com/';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.style.color = 'inherit';
  source.textContent = dict.liveWeather.source;
  const message = document.createElement('span');
  status.append(message, ' · ', source);
  const liveWeather = createLiveWeather(state, (result: LiveStatus) => { message.textContent = dict.liveWeather[result]; });
  panel.append(label, time, weather, status);
  document.body.append(panel);

  function sync() {
    const minute = Math.floor((state.manual ?? state.liveHour) * 60 + 1e-8) % 1440;
    if (time.valueAsNumber !== minute * 60000) time.valueAsNumber = minute * 60000;
  }
  live.onchange = () => {
    time.disabled = live.checked;
    state.manual = live.checked ? null : time.valueAsNumber / 3600000;
  };
  time.onchange = () => {
    if (time.value) state.manual = time.valueAsNumber / 3600000;
    else sync();
  };
  weather.onchange = () => {
    const isLive = weather.value === 'live';
    status.hidden = !isLive;
    if (isLive) liveWeather.start();
    else {
      liveWeather.stop();
      state.weather = weather.value as (typeof modes)[number];
    }
  };
  time.disabled = live.checked;
  sync();
  return () => { if (live.checked) sync(); };
}
