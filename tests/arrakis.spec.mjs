import { expect, test } from '@playwright/test';

function seedBoard(page, seed) {
  return page.addInitScript((initial) => {
    let value = initial;
    Math.random = () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 2 ** 32;
    };
  }, seed);
}

test('Mesa de Arrakis: inserción, movimiento y pase privado', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto('/games/laberinto-arrakis/index.html');
  expect(response.status()).toBe(200);
  await page.getByLabel('Modo de juego').selectOption('local');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#objective')).toBeHidden();
  await page.getByRole('button', { name: 'Ver mi carta' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  const firstCard = await page.locator('#objective').textContent();
  await page.getByRole('button', { name: 'Desde arriba, columna 2' }).click();
  await expect(page.getByRole('button', { name: 'Confirmar inserción' })).toBeEnabled();
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await page.getByRole('button', { name: 'Quedarse aquí' }).click();
  await expect(page.locator('#objective')).toBeHidden();
  await expect(page.locator('#objective')).toBeEmpty();
  await expect(page.locator('#board .active-goal, #board .worm-route')).toHaveCount(0);
  await expect(page.locator('#turn')).toHaveText('Turno de Chani');
  await page.getByRole('button', { name: 'Ver mi carta' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).not.toHaveText(firstCard);
  expect(await page.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('avisa de la captura y dibuja solo el trayecto que sigue el gusano', async ({ page }) => {
  await seedBoard(page, 80);
  await page.goto('/games/laberinto-arrakis/index.html');
  await page.getByLabel('Modo de juego').selectOption('local');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  const reveal = page.getByRole('button', { name: 'Ver mi carta' });
  const confirm = page.getByRole('button', { name: 'Confirmar inserción' });
  const rotate = page.getByRole('button', { name: 'Girar loseta' });
  await reveal.click();
  await page.getByRole('button', { name: 'Desde abajo, columna 4' }).click();
  await confirm.click();
  await page.getByRole('button', { name: /^Fila 2, columna 1\./ }).click();
  await reveal.click();
  await rotate.click();
  await rotate.click();
  await page.getByRole('button', { name: 'Desde la izquierda, fila 2' }).click();
  await expect(page.locator('#forecast')).toContainText('alcanzaría a Paul Atreides');
  await expect(page.locator('#board .worm-route:not(.route-center)')).toHaveCount(6);
  await expect(page.locator('#players')).toContainText('Paul Atreides: 3 vidas');
  await confirm.click();
  await expect(page.locator('#players')).toContainText('Paul Atreides: 2 vidas');
  await expect(page.locator('#event')).toContainText('vuelve a su base');
});

test('en solitario la carta aparece al empezar y el bot juega automáticamente', async ({ page }) => {
  await seedBoard(page, 1);
  await page.goto('/games/laberinto-arrakis/index.html');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('Carta activa');
  await expect(page.locator('#objective')).toContainText('Trampa de viento');
  await expect(page.locator('.active-goal')).toHaveCount(1);
  await expect(page.locator('#players')).toContainText('Bot');
  await expect(page.locator('#worm-position')).toHaveText(/Gusano.*fila 4.*columna 4/i);
  await expect(page.locator('#board .worm-marker')).toBeVisible();
  await page.getByRole('button', { name: 'Desde arriba, columna 2' }).click();
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await page.getByRole('button', { name: /^Fila 2, columna 1\..*Trampa de viento/ }).click();
  await expect(page.getByRole('button', { name: 'Ver mi carta' })).toBeHidden();
  await expect(page.locator('#bot-move')).toContainText('Chani');
  await expect(page.locator('#turn')).toHaveText('Tu turno: Paul Atreides');
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).not.toContainText('Trampa de viento');
  await expect(page.locator('#players')).toContainText(/Paul Atreides.*1\/12/);
});

test('la carta indica dónde buscar el objetivo si la loseta sale del tablero', async ({ page }) => {
  await seedBoard(page, 1);
  await page.goto('/games/laberinto-arrakis/index.html');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#board .active-goal')).toHaveCount(1);
  await page.getByRole('button', { name: 'Desde la derecha, fila 2' }).click();
  await expect(page.locator('#board .active-goal')).toHaveCount(0);
  await expect(page.locator('#objective')).toContainText('Saldrá con esta inserción');
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await expect(page.locator('#objective')).toContainText('Está en la loseta sobrante');
});
