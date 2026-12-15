import { expect as base, test, type Page } from '@playwright/test';
import { DirectionalLight, Scene } from 'three/webgpu';
import { createEnvironment } from '../src/render/environment';
import { createSimulation } from '../src/sim/environment';
import { createLiveWeather, wmoToWeather } from '../src/sim/environment/live';
import type {} from '../src/debug/kl';
import type {} from '../src/render/facade';

// Arayüz sahne yüklenince oluşur; yavaş makinelerde ilk görünürlük uzun sürebilir.
const expect = base.configure({ timeout: 30_000 });
const midnight = Date.parse('2026-12-13T21:00:00Z');
const names = { live: 'Canlı', clear: 'Açık', partly: 'Parçalı bulutlu', overcast: 'Kapalı', rain: 'Yağmurlu', storm: 'Sağanak/Fırtına', snow: 'Karlı', fog: 'Sisli' };
const picker = (page: Page) => {
  const group = page.getByRole('group', { name: 'Hava durumu' });
  return {
    group,
    pick: (mode: keyof typeof names) => group.getByRole('button', { name: names[mode], exact: true }).click(),
    pressed: (mode: keyof typeof names) => expect(group.getByRole('button', { name: names[mode], exact: true })).toHaveAttribute('aria-pressed', 'true'),
  };
};

test('İstanbul gece yarısında güneş ve gece ışıkları kesintisiz', () => {
  const { state, tick } = createSimulation(new URLSearchParams(), midnight - 1000);
  const scene = new Scene();
  const env = createEnvironment(scene, 1);
  const sun = scene.children.find(child => child instanceof DirectionalLight)!;
  tick(0, midnight - 1000);
  expect(state.hour).toBeCloseTo(24 - 1 / 3600, 6);
  env.update(state);
  const before = sun.position.clone();
  expect(env.night.value).toBe(1);
  tick(1000, midnight);
  env.update(state);
  expect(state.hour).toBe(0);
  expect(sun.position.distanceTo(before)).toBeLessThan(0.1);
  expect(env.night.value).toBe(1);
  state.manual = 12;
  tick(11000, midnight);
  env.update(state);
  expect(env.night.value).toBe(0);
});

test('manuel saat sabit, yağmur kara kademeli dönüşür; çekim ilk andan sabit', () => {
  const params = new URLSearchParams('t=0&weather=rain');
  const { state, tick } = createSimulation(params);
  tick(0);
  state.weather = 'snow';
  tick(100);
  expect(state.hour).toBe(0);
  expect(state.conditions.rain).toBeGreaterThan(0);
  expect(state.conditions.snow).toBeGreaterThan(0);
  expect(state.seconds).toBeCloseTo(0.1);
  params.set('cam', '');
  const shot = createSimulation(params);
  const first = structuredClone(shot.state);
  shot.tick(0);
  shot.tick(10000, midnight);
  expect(shot.state).toEqual(first);
  expect(first.conditions.rain).toBeGreaterThan(0);
  const camera = new URLSearchParams('cam=');
  expect(createSimulation(camera, midnight).state).toEqual(createSimulation(camera, midnight + 43200000).state);
});

test('aynı saatte yedi URL ayrı ışık, görüş ve deniz tonuyla başlar', () => {
  const scene = new Scene();
  const env = createEnvironment(scene, 1);
  const sun = scene.children.find(child => child instanceof DirectionalLight)!;
  const samples = ['clear', 'partly', 'overcast', 'rain', 'storm', 'snow', 'fog'].map(weather => {
    const { state } = createSimulation(new URLSearchParams(`cam=&t=12&weather=${weather}`));
    env.update(state);
    return [sun.intensity, state.conditions.visibility, env.seaColor.getHex()];
  });
  for (const index of [0, 1, 2]) expect(new Set(samples.map(row => row[index])).size).toBe(7);
});

test.describe('mobil', () => {
  test.use({ locale: 'tr-TR', timezoneId: 'America/New_York', viewport: { width: 390, height: 844 } });
  test('İstanbul saati, manuel seçim ve yedi hava modu', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-13T09:15:00Z'));
    await page.goto('/?webgl=1&debug=1');
    await page.getByRole('button', { name: 'Kontroller' }).click();
    const time = page.getByLabel('Saat', { exact: true });
    await expect(time).toHaveValue('12:15');
    await expect(time).toBeDisabled();
    const live = page.getByLabel('İstanbul saati');
    await live.uncheck();
    await time.fill('00:15');
    await expect.poll(() => page.evaluate(() => window.__facade!().night)).toBe(1);
    await live.check();
    await expect(time).toHaveValue('12:15');
    const { group: weather, pick } = picker(page);
    await expect(weather).toBeInViewport();
    await expect(weather.getByRole('button')).toHaveText([
      'Canlı', 'Açık', 'Parçalı bulutlu', 'Kapalı', 'Yağmurlu', 'Sağanak/Fırtına', 'Karlı', 'Sisli',
    ]);
    const triangles = () => page.evaluate(() => window.__kl!.metrics().triangles);
    const dry = await triangles();
    await pick('snow');
    await expect.poll(triangles).toBeGreaterThan(dry);
    const snowy = await triangles();
    await pick('fog');
    // Sis uzak çizimi de değiştirdiği için tam eşitlik yerine yağış parçacıklarının kalktığını doğrula.
    await expect.poll(triangles).toBeLessThan(snowy);
  });
});

test('URL İngilizce seçimleri başlatır, sabit fırtına çekiminde arayüz ve hareket yok', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 640, height: 400 });
  const url = '/?webgl=1&debug=1&t=17.5&weather=storm';
  await page.goto(url + '&lang=en');
  await page.getByRole('button', { name: 'Controls' }).click();
  await expect(page.getByRole('checkbox', { name: 'Istanbul time' })).not.toBeChecked();
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('17:30');
  await expect(page.getByRole('button', { name: 'Downpour/Storm' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto(url + '&cam=-250,39,-190,-165,0,-65,50');
  await page.waitForFunction(() => window.__kl?.ready);
  await expect(page.locator('input,select,button,aside,footer,#debug-panel')).toHaveCount(0);
  const first = await page.screenshot();
  const frame = await page.evaluate(() => window.__kl!.metrics().frames);
  await page.waitForFunction(n => window.__kl!.metrics().frames > n + 1, frame);
  expect(first.equals(await page.screenshot())).toBe(true);
  expect(errors).toEqual([]);
});

test('WMO kodları yedi hazır ayara eşlenir, bilinmeyen kod geçersizdir', () => {
  const table: [number, string][] = [[0, 'clear'], [1, 'clear'], [2, 'partly'], [3, 'overcast'], [45, 'fog'], [48, 'fog'],
    [53, 'rain'], [65, 'rain'], [81, 'rain'], [82, 'storm'], [73, 'snow'], [86, 'snow'], [95, 'storm'], [99, 'storm']];
  for (const [code, weather] of table) expect(wmoToWeather(code)).toBe(weather);
  for (const bad of [4, 100, -1, 1.5, '0', null, undefined]) expect(wmoToWeather(bad)).toBeNull();
});

test.describe('canlı hava', () => {
  test.describe.configure({ timeout: 90_000 });
  test.use({ locale: 'tr-TR' });
  const api = '**/api.open-meteo.com/**';
  const json = (code: unknown) => ({ contentType: 'application/json', body: JSON.stringify({ current: { weather_code: code } }) });

  test('eşleme, hata yolu ve manuel seçimin korunması', async ({ page }) => {
    let calls = 0;
    let reply: (route: import('@playwright/test').Route) => Promise<void> = route => route.fulfill(json(73));
    await page.route(api, route => { calls++; return reply(route); });
    await page.goto('/?webgl=1');
    const { group: weather, pick, pressed } = picker(page);
    await page.waitForTimeout(300);
    expect(calls).toBe(0);
    await pick('live');
    const status = page.getByRole('status');
    await expect(status).toContainText('Canlı hava güncel');
    await expect(status.getByRole('link', { name: /Open-Meteo/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__kl!.metrics().triangles)).toBeGreaterThan(0);
    expect(calls).toBe(1);
    // Hata: son geçerli ayar korunur, seçici Canlı'da kalır.
    reply = route => route.fulfill(json(999));
    await pick('clear');
    await pick('live');
    await expect(status).toContainText('Hava yanıtı geçersiz');
    reply = route => route.abort();
    await pick('live');
    await pick('clear');
    await pick('live');
    await expect(status).toContainText('Hava bağlantısı kurulamadı');
    await pressed('live');
    // Geç gelen yanıt manuel seçimi ezmez.
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    reply = async route => { await gate; await route.fulfill(json(95)).catch(() => {}); };
    await pick('clear');
    await pick('live');
    await pick('fog');
    release();
    await page.waitForTimeout(300);
    await pressed('fog');
    await expect(status).toBeHidden();
    expect(await page.evaluate(() => window.__kl!.metrics().triangles)).toBeGreaterThan(0);
  });

  test('canlı yanıt durumu uygular; ?weather ve ?cam istek yapmaz', async ({ page }) => {
    let calls = 0;
    await page.route(api, route => { calls++; return route.fulfill(json(45)); });
    await page.goto('/?webgl=1&weather=rain');
    await page.waitForTimeout(300);
    expect(calls).toBe(0);
    await picker(page).pick('live');
    await expect(page.getByRole('status')).toContainText('Canlı hava güncel');
    expect(calls).toBe(1);
    await page.goto('/?webgl=1&cam=-250,39,-190,-165,0,-65,50&weather=storm');
    await page.waitForFunction(() => window.__kl?.ready);
    await page.goto('/?webgl=1&cam=-250,39,-190,-165,0,-65,50');
    await page.waitForFunction(() => window.__kl?.ready);
    expect(calls).toBe(1);
  });
});

test('canlı hava: eşleme duruma yazılır, zaman aşımı son ayarı korur', async () => {
  const { state } = createSimulation(new URLSearchParams('weather=rain'));
  const seen: string[] = [];
  const ok = { ok: true, json: async () => ({ current: { weather_code: 73 } }) } as Response;
  const live = createLiveWeather(state, s => seen.push(s), { fetchImpl: async () => ok });
  live.start();
  await expect.poll(() => seen).toEqual(['loading', 'ok']);
  expect(state.weather).toBe('snow');
  live.stop();
  const hang = (_: string, init: RequestInit) => new Promise<Response>((_, reject) =>
    init.signal!.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError'))));
  const slow = createLiveWeather(state, s => seen.push(s), { timeout: 50, fetchImpl: hang });
  slow.start();
  await expect.poll(() => seen.at(-1)).toBe('timeout');
  expect(state.weather).toBe('snow');
  slow.stop();
});
