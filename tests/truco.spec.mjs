import { expect, test } from '@playwright/test';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

test('se abre desde Cartas y deja elegir 30 puntos y jugar una carta', async ({
  page,
}, testInfo) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    if (globalThis.location.pathname === '/games/truco/index.html') {
      globalThis.crypto.getRandomValues = (buffer) => buffer.fill(0);
    }
  });
  await enterHall(page);
  await page.getByRole('button', { name: /^Jugar a Truco\b/ }).press('Enter');
  const game = page.frameLocator('#game-container iframe');
  const format = game.getByRole('button', { name: /30 puntos/ });
  if (testInfo.project.name === 'mobile') await format.tap();
  else await format.click();
  await expect(game.getByText('0 malas · 0 buenas', { exact: true })).toHaveCount(2);
  await expect(game.locator('#boss-hand img').first()).toHaveAttribute('src', /back\.png$/);
  await game.getByRole('button', { name: 'Jugar 4 de espadas' }).press('Enter');
  await expect(game.getByRole('img', { name: 'Tú: 4 de espadas' })).toBeVisible();
  await expect(game.getByRole('status')).toContainText('Jugaste 4 de espadas');
  expect(errors).toEqual([]);
});

test('la mesa conserva el formato al jugar la revancha y deja cambiarlo', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = collectErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/truco/index.html');
  const shortMatch = page.getByRole('button', { name: /15 puntos/ });
  await expect(shortMatch).toBeEnabled();
  await shortMatch.press('Enter');
  await expectNoHorizontalOverflow(page);
  const next = page.getByRole('button', { name: 'Siguiente mano' });
  const replay = page.getByRole('button', { name: 'Revancha' });
  const finishMatch = async () => {
    for (let hand = 0; hand < 15; hand++) {
      await page.getByRole('button', { name: 'Ir al mazo' }).click();
      await expect(next.or(replay)).toBeVisible();
      if (await replay.isVisible()) return;
      await next.click();
    }
  };
  await finishMatch();
  await expect(page.getByText('15 malas', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar formato' })).toBeVisible();
  await replay.click();
  await expect(page.getByText('0 malas', { exact: true })).toHaveCount(2);
  await finishMatch();
  await page.getByRole('button', { name: 'Cambiar formato' }).click();
  await page.getByRole('button', { name: /30 puntos/ }).click();
  await expect(page.getByText('0 malas · 0 buenas', { exact: true })).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('la mesa avisa si el navegador no admite el motor', async ({ page }) => {
  await page.addInitScript(() => {
    globalThis.structuredClone = undefined;
  });
  await page.goto('/games/truco/index.html');
  await expect(page.getByRole('status')).toContainText('Tu navegador no admite esta mesa');
  await expect(page.getByRole('button', { name: /15 puntos/ })).toBeDisabled();
});
