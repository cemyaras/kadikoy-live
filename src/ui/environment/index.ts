import clear from 'lucide-static/icons/sun.svg?raw';
import partly from 'lucide-static/icons/cloud-sun.svg?raw';
import overcast from 'lucide-static/icons/cloud.svg?raw';
import rain from 'lucide-static/icons/cloud-rain.svg?raw';
import storm from 'lucide-static/icons/cloud-lightning.svg?raw';
import snow from 'lucide-static/icons/snowflake.svg?raw';
import fog from 'lucide-static/icons/cloud-fog.svg?raw';
import live from 'lucide-static/icons/radio.svg?raw';
import play from 'lucide-static/icons/play.svg?raw';
import pause from 'lucide-static/icons/pause.svg?raw';
import clockIcon from 'lucide-static/icons/clock-3.svg?raw';
import { getDict, onLanguage } from '../../i18n';
import { modes, type EnvironmentState } from '../../sim/environment';
import { createLiveWeather, type LiveStatus } from '../../sim/environment/live';
import { el, icon, text } from '../dom';

const icons = { clear, partly, overcast, rain, storm, snow, fog, live };

function addWeather(panel: HTMLElement, state: EnvironmentState) {
  const header = el('div', 'row');
  const title = el('h2');
  title.id = 'weather-title';
  title.append(icon(partly), text(() => getDict().environment.weather));
  const badge = el('span', 'badge');
  header.append(title, badge);
  const grid = el('div', 'grid weather');
  grid.role = 'group';
  grid.setAttribute('aria-labelledby', title.id);
  const status = el('div', 'weather-status');
  status.role = 'status';
  const message = el('span');
  const source = el('a');
  source.href = 'https://open-meteo.com/';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.append(text(() => getDict().liveWeather.source));
  status.append(message, source);
  panel.append(header, grid, status);

  let selected: keyof typeof icons = state.weather;
  let result: LiveStatus = 'loading';
  const weather = createLiveWeather(state, value => {
    result = value;
    refresh();
  });
  const buttons = (['live', ...modes] as const).map(mode => {
    const button = el('button');
    button.append(icon(icons[mode]), text(() => mode === 'live' ? getDict().liveWeather.option : getDict().weather[mode]));
    button.onclick = () => {
      selected = mode;
      if (mode === 'live') weather.start();
      else {
        weather.stop();
        state.weather = mode;
      }
      refresh();
    };
    grid.append(button);
    return { mode, button };
  });
  function refresh() {
    const t = getDict();
    const isLive = selected === 'live';
    status.hidden = !isLive;
    message.textContent = t.liveWeather[result];
    badge.textContent = isLive ? `${t.liveWeather.option} · ${t.weather[state.weather]}` : t.environment.manual;
    badge.classList.toggle('live', isLive);
    for (const { mode, button } of buttons) button.ariaPressed = String(selected === mode);
  }
  onLanguage(refresh);
}

export function addEnvironmentControls(sidebar: HTMLElement, state: EnvironmentState) {
  const panel = el('section', 'clock');
  const row = el('div', 'row');
  const time = el('input');
  time.type = 'time';
  const toggle = el('label', 'badge');
  const follow = el('input');
  follow.type = 'checkbox';
  const mode = el('span');
  toggle.append(follow, mode);
  const heading = el('h2');
  heading.append(icon(clockIcon), text(() => getDict().environment.time));
  row.append(heading, toggle);
  const actions = el('div', 'row');
  const ticks = el('div', 'ticks');
  ticks.ariaHidden = 'true';
  for (const hour of [0, 6, 12, 18, 24]) {
    const tick = el('span');
    tick.textContent = String(hour).padStart(2, '0') + ':00';
    ticks.append(tick);
  }
  const slider = el('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1439';
  const cycle = el('button', 'cycle');
  actions.append(time, cycle);
  panel.append(row, slider, ticks, actions);
  const weather = el('section');
  sidebar.append(panel, weather);
  addWeather(weather, state);

  let started: number | null = null;
  let initialHour = 0;
  function sync() {
    const minute = Math.floor((state.manual ?? state.liveHour) * 60 + 1e-8) % 1440;
    if (time.valueAsNumber !== minute * 60000) time.valueAsNumber = minute * 60000;
    if (slider.valueAsNumber !== minute) slider.valueAsNumber = minute;
    if (slider.ariaValueText !== time.value) slider.ariaValueText = time.value;
  }
  function refresh() {
    const t = getDict();
    time.ariaLabel = t.environment.time;
    slider.ariaLabel = t.environment.slider;
    follow.ariaLabel = t.environment.live;
    time.disabled = follow.checked = state.manual === null;
    toggle.classList.toggle('live', follow.checked);
    mode.textContent = follow.checked ? t.liveWeather.option : t.environment.manual;
    cycle.ariaPressed = String(started !== null);
    cycle.replaceChildren(icon(started === null ? play : pause), started === null ? t.environment.play : t.environment.pause);
    sync();
  }
  function setHour(hour: number | null) {
    started = null;
    state.manual = hour;
    refresh();
  }
  follow.onchange = () => setHour(follow.checked ? null : state.liveHour);
  time.onchange = () => {
    if (time.value) setHour(time.valueAsNumber / 3600000);
    else sync();
  };
  slider.oninput = () => setHour(slider.valueAsNumber / 60);
  cycle.onclick = () => {
    if (started === null) {
      started = performance.now();
      initialHour = state.manual = state.manual ?? state.liveHour;
    } else started = null;
    refresh();
  };
  onLanguage(refresh);
  return (now: number) => {
    if (started !== null) state.manual = (initialHour + Math.max(0, now - started) / 5000) % 24;
    if (started !== null || follow.checked) sync();
  };
}
