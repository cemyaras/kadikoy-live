import { test, expect } from '@playwright/test';

test('sayfa açılır, canvas var, konsolda hata yok', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/?webgl=1&debug=1');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('#debug-panel')).toContainText('WebGL2');
  expect(errors).toEqual([]);
});
