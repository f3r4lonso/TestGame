import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers.mjs';

test('Dungeons Loop arranca, avanza y pinta las ilustraciones de las cartas', async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 844, height: 390 }); // en móvil se juega en horizontal
  await page.goto('/games/dungeons-loop/index.html');
  await page.waitForFunction(() => globalThis.Senda3D?.state?.tick > 0);
  const tick = await page.evaluate(() => globalThis.Senda3D.state.tick);
  await page.waitForFunction((t) => globalThis.Senda3D.state.tick > t, tick);
  await page.evaluate(() => globalThis.Senda3D.setHand(['bosque', 'pradera']));
  const art = page.locator('img.card-art').first();
  await expect(art).toBeVisible();
  await expect.poll(() => art.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Dungeons Loop pide girar el móvil en vertical', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en móvil');
  await page.goto('/games/dungeons-loop/index.html');
  await expect(page.getByText('Gira el móvil')).toBeVisible();
});
