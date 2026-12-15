import { expect as base, test, type Page } from '@playwright/test';
import type {} from '../src/ui/panel';

// Sahne yüklenene kadar arayüz yok; yavaş makinelerde ilk görünürlük uzun sürebilir.
const expect = base.configure({ timeout: 30_000 });

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(30_000);
});

test.describe.configure({ timeout: 90_000 });
const view = (page: Page) => page.evaluate(() => window.__view!());

test.describe('masaüstü', () => {
  test.use({ locale: 'tr-TR', viewport: { width: 1280, height: 800 } });

  test('dil değişimi metinleri, html lang özniteliğini ve kalıcı tercihi günceller', async ({ page }) => {
    await page.goto('/?webgl=1');
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(page.getByRole('heading', { name: 'Yerler' })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Places' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bazaar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
    await expect(page).toHaveTitle('Kadıköy Live');
    await page.goto('/?webgl=1');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goto('/?webgl=1&lang=tr');
    await expect(page.getByRole('heading', { name: 'Yerler' })).toBeVisible();
  });

  test('yer geçişi kamerayı hedefe götürür, elle hareket seçimi bırakır', async ({ page }) => {
    await page.goto('/?webgl=1&debug=1');
    const market = page.getByRole('button', { name: 'Çarşı', exact: true });
    await expect(market).toBeVisible();
    const home = await view(page);
    await market.click();
    await expect(market).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => {
      const { x, z } = await view(page);
      return Math.hypot(x + 86, z - 94);
    }).toBeLessThan(1);
    expect((await view(page)).radius).toBeLessThan(150);
    await page.getByRole('button', { name: 'Kuşbakışı' }).click();
    await expect.poll(async () => (await view(page)).radius, { timeout: 5000 }).toBeGreaterThan(900);
    const closer = (await view(page)).radius;
    await page.getByRole('button', { name: 'Yakınlaştır' }).click();
    await expect.poll(async () => (await view(page)).radius).toBeLessThan(closer * 0.8);
    await page.getByRole('button', { name: 'Görünümü sıfırla' }).click();
    await expect(page.getByRole('button', { name: 'Kuşbakışı' })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => {
      const { x, z, radius } = await view(page);
      return Math.hypot(x - home.x, z - home.z, radius - home.radius);
    }).toBeLessThan(1);
  });

  test('mini harita tıklaması oraya gider, kamera konumunu gösterir', async ({ page }) => {
    await page.goto('/?webgl=1&debug=1');
    const map = page.getByRole('button', { name: /Mini harita/ });
    await expect(map.locator('img')).toBeVisible();
    await expect.poll(() => map.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(100);
    await expect(map.locator('.target')).toBeVisible();
    const box = (await map.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
    await expect.poll(async () => {
      const { x, z } = await view(page);
      return x < -50 && z < -30;
    }).toBe(true);
    await map.focus();
    const before = await view(page);
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await view(page)).x).toBeGreaterThan(before.x + 20);
  });

  test('atıf paneli kaynakları bağlantılarıyla listeler; ?cam= çekiminde arayüz yoktur', async ({ page }) => {
    await page.goto('/?webgl=1');
    await page.getByRole('button', { name: 'Bilgi ve atıflar' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('link', { name: /OpenStreetMap/ })).toHaveAttribute('href', /openstreetmap\.org/);
    await expect(dialog.getByRole('link', { name: /FABDEM/ }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.goto('/?webgl=1&cam=-250,39,-190,-165,0,-65,50');
    await expect(page.locator('aside,footer,dialog,button')).toHaveCount(0);
  });

  test('ekran görüntüsü', async ({ page }) => {
    await page.goto('/?webgl=1&t=17.5');
    await page.waitForFunction(() => window.__kl?.ready);
    await expect(page.locator('.loading')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const stage = (await page.locator('canvas').boundingBox())!;
    const panel = (await page.locator('#sidebar').boundingBox())!;
    expect(stage.x).toBeGreaterThanOrEqual(panel.x + panel.width);
    await page.screenshot({ path: 'reports/shots/ui-desktop.png' });
  });
});

test.describe('mobil 390 × 844', () => {
  test.use({ locale: 'tr-TR', viewport: { width: 390, height: 844 }, hasTouch: true });

  const boxes = (page: Page, selectors: string[]) => page.evaluate(sel => sel.map(s => {
    const r = document.querySelector(s)!.getBoundingClientRect();
    return { s, x: r.x, y: r.y, w: r.width, h: r.height };
  }), selectors);

  test('taşma ve üst üste binme yok; kontroller menüyle açılır', async ({ page }) => {
    await page.goto('/?webgl=1');
    await page.waitForFunction(() => window.__kl?.ready);
    await expect(page.locator('.loading')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const menu = page.getByRole('button', { name: 'Kontroller' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#sidebar')).toBeHidden();
    const closed = await boxes(page, ['.menu', '.tools', '.locator', 'footer']);
    for (const b of closed) {
      expect(b.x, b.s).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w, b.s).toBeLessThanOrEqual(390);
      expect(b.y + b.h, b.s).toBeLessThanOrEqual(844);
    }
    for (const [i, a] of closed.entries()) {
      for (const b of closed.slice(i + 1)) {
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${a.s} ve ${b.s}`).toBe(true);
      }
    }
    await page.screenshot({ path: 'reports/shots/ui-mobile-scene.png' });
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#sidebar')).toBeVisible();
    await expect(page.locator('.tools')).toBeHidden();
    await expect(page.locator('.locator')).toBeHidden();
    const [sidebar, footer] = await boxes(page, ['#sidebar', 'footer']);
    expect(sidebar.x).toBeGreaterThanOrEqual(0);
    expect(sidebar.x + sidebar.w).toBeLessThanOrEqual(390);
    expect(sidebar.y + sidebar.h).toBeLessThanOrEqual(footer.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: 'reports/shots/ui-mobile.png' });
    await page.getByRole('button', { name: 'Rıhtım' }).tap();
    await expect(page.locator('#sidebar')).toBeHidden();
  });
});

test('Yarımada ve Çarşı sokağı kamera düğmeleri', async ({page}) => {
  await page.goto('/?webgl=1&lang=tr&seed=1&t=17.8&debug=1');
  await page.waitForFunction(() => window.__kl?.ready);
  for (const [name,x,z,file] of [
    ['Yarımada',-340,-141,'peninsula'],
    ['Çarşı sokağı',-85,84,'market-street'],
  ] as const) {
    await page.getByRole('button',{name,exact:true}).click();
    await expect.poll(async () => {
      const camera = await view(page);
      return Math.hypot(camera.x-x,camera.z-z);
    }).toBeLessThan(0.1);
    await page.screenshot({path:'reports/shots/'+file+'.png', style:'#debug-panel{display:none}'});
  }
});
