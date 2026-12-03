import { test, expect } from '@playwright/test';
import { hallGames } from '../games/portal/catalog.js';
import { collectErrors, expectNoHorizontalOverflow } from './helpers.mjs';

const SIZES = [
  { width: 360, height: 740 },
  { width: 740, height: 360 },
  { width: 640, height: 300 }, // apaisado con la barra del navegador
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

const cabinet = (page, id) => page.locator(`.cabinet[data-game="${id}"]`);
const scrollLeft = (page) => page.locator('#hallway').evaluate((hall) => hall.scrollLeft);

// Cuánto sobresale de la ventana por cada lado; 0 si cabe entera.
const overhang = (locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const { innerWidth, innerHeight } = globalThis;
    return Math.ceil(
      Math.max(0, -box.left, -box.top, box.right - innerWidth, box.bottom - innerHeight),
    );
  });
const expectInView = (locator) => expect.poll(() => overhang(locator)).toBeLessThanOrEqual(1);

test('el pasillo muestra las 15 máquinas en orden', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('.cabinet')).toHaveCount(15);
  await expect(page.locator('.zone-sign')).toHaveText(['Arcade', 'Puzzle', 'Mesa', 'Cartas']);
  await expect(page.locator('.cabinet .star')).toHaveCount(2);
  await expect(page.locator('.cabinet').getByText('Web externa')).toHaveCount(2);
  await expect(page.locator('.record')).toHaveCount(8);
  const order = await page.locator('.cabinet').evaluateAll((all) => all.map((c) => c.dataset.game));
  expect(order).toEqual(hallGames().map((game) => game.id));
  await expect(page.getByRole('button', { name: /^Jugar a Ajedrez/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('arrastrar no abre', async ({ page }) => {
  await page.goto('/');
  const box = await cabinet(page, 'mago').boundingBox();
  const [x, y] = [box.x + box.width - 40, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 200, y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(150);
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);

  // Soltar sobre la misma máquina tampoco cuenta, pero el teclado abre siempre.
  await cabinet(page, 'arcanoel').focus();
  await expectInView(cabinet(page, 'arcanoel'));
  const home = await cabinet(page, 'arcanoel').boundingBox();
  await page.mouse.move(home.x + 100, y);
  await page.mouse.down();
  await page.mouse.move(home.x + 70, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
  await cabinet(page, 'snake').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
});

test('un toque con temblor de hasta 7 px abre la máquina', async ({ page }) => {
  await page.goto('/');
  await cabinet(page, 'snake').focus();
  await expectInView(cabinet(page, 'snake'));
  const box = await cabinet(page, 'snake').boundingBox();
  await page.mouse.move(box.x + 80, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 84, box.y + 150);
  await page.mouse.up();
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
});

test('rueda y flechas desplazan', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hallway').hover();
  await page.mouse.wheel(0, 900);
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(200);
  const afterWheel = await scrollLeft(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(afterWheel + 100);
});

test('las flechas no mueven el pasillo con un juego abierto', async ({ page }) => {
  await page.goto('/');
  await cabinet(page, 'snake').focus();
  await expectInView(cabinet(page, 'snake'));
  await cabinet(page, 'snake').click();
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  const before = await scrollLeft(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  expect(await scrollLeft(page)).toBe(before);
  await page.keyboard.press('Escape');
  await expect(cabinet(page, 'snake')).toBeFocused();
  expect(await scrollLeft(page)).toBe(before);
});

test('al salir se vuelve al mismo punto aunque la máquina asome a medias', async ({ page }) => {
  await page.goto('/');
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft = hall.querySelector('.cabinet').offsetWidth * 0.6;
    return hall.scrollLeft;
  });
  const box = await cabinet(page, 'mago').boundingBox();
  await page.mouse.click(box.x + box.width - 30, box.y + box.height / 2);
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(cabinet(page, 'mago')).toBeFocused();
  await page.waitForTimeout(300);
  expect(await scrollLeft(page)).toBe(before);
});

test('tabular trae la máquina a la vista', async ({ page }) => {
  await page.goto('/');
  const last = page.locator('.cabinet').last();
  await page.locator('.cabinet').nth(13).focus();
  await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  await expectInView(last);
  await page.keyboard.press('Enter');
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
});

test('girar conserva la máquina', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await cabinet(page, 'go').focus();
  await expectInView(cabinet(page, 'go'));
  await page.setViewportSize({ width: 740, height: 360 });
  await expectInView(cabinet(page, 'go'));
});

test('récords', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sma_extra_best_snake', '1240');
    localStorage.setItem('sma_scores_v1_tetris', '{roto');
    localStorage.setItem('sma_scores_v1_go', '[{"name":"Lola","score":87,"date":1}]');
  });
  await page.goto('/');
  await expect(cabinet(page, 'snake').locator('.record')).toHaveText('Tu récord: 1.240');
  await expect(cabinet(page, 'tetris').locator('.record')).toHaveText('Sin récord');
  await expect(cabinet(page, 'go').locator('.record')).toHaveText('Tu récord: 87');
  await expect(cabinet(page, 'snake')).toHaveAccessibleDescription('Tu récord: 1.240');
});

test('el récord se actualiza al salir del juego', async ({ page }) => {
  await page.goto('/');
  await cabinet(page, 'snake').focus();
  await page.keyboard.press('Enter');
  await page.evaluate(() => localStorage.setItem('sma_extra_best_snake', '55'));
  await page.locator('#btn-back').click();
  await expect(cabinet(page, 'snake').locator('.record')).toHaveText('Tu récord: 55');
});

test('con menos movimiento el pasillo salta sin inercia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('ArrowRight');
  const after = await scrollLeft(page);
  expect(after).toBeGreaterThan(100);
  await page.waitForTimeout(200);
  expect(await scrollLeft(page)).toBe(after);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript hay 15 enlaces', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('noscript a');
    await expect(links).toHaveCount(15);
    await expect(links.first()).toBeVisible();
    for (const [i, game] of hallGames().entries()) {
      await expect(links.nth(i)).toHaveAttribute('href', game.path);
      await expect(links.nth(i)).toHaveText(game.title);
    }
  });
});

for (const size of SIZES) {
  test(`sin desbordamiento en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expectNoHorizontalOverflow(page);
    for (const id of ['mago', 'arcanoel', 'solitaire']) {
      await cabinet(page, id).focus();
      await expectInView(cabinet(page, id)); // la máquina entera, también en apaisado
    }
    const clipped = await page
      .locator('.cabinet-title, .record, .external')
      .evaluateAll((all) =>
        all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      );
    expect(clipped).toEqual([]);
    await cabinet(page, 'solitaire').click();
    await expectNoHorizontalOverflow(page);
  });
}
