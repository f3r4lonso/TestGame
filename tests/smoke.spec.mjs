import { test, expect } from '@playwright/test';
import { readdirSync, existsSync } from 'node:fs';
import { collectErrors } from './helpers.mjs';

// Descubre automáticamente cada juego en games/<nombre>/index.html
const games = readdirSync('games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`games/${d.name}/index.html`))
  .map((d) => d.name);

test('el portal carga sin errores', async ({ page }) => {
  const errors = collectErrors(page);
  const res = await page.goto('/');
  expect(res.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/.+/);
  expect(errors).toEqual([]);
});

for (const game of games) {
  test(`juego "${game}" carga sin errores`, async ({ page }) => {
    const errors = collectErrors(page);
    if (game === 'memory') {
      const response = await page.request.get(`/games/${game}/`);
      expect(response.ok()).toBeTruthy();
      expect(await response.text()).toMatch(/monstruomemo/);
      return;
    }

    const res = await page.goto(`/games/${game}/`);
    expect(res.ok()).toBeTruthy();
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}
