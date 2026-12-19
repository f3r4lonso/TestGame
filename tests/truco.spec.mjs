import { expect, test } from '@playwright/test';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

test('se abre desde la caja de objetos perdidos y deja elegir 30 puntos y jugar una carta', async ({
  page,
}, testInfo) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    if (globalThis.location.pathname === '/games/truco/index.html') {
      globalThis.crypto.getRandomValues = (buffer) => buffer.fill(0);
    }
  });
  await enterHall(page);
  // Truco ya no tiene máquina en el pasillo: es el «Mazo de truco» de la caja de objetos perdidos.
  await expect(page.getByRole('button', { name: /^Jugar a Truco\b/ })).toHaveCount(0);
  await page.locator('#btn-lost').press('Enter');
  await page.getByRole('button', { name: 'Mazo de truco. Lo perdió el Tato' }).press('Enter');
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  const game = page.frameLocator('#game-container iframe');
  const format = game.getByRole('button', { name: /30 puntos/ });
  if (testInfo.project.name === 'mobile') await format.tap();
  else await format.click();
  await expect(game.getByText('0 malas · 0 buenas', { exact: true })).toHaveCount(2);
  await expect(game.locator('#boss-hand img').first()).toHaveAttribute('src', /back\.png$/);
  const four = game.getByRole('button', { name: 'Jugar 4 de espadas' }).locator('img');
  await expect(four).toHaveAttribute('src', 'assets/cards/cartas-espanolas/espadas-04.png', {
    timeout: 1000,
  });
  await expect.poll(() => four.evaluate((img) => img.naturalWidth)).toBe(638);
  expect((await four.boundingBox()).width).toBeGreaterThan(70);
  await game.getByRole('button', { name: 'Jugar 4 de espadas' }).press('Enter');
  await expect(game.getByRole('img', { name: 'Tú: 4 de espadas' })).toBeVisible();
  await expect(game.getByRole('img', { name: 'Tú: 4 de espadas' })).toHaveAttribute(
    'src',
    /cartas-espanolas\/espadas-04\.png$/,
  );
  await expect(game.getByRole('status')).toContainText('Jugaste 4 de espadas');
  expect(errors).toEqual([]);
});

test('nueva mesa: jefe, cartas enfrentadas y chat local sin interpretar HTML', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    globalThis.crypto.getRandomValues = (buffer) => buffer.fill(0);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/truco/index.html');
  await page.getByRole('button', { name: /15 puntos/ }).click();
  await expect(page.locator('#mesa')).toBeVisible();
  await expect(page.locator('#mesa .opponent svg').first()).toBeVisible();

  const tricks = page.locator('#tricks');
  const expectOnlyCards = async () => {
    await expect(tricks).toHaveText('');
    await expect(tricks.locator('.empty-card, :empty:not(img)')).toHaveCount(0);
  };
  await expectOnlyCards();
  const boss = tricks.locator('img[data-seat="1"]').first();
  const player = tricks.locator('img[data-seat="0"]').first();
  const accept = page.getByRole('button', { name: 'Quiero', exact: true });
  const card = page.getByRole('button', { name: /^Jugar /, disabled: false }).first();
  for (let turn = 0; turn < 8; turn++) {
    const played = await player.isVisible();
    await expect(accept.or(played ? boss : card).first()).toBeVisible();
    if (played && (await boss.isVisible())) break;
    if (await accept.isVisible()) await accept.click();
    else await card.click();
  }
  await expect(boss).toBeVisible();
  await expect(player).toBeVisible();
  await expectOnlyCards();
  const top = await boss.boundingBox();
  const bottom = await player.boundingBox();
  expect(top.y).toBeLessThan(bottom.y);
  expect(Math.abs(top.x + top.width / 2 - (bottom.x + bottom.width / 2))).toBeLessThanOrEqual(2);

  const chat = page.locator('#chat');
  if (!(await chat.isVisible())) await page.locator('#chat-toggle').click();
  await expect(chat).toBeVisible();
  const input = page.locator('#message');
  const messages = page.locator('#messages');
  const text = '<b data-qa="truco">Hola</b>';
  await input.fill(text);
  await input.press('Enter');
  await expect(messages).toContainText(text);
  await expect(messages).toContainText(/Hola<\/b>[\s\S]*Jefe/);
  await expect(messages.locator('[data-qa="truco"]')).toHaveCount(0);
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
