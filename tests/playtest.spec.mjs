import { test, expect } from '@playwright/test';
import { games, hallGames } from '../games/portal/catalog.js';
import {
  attachScreenshot,
  clickCanvas,
  collectErrors,
  enterHall,
  expectAccessibleName,
  expectNoHorizontalOverflow,
  gotoGame,
} from './helpers.mjs';

const localGames = [
  '2048',
  'arcanoel',
  'battleship',
  'checkers',
  'chess',
  'connect4',
  'fruitninja',
  'go',
  'minesweeper',
  'pacman',
  'baker-woman',
  'snake',
  'solitaire',
  'tetris',
  'tictactoe',
];

test('playtest del portal: abrir y cerrar un juego', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await expect(page).toHaveTitle(/.+/);
  // Truco y Solitario están en la caja de objetos perdidos: en el plano sí, en el pasillo no.
  await expect(page.locator('.cabinet')).toHaveCount(hallGames().length);

  // Búsqueda y filtros, ahora en el plano.
  await page.getByRole('button', { name: 'Plano', exact: true }).click();
  await expect(page.locator('.plan-game')).toHaveCount(games.length);
  await page.locator('.search-input').fill('ajedrez');
  await expect(page.locator('.plan-game')).toHaveCount(1);
  await page.locator('.search-input').fill('');
  await page.getByRole('button', { name: 'Arcade', exact: true }).click();
  await expect(page.locator('.plan-game')).toHaveCount(
    games.filter((game) => game.category === 'arcade').length,
  );
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await expect(page.locator('.plan-game')).toHaveCount(games.length);
  await page.keyboard.press('Escape');
  await expect(page.locator('#floor-plan')).toBeHidden();

  await page.locator('.cabinet[data-game="2048"]').click();
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  await expect(page.locator('#game-container iframe')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
  expect(errors).toEqual([]);
});

for (const game of localGames) {
  test(`playtest visual: ${game} carga sin errores ni desbordamiento`, async ({
    page,
  }, testInfo) => {
    const errors = collectErrors(page);
    // Baker Woman en móvil solo se juega en horizontal (en vertical pide girar el móvil).
    if (game === 'baker-woman' && testInfo.project.name === 'mobile') {
      await page.setViewportSize({ width: 844, height: 390 });
    }
    await gotoGame(page, game);
    await expect(page).toHaveTitle(/.+/);
    await expectNoHorizontalOverflow(page);
    const isDomBoard = await page
      .locator('body')
      .evaluate((body) => body.hasAttribute('data-game'));
    if (isDomBoard) await expect(page.locator('.game-head')).toBeVisible();
    const surface = isDomBoard ? page.locator('#board') : page.locator('canvas').first();
    await expect(surface).toBeVisible();
    if (await surface.evaluate((element) => element.tagName === 'CANVAS')) {
      await expectAccessibleName(surface);
    }
    await attachScreenshot(page, testInfo, game);
    expect(errors).toEqual([]);
  });
}

test('2048 responde a teclado y reinicio', async ({ page }) => {
  await gotoGame(page, '2048');
  await page.keyboard.press('ArrowLeft');
  await expect(
    page
      .locator('.cell')
      .filter({ hasText: /^[24]$/ })
      .first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Nueva partida' }).click();
  await expect(page.locator('.cell')).toHaveCount(16);
});

test('Buscaminas abre una casilla y permite reiniciar', async ({ page }) => {
  await gotoGame(page, 'minesweeper');
  await page.locator('.cell').first().click();
  await expect(page.locator('.cell.open').first()).toBeVisible();
  await page.getByRole('button', { name: 'Nueva partida' }).click();
  await expect(page.locator('.cell.open')).toHaveCount(0);
});

test('Tres en raya registra una jugada y reinicia', async ({ page }) => {
  await gotoGame(page, 'tictactoe');
  await page.locator('.cell').first().click();
  await expect(page.locator('.cell').first()).toHaveText('X');
  await page.getByRole('button', { name: 'Nueva partida' }).click();
  await expect(page.locator('.cell').first()).toHaveText('');
});

test('Conecta 4 coloca ficha en una columna', async ({ page }) => {
  await gotoGame(page, 'connect4');
  await page.getByRole('button', { name: 'Soltar en columna 1' }).click();
  await expect(page.locator('[data-player="1"]')).toHaveCount(1);
});

test('Batalla naval inicia y acepta un disparo', async ({ page }) => {
  await gotoGame(page, 'battleship');
  await page.getByRole('button', { name: 'Soy el jugador 1' }).click();
  await page.locator('.cell').first().click();
  await expect(page.locator('.cell.hit, .cell.miss, .cell.sunk')).toHaveCount(1);
});

test('Solitario roba una carta', async ({ page }) => {
  await gotoGame(page, 'solitaire');
  await page.getByRole('button', { name: /Robar carta/ }).click();
  await expect(page.getByRole('button', { name: /Descarte:/ })).toBeVisible();
});

test('Serpiente puede empezar y pausar', async ({ page }) => {
  await gotoGame(page, 'snake');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible();
  await page.getByRole('button', { name: 'Pausa' }).click();
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible();
});

test('Bloques reacciona al teclado', async ({ page }) => {
  await gotoGame(page, 'tetris');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.locator('#stat-score').textContent()).not.toBe('0');
});

test('Ajedrez permite mover en modo local', async ({ page }) => {
  await gotoGame(page, 'chess');
  await page.locator('#game-mode').selectOption('pvp');
  await clickCanvas(page, '#board', 0.5625, 0.8125);
  await clickCanvas(page, '#board', 0.5625, 0.5625);
  await expect(page.locator('#turn-text')).toContainText(/Negras/);
});

test('Go permite colocar una piedra en modo local', async ({ page }) => {
  await gotoGame(page, 'go');
  await page.locator('#game-mode').selectOption('pvp');
  await clickCanvas(page, '#board', 0.5, 0.5);
  await expect(page.locator('#turn-text')).toContainText(/Blancas/);
});

test('Damas permite mover en modo local', async ({ page }) => {
  await gotoGame(page, 'checkers');
  await page.locator('#game-mode').selectOption('pvp');
  await clickCanvas(page, '#board', 0.0625, 0.6875);
  await clickCanvas(page, '#board', 0.1875, 0.5625);
  await expect(page.locator('#turn-text')).toContainText(/Jugador 2/);
});

test('juegos de puntero permiten reinicio', async ({ page }) => {
  await gotoGame(page, 'arcanoel');
  await page.locator('#game').hover({ position: { x: 200, y: 200 } });
  await page.locator('#game').click({ position: { x: 200, y: 250 } });
  await page
    .getByRole('button', { name: 'Jugar de nuevo' })
    .count()
    .then(async (count) => {
      if (count) await page.getByRole('button', { name: 'Jugar de nuevo' }).click();
    });

  await gotoGame(page, 'fruitninja');
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  await expect(page.locator('#start')).toBeHidden();
  await page.locator('#game').hover({ position: { x: 180, y: 250 } });
  await expect(page.locator('#time-val')).not.toHaveText('60', { timeout: 3000 });
});
