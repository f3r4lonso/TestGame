import { test, expect } from '@playwright/test';
import { readdirSync, existsSync } from 'node:fs';

// Descubre automáticamente cada juego en games/<nombre>/index.html
const games = readdirSync('games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`games/${d.name}/index.html`))
  .map((d) => d.name);

// Errores de consola conocidos e inofensivos (añadir aquí con un comentario del motivo)
const IGNORED = [/favicon/i];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORED.some((re) => re.test(m.text()))) {
      errors.push(`console: ${m.text()}`);
    }
  });
  return errors;
}

test('el portal carga sin errores', async ({ page }) => {
  const errors = watchErrors(page);
  const res = await page.goto('/');
  expect(res.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/.+/);
  expect(errors).toEqual([]);
});

for (const game of games) {
  test(`juego "${game}" carga sin errores`, async ({ page }) => {
    const errors = watchErrors(page);
    const res = await page.goto(`/games/${game}/`);
    expect(res.ok()).toBeTruthy();
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}
