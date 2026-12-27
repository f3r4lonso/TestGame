import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers.mjs';

test('Dungeons Loop arranca, avanza y pinta las ilustraciones de las cartas', async ({ page, isMobile }) => {
  const errors = collectErrors(page);
  await page.goto('/games/dungeons-loop/index.html');
  await page.waitForFunction(() => globalThis.Senda3D?.state?.tick > 0);
  const game = isMobile ? page.frame({ url: /marco=1/ }) : page.mainFrame();
  const tick = await game.evaluate(() => globalThis.Senda3D.state.tick);
  await game.waitForFunction((t) => globalThis.Senda3D.state.tick > t, tick);
  await game.evaluate(() => globalThis.Senda3D.setHand(['bosque', 'pradera']));
  const art = game.locator('img.card-art').first();
  await expect(art).toBeVisible();
  await expect.poll(() => art.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('en el móvil en vertical, Dungeons Loop se ve ya en horizontal y sin avisos', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en móvil');
  await page.goto('/games/dungeons-loop/index.html');
  await page.waitForFunction(() => globalThis.Senda3D?.state?.tick > 0);
  const game = page.frame({ url: /marco=1/ });
  const { width, height } = page.viewportSize();
  expect(height).toBeGreaterThan(width);
  expect(await game.evaluate(() => [globalThis.innerWidth, globalThis.innerHeight])).toEqual([height, width]);
  await expect(game.getByText('Gira el móvil')).toHaveCount(0);
});
