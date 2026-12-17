/* global document, requestAnimationFrame, gameOver, passes, serving, lives, balls, paddle, paused, current, grid, endGame, canvas -- globales de los juegos, dentro de evaluate */
// Regresiones de la tanda de arreglos móviles en Go, Rompeladrillos y Bloques (Tetris).
// Los juegos exponen su estado como globales de script (`gameOver`, `paused`, `lives`...): se leen con
// page.evaluate y el tiempo se mide en fotogramas, nunca con esperas fijas.
import { test, expect } from '@playwright/test';
import { collectErrors, gotoGame } from './helpers.mjs';

// Espera `n` fotogramas del juego (el bucle va con requestAnimationFrame).
const frames = (page, n) =>
  page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let left = count;
        const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    n,
  );

test('Go 1 vs 1: dos pases seguidos terminan la partida y "Nueva partida" la reinicia', async ({ page }) => {
  const errors = collectErrors(page);
  await gotoGame(page, 'go');
  await page.selectOption('#game-mode', 'pvp');
  const pass = page.locator('#btn-pass');
  await pass.click();
  await expect(page.locator('#overlay')).not.toHaveClass(/\bshow\b/);
  await pass.click();
  await expect(page.locator('#overlay')).toHaveClass(/\bshow\b/);
  await expect(page.locator('#overlay-title')).toBeVisible();
  expect(await page.evaluate(() => gameOver)).toBe(true);

  await page.locator('#btn-restart').click();
  await expect(page.locator('#overlay')).not.toHaveClass(/\bshow\b/);
  expect(await page.evaluate(() => gameOver)).toBe(false);

  // A mitad de partida, el botón de la barra empieza de cero (con el aviso de fin, el aviso lo tapa).
  await pass.click();
  expect(await page.evaluate(() => passes)).toBe(1);
  await page.getByRole('button', { name: 'Nueva partida' }).click();
  await expect.poll(() => page.evaluate(() => passes)).toBe(0);
  expect(await page.evaluate(() => gameOver)).toBe(false);
  expect(errors).toEqual([]);
});

test('Rompeladrillos: sin tocar, la bola espera en la pala y no se pierde ninguna vida', async ({ page }) => {
  const errors = collectErrors(page);
  await gotoGame(page, 'arcanoel');
  const before = await page.evaluate(() => ({ serving, lives, y: balls[0].y }));
  expect(before.serving).toBe(true);
  // Unos 4 s a 60 fps: antes del arreglo la bola salía sola y caía.
  await frames(page, 240);
  const after = await page.evaluate(() => ({
    serving,
    lives,
    y: balls[0].y,
    onPaddle: Math.abs(balls[0].x - (paddle.x + paddle.w / 2)) < 1,
  }));
  expect(after).toEqual({ serving: true, lives: 3, y: before.y, onPaddle: true });
  expect(errors).toEqual([]);
});

test('Rompeladrillos: la pausa congela la bola en juego', async ({ page }) => {
  await gotoGame(page, 'arcanoel');
  await page.locator('#game').click();
  await expect.poll(() => page.evaluate(() => serving)).toBe(false);
  await page.locator('#btn-pause').click();
  await expect(page.locator('#btn-pause')).toHaveAttribute('aria-pressed', 'true');
  const y0 = await page.evaluate(() => balls[0].y);
  await frames(page, 60);
  expect(await page.evaluate(() => balls[0].y)).toBe(y0);
  await page.locator('#btn-pause').click();
  await expect(page.locator('#btn-pause')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => balls[0].y)).not.toBe(y0);
});

test('Rompeladrillos: si la pestaña se oculta con el ranking abierto, cerrarlo no reanuda', async ({
  page,
}) => {
  await gotoGame(page, 'arcanoel');
  await page.locator('#game').click(); // saque: la bola en juego
  await page.getByRole('button', { name: 'Ranking' }).click();
  await expect(page.locator('#btn-pause')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.locator('.sc-modal')).not.toHaveClass(/\bshow\b/);
  // Quien vuelve a la pestaña decide cuándo seguir: la partida sigue en pausa.
  await expect(page.locator('#btn-pause')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => paused)).toBe(true);
});

test('Rompeladrillos: al girar el móvil la bola no queda fuera del campo', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el campo alto solo existe con puntero táctil en vertical');
  await gotoGame(page, 'arcanoel');
  const tall = await page.evaluate(() => canvas.height);
  expect(tall).toBeGreaterThan(600);
  await page.locator('#game').click();
  await page.locator('#btn-pause').click(); // congela la bola donde la ponemos
  await page.evaluate(() => {
    balls[0].y = canvas.height - 40;
    balls[0].vy = -Math.abs(balls[0].vy || 5);
  });
  const vp = page.viewportSize();
  await page.setViewportSize({ width: vp.height, height: vp.width }); // apaisado
  await expect.poll(() => page.evaluate(() => canvas.height)).toBeLessThan(tall);
  const { y, r, h } = await page.evaluate(() => ({ y: balls[0].y, r: balls[0].r, h: canvas.height }));
  expect(y + r).toBeLessThanOrEqual(h);
});

test('Bloques: el ranking pausa la partida, P no la reanuda detrás y al cerrarlo sigue', async ({ page }) => {
  const errors = collectErrors(page);
  await gotoGame(page, 'tetris');
  expect(await page.evaluate(() => paused)).toBe(false);
  await page.getByRole('button', { name: 'Ranking' }).click();
  await expect(page.locator('.sc-modal')).toHaveClass(/\bshow\b/);
  expect(await page.evaluate(() => paused)).toBe(true);

  const y0 = await page.evaluate(() => current.y);
  await page.keyboard.press('p'); // con el modal abierto no debe reanudar
  await frames(page, 90); // más de un paso de gravedad
  expect(await page.evaluate(() => ({ paused, y: current.y }))).toEqual({ paused: true, y: y0 });

  await page.keyboard.press('Escape'); // cierra el ranking, no la pausa del juego
  await expect(page.locator('.sc-modal')).not.toHaveClass(/\bshow\b/);
  expect(await page.evaluate(() => paused)).toBe(false);
  expect(errors).toEqual([]);
});

test('Bloques: si estaba en pausa, cerrar el ranking no la reanuda', async ({ page }) => {
  await gotoGame(page, 'tetris');
  await page.keyboard.press('p');
  expect(await page.evaluate(() => paused)).toBe(true);
  await page.getByRole('button', { name: 'Ranking' }).click();
  await expect(page.locator('.sc-modal')).toHaveClass(/\bshow\b/);
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.locator('.sc-modal')).not.toHaveClass(/\bshow\b/);
  expect(await page.evaluate(() => paused)).toBe(true);
});

test('Bloques: el fin de partida muestra "Puntuación final: N"', async ({ page }) => {
  await gotoGame(page, 'tetris');
  await page.evaluate(() => endGame());
  await expect(page.locator('#overlay-msg')).toHaveText(/^Puntuación final: \d+$/);
  await expect(page.locator('#final-score')).toBeVisible();
});

test.describe('gestos táctiles en Bloques', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo con pantalla táctil');

  test('tocar el tablero gira la pieza y deslizar hacia abajo la deja caer', async ({ page }) => {
    await gotoGame(page, 'tetris');
    // Pieza T fija: siempre cambia al girar (la O no).
    await page.evaluate(() => {
      current.shape = [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
      ];
      current.x = 3;
      current.y = 0;
    });
    const box = await page.locator('#board').boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 3;
    const shape0 = await page.evaluate(() => JSON.stringify(current.shape));
    await page.touchscreen.tap(cx, cy);
    await expect.poll(() => page.evaluate(() => JSON.stringify(current.shape))).not.toBe(shape0);

    // Deslizar hacia abajo: caída rápida, la pieza se fija y sale otra arriba.
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: cx, y, id: 1 }],
      });
    const placed0 = await page.evaluate(() => grid.flat().filter(Boolean).length);
    await touch('touchStart', cy);
    for (let i = 1; i <= 6; i++) await touch('touchMove', cy + i * 20);
    await touch('touchEnd');
    await expect
      .poll(() => page.evaluate(() => grid.flat().filter(Boolean).length))
      .toBeGreaterThan(placed0);
  });
});
