import { expect, test } from '@playwright/test';
import { DirectionalLight, Scene } from 'three/webgpu';
import { createEnvironment } from '../src/render/environment';
import { createSimulation } from '../src/sim/environment';
import type {} from '../src/debug/kl';
import type {} from '../src/render/facade';

const midnight = Date.parse('2026-12-13T21:00:00Z');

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
    const time = page.getByLabel('Saat', { exact: true });
    await expect(time).toHaveValue('12:15');
    await expect(time).toBeDisabled();
    const live = page.getByLabel('İstanbul saati');
    await live.uncheck();
    await time.fill('00:15');
    await expect.poll(() => page.evaluate(() => window.__facade!().night)).toBe(1);
    await live.check();
    await expect(time).toHaveValue('12:15');
    const weather = page.getByLabel('Hava durumu');
    await expect(weather).toBeInViewport();
    await expect(weather.locator('option')).toHaveText([
      'Açık', 'Parçalı bulutlu', 'Kapalı', 'Yağmurlu', 'Sağanak/Fırtına', 'Karlı', 'Sisli',
    ]);
    const triangles = () => page.evaluate(() => window.__kl!.metrics().triangles);
    const dry = await triangles();
    await weather.selectOption('snow');
    await expect.poll(triangles).toBeGreaterThan(dry);
    const snowy = await triangles();
    await weather.selectOption('fog');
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
  await page.goto(url);
  await expect(page.getByRole('checkbox', { name: 'Istanbul time' })).not.toBeChecked();
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('17:30');
  await expect(page.getByLabel('Weather')).toHaveValue('storm');
  await page.goto(url + '&cam=-250,39,-190,-165,0,-65,50');
  await page.waitForFunction(() => window.__kl?.ready);
  await expect(page.locator('input,select,#debug-panel')).toHaveCount(0);
  const first = await page.screenshot();
  const frame = await page.evaluate(() => window.__kl!.metrics().frames);
  await page.waitForFunction(n => window.__kl!.metrics().frames > n + 1, frame);
  expect(first.equals(await page.screenshot())).toBe(true);
  expect(errors).toEqual([]);
});
