import type { EnvironmentState, Weather } from './index';

export type LiveStatus = 'loading' | 'ok' | 'timeout' | 'invalid' | 'network';

// Kadıköy (iskele meydanı) — yalnızca Open-Meteo, K9 kapsamı.
export const liveUrl = 'https://api.open-meteo.com/v1/forecast?latitude=40.9903&longitude=29.0205&current=weather_code';

// WMO hava kodu → yedi hazır ayar.
export function wmoToWeather(code: unknown): Weather | null {
  if (typeof code !== 'number' || !Number.isInteger(code)) return null;
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || code === 80 || code === 81) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 82 || (code >= 95 && code <= 99)) return 'storm';
  return null;
}

export function createLiveWeather(
  state: EnvironmentState,
  onStatus: (status: LiveStatus) => void,
  { timeout = 8000, refresh = 600000, fetchImpl = (input: string, init: RequestInit) => fetch(input, init) } = {},
) {
  let run = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let controller: AbortController | undefined;

  async function load(id: number, quiet: boolean) {
    controller?.abort();
    const ctrl = controller = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeout);
    if (!quiet) onStatus('loading');
    let status: LiveStatus = 'ok';
    let weather: Weather | null = null;
    try {
      const res = await fetchImpl(liveUrl, { signal: ctrl.signal });
      if (!res.ok) throw new TypeError('http');
      const body = await res.json().catch(() => null);
      weather = wmoToWeather(body?.current?.weather_code);
      if (!weather) status = 'invalid';
    } catch {
      status = timedOut ? 'timeout' : 'network';
    } finally {
      clearTimeout(timeoutId);
    }
    // Manuel seçime geçildiyse veya yeni istek başladıysa geç yanıt yok sayılır.
    if (id !== run) return;
    if (weather) state.weather = weather;
    onStatus(status);
  }

  function start() {
    const id = ++run;
    clearInterval(timer);
    void load(id, false);
    timer = setInterval(() => void load(id, true), refresh);
  }
  function stop() {
    run++;
    clearInterval(timer);
    controller?.abort();
  }
  return { start, stop };
}
