/* global window -- el código de page.evaluate corre en el navegador */
import { test, expect } from '@playwright/test';

// Senda Eterna en solitario: escritorio y móvil (proyectos de playwright.config.mjs).
test.describe('Senda Eterna', () => {
  test('elegir Guardiana, colocar una carta, pausar y retirarse muestra el resultado', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/games/senda/?seed=7&cards=nido');
    await page.getByTestId('hero-guardiana').click();
    await expect(page.getByTestId('hero-guardiana')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('start-free').click();

    const board = page.getByTestId('board');
    await expect(board).toBeVisible();
    const cards = page.getByTestId('hand-card');
    await expect(cards).toHaveCount(1);

    // Pausa primero: así la partida no avanza mientras se coloca la carta.
    await page.getByTestId('btn-pause').click();
    await expect(page.getByTestId('btn-pause')).toHaveAttribute('aria-pressed', 'true');

    // Un tramo del camino cualquiera (no la hoguera): se pregunta a la simulación, no se adivina.
    const target = await page.evaluate(() => {
      const { path } = window.Senda.run.state.map;
      return path[3];
    });
    await cards.first().click();
    const box = await board.boundingBox();
    await page.mouse.click(
      box.x + ((target.x + 0.5) / 21) * box.width,
      box.y + ((target.y + 0.5) / 12) * box.height,
    );
    await expect(cards).toHaveCount(0);
    const log = await page.evaluate(() => window.Senda.run.actionLog);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ type: 'place', card: 0, x: target.x, y: target.y });
    await expect(page.locator('#hud-boss')).toHaveText('1/40');

    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    if (!(await page.getByTestId('result').isVisible())) await retreat.click(); // fuera de la hoguera pide confirmar
    await expect(page.getByTestId('result')).toBeVisible();
    await expect(page.locator('#result-title')).toHaveText('Te retiraste');

    expect(errors).toEqual([]);
  });

  test('el invocador arranca y avanza con la simulación', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/');
    await page.getByTestId('hero-invocador').click();
    await page.getByTestId('start-free').click();
    await expect.poll(() => page.evaluate(() => window.Senda.run.state.tick)).toBeGreaterThan(5);
    await expect(page.getByTestId('btn-skill')).toHaveAttribute('aria-disabled', 'true');
    expect(errors).toEqual([]);
  });

  test('en localhost, ?cards= reparte varias cartas al empezar', async ({ page }) => {
    await page.goto('/games/senda/?cards=nido,torre');
    await page.getByTestId('start-free').click();
    await expect(page.getByTestId('hand-card')).toHaveCount(2);
  });
});
