/* global document, history, KeyboardEvent, MutationObserver, requestAnimationFrame -- dentro de evaluate */
import { test, expect } from '@playwright/test';
import { hallGames } from '../games/portal/catalog.js';
import { ENTER_MS } from '../games/portal/config.js';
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

// Posición del pasillo cuando lleva 10 fotogramas quieto.
const settledScroll = (page) =>
  page.locator('#hallway').evaluate(async (hall) => {
    let last = hall.scrollLeft;
    for (let still = 0; still < 10; still++) {
      await new Promise(requestAnimationFrame);
      if (hall.scrollLeft !== last) still = -1;
      last = hall.scrollLeft;
    }
    return last;
  });

// Los dos juegos externos, sin salir a la red.
const mockExternal = (page) =>
  page.route('https://f3r4lonso.github.io/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Externo</title>' }),
  );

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
  const afterWheel = await settledScroll(page);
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
  await mockExternal(page);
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

test.describe('con pantalla táctil y menos movimiento', () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 839 } });

  for (const id of ['fruitninja', 'mago']) {
    test(`tocar ${id} a medias la abre y conserva el punto`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mockExternal(page);
      await page.goto('/');
      await page.locator('#hallway').evaluate((hall) => {
        hall.scrollLeft = 156;
      });
      const before = await settledScroll(page);
      const box = await cabinet(page, id).boundingBox();
      const left = Math.max(0, box.x);
      const right = Math.min(412, box.x + box.width);
      expect(right - left).toBeLessThan(box.width - 20); // asoma a medias
      // Junto al borde de la ventana: si el pasillo se mueve, el toque cae fuera.
      const x = left === 0 ? 15 : right - 15;
      await page.touchscreen.tap(x, box.y + box.height / 2);
      await expect(page.locator('#game-overlay')).toHaveClass(/open/);
      await page.keyboard.press('Escape');
      await expect(cabinet(page, id)).toBeFocused();
      expect(await settledScroll(page)).toBe(before);
    });
  }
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

// Pulsa la máquina desde la página y mide hasta `.open`: sin la espera de las órdenes de Playwright.
const clickAndTime = (page, id) =>
  cabinet(page, id).evaluate(
    (element) =>
      new Promise((resolve) => {
        const overlay = document.querySelector('#game-overlay');
        const start = performance.now();
        new MutationObserver((_, observer) => {
          if (!overlay.classList.contains('open')) return;
          observer.disconnect();
          resolve(performance.now() - start);
        }).observe(overlay, { attributeFilter: ['class'] });
        element.click();
      }),
  );

// Interrumpe la entrada dos fotogramas después de pulsar, siempre dentro del acercamiento.
const clickAndInterrupt = (page, id, how) =>
  cabinet(page, id).evaluate(async (element, action) => {
    element.click();
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    const moving =
      document.querySelector('#hall').getAnimations().length > 0 &&
      document.querySelectorAll('.coin').length === 1;
    if (action === 'back') history.back();
    else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return moving;
  }, how);

const overlay = (page) => page.locator('#game-overlay');
const gameFrames = (page) => page.locator('#game-container iframe');
const atHallEntry = (page) => expect.poll(() => page.evaluate(() => history.state)).toBeNull();

async function expectHallReady(page) {
  await expect(overlay(page)).not.toHaveClass(/open/);
  await expect(gameFrames(page)).toHaveCount(0);
  await expect(page.locator('.coin')).toHaveCount(0);
  await expect(page.locator('#hallway')).not.toHaveAttribute('inert');
  await expect(page.locator('#controls')).not.toHaveAttribute('inert');
  await expect(page).toHaveURL('/');
  await atHallEntry(page);
}

async function openGame(page, id) {
  await cabinet(page, id).focus();
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
}

async function closeGame(page) {
  await page.keyboard.press('Escape');
  await expectHallReady(page);
}

test('entra en menos de 900 ms', async ({ page }) => {
  await page.goto('/');
  expect(await clickAndTime(page, 'snake')).toBeLessThanOrEqual(ENTER_MS + 250);
  await closeGame(page);
  const moving = await clickAndInterrupt(page, 'snake', 'escape');
  expect(moving).toBe(true);
});

test('la ficha cae en la ranura y la cámara centra la pantalla', async ({ page }) => {
  await page.goto('/');
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await page.waitForTimeout(600);
  const miss = await cabinet(page, 'tetris').evaluate((element) => {
    const middle = (box) => [box.left + box.width / 2, box.top + box.height / 2];
    element.click();
    const coin = document.querySelector('.coin');
    const door = element.querySelector('.door').getBoundingClientRect();
    const fall = coin.getAnimations()[0];
    fall.pause();
    fall.currentTime = 216; // ya ha caído, todavía de frente
    const [x, y] = middle(coin.getBoundingClientRect());
    const inDoor = x > door.left && x < door.right && y > door.top && y < door.bottom;

    const hall = document.querySelector('#hall');
    const view = middle(hall.getBoundingClientRect());
    const zoom = hall.getAnimations()[0];
    zoom.pause();
    zoom.currentTime = 799.9;
    const box = element.getBoundingClientRect();
    return { inDoor, x: Math.abs(box.left + box.width / 2 - view[0]) };
  });
  expect(miss.inDoor).toBe(true);
  expect(miss.x).toBeLessThanOrEqual(12);
});

test('con menos movimiento entra de inmediato, sin ficha', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const state = await cabinet(page, 'snake').evaluate((element) => {
    element.click();
    return {
      open: document.querySelector('#game-overlay').classList.contains('open'),
      coins: document.querySelectorAll('.coin').length,
      moving: document.querySelector('#hall').getAnimations().length,
    };
  });
  expect(state).toEqual({ open: true, coins: 0, moving: 0 });
});

test('doble toque abre uno', async ({ page }) => {
  await page.goto('/');
  const before = await page.evaluate(() => history.length);
  await cabinet(page, 'snake').evaluate((element) => {
    element.click();
    element.click();
  });
  await expect(overlay(page)).toHaveClass(/open/);
  await expect(gameFrames(page)).toHaveCount(1);
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  await closeGame(page);
});

for (const [name, how] of [
  ['Escape', 'escape'],
  ['Atrás', 'back'],
]) {
  test(`${name} durante el acercamiento cancela`, async ({ page }) => {
    await page.goto('/');
    expect(await clickAndInterrupt(page, 'snake', how)).toBe(true);
    await page.waitForTimeout(1200);
    await expectHallReady(page);
    await expect(cabinet(page, 'snake')).toBeFocused();
    expect(await page.locator('#hall').evaluate((hall) => hall.getAnimations().length)).toBe(0);
    await openGame(page, 'snake');
  });
}

test('Atrás cierra el juego', async ({ page }) => {
  await page.goto('/');
  await openGame(page, 'snake');
  await page.goBack();
  await expectHallReady(page);
  await expect(cabinet(page, 'snake')).toBeFocused();
});

test('abrir y cerrar no acumula historial y Adelante no rompe el salón', async ({ page }) => {
  await page.goto('/games/2048/index.html');
  await page.goto('/');
  const before = await page.evaluate(() => history.length);
  for (const id of ['snake', 'tetris', 'snake']) {
    await openGame(page, id);
    await closeGame(page);
  }
  expect(await page.evaluate(() => history.length)).toBe(before + 1);

  await page.evaluate(() => history.forward());
  await page.waitForTimeout(300);
  await expectHallReady(page);
  await openGame(page, 'tetris');
  await page.goBack();
  await expectHallReady(page);
  await page.goBack();
  await expect(page).toHaveURL(/2048/);
});

test('cerrar y abrir seguido deja el juego abierto', async ({ page }) => {
  await page.goto('/');
  await openGame(page, 'snake');
  await cabinet(page, 'tetris').evaluate((element) => {
    document.querySelector('#btn-back').click();
    element.click();
  });
  await expect(overlay(page)).toHaveClass(/open/);
  await page.waitForTimeout(300);
  await expect(page.locator('#overlay-title')).toHaveText('Bloques');
  await expect(gameFrames(page)).toHaveCount(1);
  await page.goBack();
  await expectHallReady(page);
});

for (const modern of [true, false]) {
  const label = modern ? 'con' : 'sin';
  test(`las entradas de un juego no sacan del salón (${label} Navigation API)`, async ({
    page,
  }) => {
    if (!modern) {
      await page.addInitScript(() => {
        Object.defineProperty(globalThis, 'navigation', { value: undefined });
      });
    }
    await page.goto('/games/2048/index.html');
    await page.goto('/');
    for (let i = 0; i < 2; i++) {
      await openGame(page, 'snake');
      await gameFrames(page).evaluate((frame) => {
        frame.contentWindow.history.pushState(null, '', '#a');
        frame.contentWindow.history.pushState(null, '', '#b');
      });
      await page.locator('#btn-back').click();
      await page.waitForTimeout(700);
      await expect(page).toHaveURL('/');
      await expect(overlay(page)).not.toHaveClass(/open/);
      await expect(page.locator('#hallway')).not.toHaveAttribute('inert');
      if (modern) await atHallEntry(page);
    }
    if (!modern) return;
    await page.goBack();
    await expect(page).toHaveURL(/2048/);
  });
}

test('recargar con un juego abierto deja el salón listo', async ({ page }) => {
  await page.goto('/games/2048/index.html');
  await page.goto('/');
  await openGame(page, 'snake');
  await page.reload();
  await expectHallReady(page);
  await openGame(page, 'tetris');
  await closeGame(page);
  await page.goBack();
  await expect(page).toHaveURL(/2048/);
});

test('volver conserva el sitio', async ({ page }) => {
  await page.goto('/');
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await page.waitForTimeout(600);
  // Un punto en el que la máquina no está centrada.
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft += 20;
    return hall.scrollLeft;
  });
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
  await page.evaluate(() =>
    localStorage.setItem('sma_scores_v1_tetris', '[{"name":"Lola","score":4321,"date":1}]'),
  );
  await page.locator('#btn-back').click();
  await expectHallReady(page);
  await expect(cabinet(page, 'tetris')).toBeFocused();
  await expect(cabinet(page, 'tetris').locator('.record')).toHaveText('Tu récord: 4.321');
  expect(Math.abs((await scrollLeft(page)) - before)).toBeLessThanOrEqual(2);
});

// La pantalla completa cambia el tamaño al entrar y lo devuelve después de cerrar.
test('volver de pantalla completa conserva el sitio', async ({ page }) => {
  const size = page.viewportSize();
  await page.goto('/');
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await page.waitForTimeout(600);
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft += 20;
    return hall.scrollLeft;
  });
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
  await page.setViewportSize({ width: size.width, height: size.height + 120 });
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  await page.setViewportSize(size);
  await expect.poll(async () => Math.abs((await scrollLeft(page)) - before)).toBeLessThanOrEqual(2);
});

test('los 15 juegos se abren', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockExternal(page);
  const errors = collectErrors(page);
  await page.goto('/');
  for (const game of hallGames()) {
    await openGame(page, game.id);
    await expect(gameFrames(page)).toHaveAttribute('src', game.path);
    await expect(page.locator('#overlay-title')).toHaveText(game.title);
    await expect(page.locator('#btn-open-tab')).toHaveAttribute('href', game.path);
    await expect(page.locator('.overlay-loading')).toHaveCount(0); // ya ha cargado
    await closeGame(page);
  }
  expect(errors).toEqual([]);
});

test('pasillo inerte con juego abierto', async ({ page }) => {
  await page.goto('/');
  await openGame(page, 'snake');
  await expect(page.locator('#hallway')).toHaveAttribute('inert');
  await expect(page.locator('#controls')).toHaveAttribute('inert');
  await expect(page.locator('#btn-back')).toBeFocused();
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
    await expectNoHorizontalOverflow(page); // durante el acercamiento
    await expect(page.locator('#game-overlay')).toHaveClass(/open/);
    await expectNoHorizontalOverflow(page);
  });
}
