/* global AudioContext, CSSAnimation, document, getComputedStyle, history, innerHeight, innerWidth, Scores, KeyboardEvent, MutationObserver, OscillatorNode, requestAnimationFrame -- dentro de evaluate */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { bossLines } from '../games/portal/boss-lines.js';
import { djLines, intros } from '../games/portal/dj-lines.js';
import { TRACKS } from '../games/portal/dj-music.js';
import { games, hallGames, playersLabel, searchGames } from '../games/portal/catalog.js';
import { ENTER_MS } from '../games/portal/config.js';
import { stations } from '../games/portal/layout.js';
import { searchSpecies } from '../games/portal/pokedex/search.js';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

const SIZES = [
  { width: 360, height: 740 },
  { width: 740, height: 360 },
  { width: 640, height: 300 }, // apaisado con la barra del navegador
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

// En la entrada atiende alguien al azar: estas pruebas fijan al jefe salvo que pidan a otro.
const setDesk = (page, who) =>
  page.addInitScript((desk) => {
    try {
      sessionStorage.setItem('sma_portal_desk', desk);
    } catch {
      // Hay pruebas sin almacenamiento: ahí atiende cualquiera.
    }
  }, who);
test.beforeEach(({ page }) => setDesk(page, 'boss'));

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

// Espera N fotogramas de la página, para probar que algo NO ocurre sin un sueño de reloj real.
const afterFrames = (page, frames = 30) =>
  page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let left = count;
        const tick = () => (--left > 0 ? requestAnimationFrame(tick) : resolve());
        requestAnimationFrame(tick);
      }),
    frames,
  );

// Los juegos externos, sin salir a la red.
const mockExternal = (page) =>
  page.route(
    /^https:\/\/(?:f3r4lonso\.github\.io|element-td-production-fccbddc2\.up\.railway\.app)\//,
    (route) =>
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

test('el pasillo muestra las 21 máquinas en orden, sin Truco ni Solitario', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);
  // Truco y Solitario están en la caja de objetos perdidos: Cartas se queda sin máquinas.
  await expect(page.locator('.cabinet')).toHaveCount(21);
  expect(hallGames()).toHaveLength(21);
  await expect(
    page.locator('.cabinet[data-game="truco"], .cabinet[data-game="solitaire"]'),
  ).toHaveCount(0);
  await expect(page.locator('.zone-sign')).toHaveText(['Arcade', 'Puzzle', 'Mesa']);
  // «Nosotros» cierra el pasillo, ahora detrás de Hundir la flota.
  expect(stations.at(-1).type).toBe('about');
  expect(stations.at(-2).id).toBe('battleship');
  await expect(page.locator('.cabinet').last()).toHaveAttribute('data-game', 'battleship');
  await expect(page.locator('.cabinet .star')).toHaveCount(3);
  await expect(page.locator('.cabinet').getByText('Web externa')).toHaveCount(7);
  await expect(page.locator('.record')).toHaveCount(9);
  const order = await page.locator('.cabinet').evaluateAll((all) => all.map((c) => c.dataset.game));
  expect(order).toEqual(stations.filter(({ type }) => type === 'cabinet').map(({ id }) => id));
  const arrakisIndex = order.indexOf('laberinto-arrakis');
  expect(arrakisIndex).toBeGreaterThan(-1);
  expect(order[arrakisIndex + 1]).toBe('go');
  await expect(cabinet(page, 'laberinto-arrakis')).toHaveAccessibleName(
    /^Jugar a Laberinto de Arrakis\. Mesa\. 1-4 jugadores\./,
  );
  await expect(page.getByRole('button', { name: /^Jugar a Ajedrez/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('arrastrar no abre', async ({ page }) => {
  await enterHall(page);
  const box = await cabinet(page, 'mago').boundingBox();
  const [x, y] = [box.x + box.width - 40, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 200, y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(150);
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);

  // Soltar sobre la misma máquina tampoco cuenta, pero el teclado abre siempre.
  // Un foco dado tras el ratón no trae la máquina a la vista (es foco de puntero): se trae aquí,
  // porque dónde queda tras el arrastre depende de lo que haya antes en el pasillo.
  await cabinet(page, 'arcanoel').focus();
  await cabinet(page, 'arcanoel').scrollIntoViewIfNeeded();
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
  await enterHall(page);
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
  await enterHall(page);
  await page.locator('#hallway').hover();
  await page.mouse.wheel(0, 900);
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(200);
  const afterWheel = await settledScroll(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(afterWheel + 100);
});

test('las flechas no mueven el pasillo con un juego abierto', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'snake').focus();
  await expectInView(cabinet(page, 'snake'));
  await cabinet(page, 'snake').click();
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  const before = await scrollLeft(page);
  await page.keyboard.press('ArrowRight');
  await settledScroll(page);
  expect(await scrollLeft(page)).toBe(before);
  await page.keyboard.press('Escape');
  await expect(cabinet(page, 'snake')).toBeFocused();
  expect(await scrollLeft(page)).toBe(before);
});

test('al salir se vuelve al mismo punto aunque la máquina asome a medias', async ({ page }) => {
  await mockExternal(page);
  await enterHall(page);
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft = hall.querySelector('.cabinet').offsetWidth * 0.6;
    return hall.scrollLeft;
  });
  const box = await cabinet(page, 'mago').boundingBox();
  await page.mouse.click(box.x + box.width - 30, box.y + box.height / 2);
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(cabinet(page, 'mago')).toBeFocused();
  await settledScroll(page);
  expect(await scrollLeft(page)).toBe(before);
});

test.describe('con pantalla táctil y menos movimiento', () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 839 } });

  for (const id of ['element-td', 'mago']) {
    test(`tocar ${id} a medias la abre y conserva el punto`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mockExternal(page);
      await enterHall(page);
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
  await enterHall(page);
  const last = page.locator('.cabinet').last();
  await page.locator('.cabinet').nth(-2).focus();
  // Entre las dos últimas máquinas está Morry: él y su botón.
  await page.keyboard.press('Tab');
  await expect(page.locator('.hall-hacker-body')).toBeFocused();
  await expectInView(page.locator('.hall-hacker-body'));
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Aceptar el reto' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  await expectInView(last);
  await page.keyboard.press('Enter');
  await expect(page.locator('#game-overlay')).toHaveClass(/open/);
});

test('girar conserva la máquina', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await enterHall(page);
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
  await enterHall(page);
  await expect(cabinet(page, 'snake').locator('.record')).toHaveText('Tu récord: 1.240');
  await expect(cabinet(page, 'tetris').locator('.record')).toHaveText('Sin récord');
  await expect(cabinet(page, 'go').locator('.record')).toHaveText('Tu récord: 87');
  await expect(cabinet(page, 'snake')).toHaveAccessibleDescription('Tu récord: 1.240');
});

test('el récord se actualiza al salir del juego', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'snake').focus();
  await page.keyboard.press('Enter');
  await page.evaluate(() => localStorage.setItem('sma_extra_best_snake', '55'));
  await page.locator('#btn-back').click();
  await expect(cabinet(page, 'snake').locator('.record')).toHaveText('Tu récord: 55');
});

test('con menos movimiento el pasillo salta sin inercia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await page.keyboard.press('ArrowRight');
  const after = await scrollLeft(page);
  expect(after).toBeGreaterThan(100);
  await settledScroll(page);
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
  await enterHall(page);
  expect(await clickAndTime(page, 'snake')).toBeLessThanOrEqual(ENTER_MS + 250);
  await closeGame(page);
  const moving = await clickAndInterrupt(page, 'snake', 'escape');
  expect(moving).toBe(true);
});

test('la ficha cae en la ranura y la cámara centra la pantalla', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await settledScroll(page);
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
  await enterHall(page);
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
  await enterHall(page);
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
    await enterHall(page);
    expect(await clickAndInterrupt(page, 'snake', how)).toBe(true);
    await afterFrames(page, ENTER_MS / 8); // más que la cámara y la ficha: nada queda a medias
    await expectHallReady(page);
    await expect(cabinet(page, 'snake')).toBeFocused();
    expect(await page.locator('#hall').evaluate((hall) => hall.getAnimations().length)).toBe(0);
    await openGame(page, 'snake');
  });
}

test('Atrás cierra el juego', async ({ page }) => {
  await enterHall(page);
  await openGame(page, 'snake');
  await page.goBack();
  await expectHallReady(page);
  await expect(cabinet(page, 'snake')).toBeFocused();
});

test('abrir y cerrar no acumula historial y Adelante no rompe el salón', async ({ page }) => {
  await page.goto('/games/2048/index.html');
  await enterHall(page);
  const before = await page.evaluate(() => history.length);
  for (const id of ['snake', 'tetris', 'snake']) {
    await openGame(page, id);
    await closeGame(page);
  }
  expect(await page.evaluate(() => history.length)).toBe(before + 1);

  await page.evaluate(() => history.forward());
  await afterFrames(page, 20);
  await expectHallReady(page);
  await openGame(page, 'tetris');
  await page.goBack();
  await expectHallReady(page);
  await page.goBack();
  await expect(page).toHaveURL(/2048/);
});

test('cerrar y abrir seguido deja el juego abierto', async ({ page }) => {
  await enterHall(page);
  await openGame(page, 'snake');
  await cabinet(page, 'tetris').evaluate((element) => {
    document.querySelector('#btn-back').click();
    element.click();
  });
  await expect(overlay(page)).toHaveClass(/open/);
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
    await enterHall(page);
    for (let i = 0; i < 2; i++) {
      await openGame(page, 'snake');
      await gameFrames(page).evaluate((frame) => {
        frame.contentWindow.history.pushState(null, '', '#a');
        frame.contentWindow.history.pushState(null, '', '#b');
      });
      await page.locator('#btn-back').click();
      await expect(overlay(page)).not.toHaveClass(/open/);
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
  await enterHall(page);
  await openGame(page, 'snake');
  await page.reload();
  await expectHallReady(page);
  await openGame(page, 'tetris');
  await closeGame(page);
  await page.goBack();
  await expect(page).toHaveURL(/2048/);
});

test('volver conserva el sitio', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await settledScroll(page);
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
  await enterHall(page);
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await settledScroll(page);
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft += 20;
    return hall.scrollLeft;
  });
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
  await page.setViewportSize({ width: size.width, height: size.height + 120 });
  await expect.poll(() => page.evaluate(() => innerHeight)).toBe(size.height + 120);
  await afterFrames(page, 6); // el redimensionado ya llegó al salón
  await page.keyboard.press('Escape');
  await page.setViewportSize(size);
  await expect.poll(async () => Math.abs((await scrollLeft(page)) - before)).toBeLessThanOrEqual(2);
});

test('Bastión de los Seis se abre dentro del portal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockExternal(page);
  await enterHall(page);
  await openGame(page, 'element-td');
  await expect(gameFrames(page)).toHaveAttribute(
    'src',
    'https://element-td-production-fccbddc2.up.railway.app/',
  );
  await expect(page.locator('#overlay-title')).toHaveText('Bastión de los Seis');
});

test('Mundial 2026 elimina el iframe al salir y vuelve al menú al reabrir', async ({
  page,
  isMobile,
}) => {
  const url = 'https://f3r4lonso.github.io/mundial-2026/';
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><button style="position:fixed;inset:45% auto auto 45%" onclick="this.textContent='Partido'">Jugar</button>`,
    }),
  );
  await enterHall(page);
  await expect(cabinet(page, 'mundial-2026')).toHaveCount(1);
  const tv = page.locator(
    '.station:has(.hall-boss) + .station > .cabinet[data-game="mundial-2026"]',
  );
  await expect(tv).toHaveAccessibleName(/Tele del jefe/);
  await expect(tv.locator('.screen')).toHaveCount(1);
  const frame = gameFrames(page);
  const button = frame.contentFrame().getByRole('button');
  await openGame(page, 'mundial-2026');
  if (isMobile) {
    await expect(overlay(page)).toHaveClass(/immersive/);
    await expect(page.locator('#overlay-title')).toBeHidden();
    await expect(page.locator('.coin')).toHaveCount(0);
  } else {
    await expect(overlay(page)).not.toHaveClass(/immersive/);
  }
  await expect(frame).toHaveAttribute('src', url);
  await button.click();
  await expect(button).toHaveText('Partido');
  await page.locator('#btn-back').click();
  await expect(frame).toHaveCount(0);
  await expect(overlay(page)).not.toHaveClass(/immersive/);
  await expectHallReady(page);
  await openGame(page, 'mundial-2026');
  await expect(frame).toHaveAttribute('src', url);
  await expect(button).toHaveText('Jugar');
  await closeGame(page);
});

test('los 23 juegos se abren (21 máquinas y 2 desde el plano)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockExternal(page);
  const errors = collectErrors(page);
  await enterHall(page);
  for (const game of hallGames()) {
    await openGame(page, game.id);
    await expect(gameFrames(page)).toHaveAttribute('src', game.path);
    await expect(page.locator('#overlay-title')).toHaveText(game.title);
    await expect(page.locator('#btn-open-tab')).toHaveAttribute('href', game.path);
    if (game.id === 'fruitninja') {
      const url = 'https://f3r4lonso.github.io/fruit-ninja/';
      await expect(gameFrames(page)).toHaveAttribute('src', url);
      await expect(page.locator('#btn-open-tab')).toHaveAttribute('href', url);
    }
    await expect(page.locator('.overlay-loading')).toHaveCount(0); // ya ha cargado
    if (game.id === 'laberinto-arrakis') {
      await expect(
        gameFrames(page).contentFrame().getByRole('button', { name: 'Empezar partida', exact: true }),
      ).toBeVisible();
    }
    if (game.id === 'dungeons-loop') {
      // Cerrar antes aborta la carga de sus módulos.
      await expect
        .poll(() => gameFrames(page).evaluate((frame) => frame.contentWindow.Senda3D?.state?.tick > 0))
        .toBe(true);
    }
    if (game.id === 'baker-woman') {
      // Sus imágenes se precargan tras `load`: hasta que sale el menú, cerrar aborta peticiones.
      await expect
        .poll(() =>
          gameFrames(page)
            .first()
            .evaluate((frame) => frame.contentWindow.gGameEngine?.menu?.visible === true),
        )
        .toBe(true);
      await page
        .frame({ url: /\/games\/baker-woman\/index\.html$/ })
        .waitForLoadState('networkidle');
    }
    await closeGame(page);
  }
  // Truco y Solitario no tienen máquina: se abren desde el plano (y desde la caja, en lost.spec).
  for (const game of games.filter((entry) => entry.place === 'lost')) {
    await page.getByRole('button', { name: 'Plano', exact: true }).click();
    await page.locator(`.plan-game[data-game="${game.id}"] .plan-play`).click();
    await expect(overlay(page)).toHaveClass(/open/);
    await expect(gameFrames(page)).toHaveAttribute('src', game.path);
    await expect(page.locator('#overlay-title')).toHaveText(game.title);
    await expect(page.locator('.overlay-loading')).toHaveCount(0);
    if (game.id === 'truco') {
      await expect(
        page.frameLocator('#game-container iframe').getByRole('button', { name: /15 puntos/ }),
      ).toBeEnabled();
    }
    await closeGame(page);
    await expect(page.locator('#btn-lost')).toBeFocused();
  }
  expect(errors).toEqual([]);
});

// Los juegos de otros dominios van en un iframe con sandbox: pueden ejecutarse, guardar sus datos,
// abrir ventanas y pedir el puntero, pero no mover la pestaña del salón (sin `allow-top-navigation*`).
const EXTERNAL_SANDBOX = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
  'allow-modals',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-pointer-lock',
];

test('los juegos externos van con sandbox sin navegar la pestaña y los locales sin él', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockExternal(page);
  await enterHall(page);
  let externals = 0;
  for (const game of hallGames()) {
    await openGame(page, game.id);
    const frame = gameFrames(page);
    if (game.external) {
      externals++;
      const tokens = (await frame.getAttribute('sandbox')).split(/\s+/).sort();
      expect(tokens, game.title).toEqual([...EXTERNAL_SANDBOX].sort());
      expect(tokens.filter((token) => token.includes('top-navigation'))).toEqual([]);
      await expect(frame).toHaveAttribute('allow', 'fullscreen');
    } else {
      await expect(frame, game.title).not.toHaveAttribute('sandbox');
      await expect(frame).toHaveAttribute('allow', 'fullscreen');
    }
    await closeGame(page);
  }
  expect(externals).toBe(7);
});

test('el enlace de pestaña nueva no da acceso al salón y la pantalla completa sigue funcionando', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockExternal(page);
  await enterHall(page);
  const link = page.locator('#btn-open-tab');
  await expect(link).toHaveAttribute('target', '_blank');
  const initial = ((await link.getAttribute('rel')) ?? '').split(/\s+/);
  expect(initial).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
  await openGame(page, 'element-td');
  const opened = ((await link.getAttribute('rel')) ?? '').split(/\s+/);
  expect(opened).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute(
    'href',
    'https://element-td-production-fccbddc2.up.railway.app/',
  );
  // La pantalla completa se pide al panel, no al iframe, y no la afecta el sandbox.
  await page.locator('#btn-overlay-fullscreen').click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.id ?? null))
    .toBe('game-overlay');
  await page.locator('#btn-overlay-fullscreen').click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
});

test('pasillo inerte con juego abierto', async ({ page }) => {
  await enterHall(page);
  await openGame(page, 'snake');
  await expect(page.locator('#hallway')).toHaveAttribute('inert');
  await expect(page.locator('#controls')).toHaveAttribute('inert');
  await expect(page.locator('#btn-back')).toBeFocused();
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript hay 23 enlaces en el orden del catálogo por zonas', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('noscript a');
    await expect(links).toHaveCount(23);
    await expect(links.first()).toBeVisible();
    await expect(page.locator('#entrance')).toBeHidden();
    await links.last().click({ trial: true }); // nada lo tapa
    const listedGames = [...hallGames(), ...games.filter((game) => game.place === 'lost')];
    for (const [i, game] of listedGames.entries()) {
      await expect(links.nth(i)).toHaveAttribute('href', game.path);
      await expect(links.nth(i)).toHaveText(game.title);
    }
  });
});

for (const size of SIZES) {
  test(`sin desbordamiento en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await enterHall(page);
    await expectNoHorizontalOverflow(page);
    for (const id of ['mago', 'arcanoel', 'battleship']) {
      await cabinet(page, id).focus();
      await expectInView(cabinet(page, id)); // la máquina entera, también en apaisado
    }
    await page.evaluate(() => document.fonts.ready); // con la tipografía final, no con la de repuesto
    const clipped = await page
      .locator('.cabinet-title, .record, .external')
      .evaluateAll((all) =>
        all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      );
    expect(clipped).toEqual([]);
    await cabinet(page, 'battleship').click(); // la última del pasillo
    await expectNoHorizontalOverflow(page); // durante el acercamiento
    await expect(page.locator('#game-overlay')).toHaveClass(/open/);
    await expectNoHorizontalOverflow(page);
  });
}

// Mantener Enter repite la pulsación: abriría y cerraría el juego sin parar.
test('mantener Enter abre el juego una sola vez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await cabinet(page, 'snake').focus();
  await page.keyboard.down('Enter');
  await expect(page.locator('#btn-back')).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
  await page.keyboard.up('Enter');
  await page.keyboard.down('Enter');
  await expect(cabinet(page, 'snake')).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(overlay(page)).not.toHaveClass(/open/);
  await page.keyboard.up('Enter');
  await expectHallReady(page);
});

// El punto guardado al abrir un juego solo vale hasta que alguien se mueve.
test('moverse olvida el punto guardado al abrir un juego', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const size = page.viewportSize();
  await enterHall(page);
  await page.locator('#hallway').press('ArrowRight');
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft += 30;
  });
  await openGame(page, 'tetris');
  await closeGame(page);
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await cabinet(page, 'snake').focus();
  await cabinet(page, 'tetris').focus();
  await page.setViewportSize({ width: size.width, height: size.height + 120 });
  await settledScroll(page);
  await page.setViewportSize(size);
  // Centrada, y no 30 px más allá, donde estaba al abrir el juego.
  const offCentre = () =>
    cabinet(page, 'tetris').evaluate((element) => {
      const box = element.getBoundingClientRect();
      const hall = document.querySelector('#hallway');
      return Math.abs(box.left + box.width / 2 - hall.clientWidth / 2);
    });
  await expect.poll(offCentre).toBeLessThanOrEqual(2);
});

test('en móvil apaisado la barra del juego es fina y se puede tocar', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await enterHall(page);
  await openGame(page, 'snake');
  expect((await page.locator('.overlay-toolbar').boundingBox()).height).toBeLessThanOrEqual(52);
  for (const button of await page.locator('.overlay-toolbar .push').all()) {
    const box = await button.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
});

const bell = (page) => page.getByRole('button', { name: 'Tocar el timbre' });
const nameField = (page) => page.getByLabel('Tu nombre');
const giveName = (page) => page.getByRole('button', { name: 'Dar nombre' });
const passButton = (page) => page.getByRole('button', { name: 'Entrar al salón' });
const soundButton = (page) => page.getByRole('button', { name: 'Sonido' });
const backToDesk = (page) => page.getByRole('button', { name: 'Volver a la entrada' });
const bossSays = (page) => page.locator('#boss-says');
const storedName = (page) => page.evaluate(() => localStorage.getItem('sma_player_name'));

async function wakeBoss(page) {
  await bell(page).click();
  await bell(page).click();
  await expect(nameField(page)).toBeFocused();
}

async function expectInHall(page) {
  await expect(page.locator('#hallway')).not.toHaveAttribute('inert');
  await expect(page.locator('#entrance')).toHaveAttribute('inert', '');
  await expect(page.locator('#entrance')).toBeHidden();
  await expect(backToDesk(page)).toBeVisible();
}

async function expectDeskControls(page) {
  const active = page.locator('#controls > :not([inert])');
  await expect(active).toHaveCount(2);
  await expect(active.and(page.locator('#btn-sound'))).toHaveAccessibleName('Sonido');
  await expect(active.and(page.locator('#btn-lost'))).toHaveAccessibleName('Objetos perdidos');
  await expect(page.locator('#controls').getByRole('button')).toHaveCount(2);
}

for (const [who, label] of [
  ['dj', /^DJ Gengis/],
  ['hacker', /^Morry/],
]) {
  test(`en la entrada también atiende ${who}: hace caso al segundo timbrazo y deja pasar`, async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await setDesk(page, who);
    await page.goto('/');
    const art = page.locator('.boss-art');
    await expect(art).toHaveAttribute('aria-label', label);
    await expect(page.locator('.boss [data-part="sleep"]')).toBeVisible();
    const before = await bossSays(page).textContent();
    const nose = page.getByRole('button', { name: 'Apretarle la nariz' });
    await nose.click();
    await expect(bossSays(page)).not.toHaveText(before);
    const drawn = await page.locator('.boss [data-part="nose"]').boundingBox();
    const target = await nose.boundingBox();
    const centre = (box) => [box.x + box.width / 2, box.y + box.height / 2];
    centre(drawn).forEach((at, axis) =>
      expect(Math.abs(at - centre(target)[axis])).toBeLessThan(12),
    );
    await bell(page).click();
    await expect(nameField(page)).toBeHidden();
    await bell(page).click();
    await expect(page.locator('.boss [data-part="sleep"]')).toBeHidden();
    await giveName(page).click();
    await expect(bossSays(page)).toContainText('Escribe');
    await nameField(page).fill('Lola');
    await page.keyboard.press('Enter');
    await expect(bossSays(page)).toContainText('«aloL»');
    await expect(bossSays(page)).toContainText('«Lola»');
    await passButton(page).click();
    await expect(page.locator('#entrance')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('el sorteo de la entrada alcanza a los tres', async ({ browser }) => {
  for (const [value, who] of [
    [0, 'boss'],
    [0.5, 'dj'],
    [0.99, 'hacker'],
  ]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript((fixed) => (Math.random = () => fixed), value);
    await page.goto('/');
    await expect(page.locator('.boss')).toHaveAttribute('data-desk', who);
    await context.close();
  }
});

test('primera visita', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  await expect(page.locator('[inert] #boss-says, [inert] .boss')).toHaveCount(0);
  await expectDeskControls(page);
  await expect(soundButton(page)).toBeVisible();
  await bell(page).click();
  await expect(nameField(page)).toBeHidden();
  await bell(page).click();
  await giveName(page).click();
  await expect(nameField(page)).toBeFocused();
  await expect(bossSays(page)).toContainText('Escribe');
  await nameField(page).fill('<b>Lola</b>');
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText('<b>Lola</b>');
  await expect(bossSays(page)).toContainText('>b/<aloL>b<');
  await expect(bossSays(page)).toHaveAttribute('role', 'status');
  await passButton(page).click();
  await expectInHall(page);
  await expect(page.locator('.cabinet:focus')).toHaveCount(1);
  expect(await storedName(page)).toBe('<b>Lola</b>');
  expect(errors).toEqual([]);
});

test('un nombre de espacios no vale', async ({ page }) => {
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill('   ');
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText('Escribe');
  await expect(nameField(page)).toBeFocused();
  await expect(passButton(page)).toBeHidden();
  expect(await storedName(page)).toBeNull();
});

for (const segmenter of [true, false]) {
  test(`el nombre al revés no parte letras (${segmenter ? 'con' : 'sin'} Segmenter)`, async ({
    page,
  }) => {
    if (!segmenter) {
      await page.addInitScript(() => {
        Intl.Segmenter = undefined;
      });
    }
    await page.goto('/');
    await wakeBoss(page);
    await nameField(page).fill(segmenter ? 'José \u{1F467}\u{1F3FD}' : 'José \u{1F467}');
    await page.keyboard.press('Enter');
    await expect(bossSays(page)).toContainText(
      segmenter ? '«\u{1F467}\u{1F3FD} ésoJ»' : '«\u{1F467} ésoJ»',
    );
  });
}

test('la nariz se puede apretar', async ({ page }) => {
  await page.goto('/');
  const nose = page.getByRole('button', { name: 'Apretarle la nariz' });
  const asleep = await bossSays(page).textContent();
  await nose.click();
  await expect(bossSays(page)).not.toHaveText(asleep);
  await expect(nameField(page)).toBeHidden(); // apretarla no lo despierta
  const drawn = await page.locator('.boss [data-part="nose"] ellipse').first().boundingBox();
  const box = await nose.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  expect(Math.abs(box.x + box.width / 2 - drawn.x - drawn.width / 2)).toBeLessThanOrEqual(4);
  expect(Math.abs(box.y + box.height / 2 - drawn.y - drawn.height / 2)).toBeLessThanOrEqual(8);
});

test('quien vuelve entra con un toque', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sma_player_name', 'Lola'));
  await page.goto('/');
  await expect(bossSays(page)).toContainText('Lola');
  await expect(nameField(page)).toBeHidden();
  await passButton(page).click();
  await expectInHall(page);
});

test('"Anonimo" guardado por un récord no cuenta como nombre', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('sma_player_name', 'Anonimo'));
  await page.reload();
  await expect(passButton(page)).toBeHidden();
  await wakeBoss(page);
  await expect(nameField(page)).toHaveValue('');
  await nameField(page).fill('Anonimo'); // escrito a propósito vale durante la visita
  await page.keyboard.press('Enter');
  await passButton(page).click();
  await expectInHall(page);
  await backToDesk(page).click();
  await expect(nameField(page)).toHaveValue('Anonimo');
});

test('recargar va directo al pasillo y al mismo punto', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'checkers').focus();
  await expectInView(cabinet(page, 'checkers'));
  const spot = () => page.evaluate(() => sessionStorage.getItem('sma_portal_spot'));
  await page.setViewportSize({ width: 412, height: 800 }); // la máquina queda centrada
  await expect.poll(spot).toBe('checkers');
  const before = await settledScroll(page);
  expect(before).toBeGreaterThan(500);
  await page.reload();
  await expectInHall(page);
  expect(Math.abs((await settledScroll(page)) - before)).toBeLessThanOrEqual(2);
});

test('un punto guardado desconocido no rompe nada', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => sessionStorage.setItem('sma_portal_spot', 'no"existe'));
  await enterHall(page);
  await expectInHall(page);
  expect(await scrollLeft(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('cambiar nombre sale relleno y no pierde el sitio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await cabinet(page, 'tetris').focus();
  await expectInView(cabinet(page, 'tetris'));
  const before = await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft += 20;
    return hall.scrollLeft;
  });
  await settledScroll(page);
  await backToDesk(page).click();
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  await expect(nameField(page)).toHaveValue('Lola');
  await passButton(page).click(); // sin cambiar nada
  await expectInHall(page);
  expect(Math.abs((await settledScroll(page)) - before)).toBeLessThanOrEqual(2);

  await backToDesk(page).click();
  await nameField(page).fill('Pepa');
  await giveName(page).click();
  await expect(bossSays(page)).toContainText('Pepa');
  await passButton(page).click();
  await expectInHall(page);
  expect(await storedName(page)).toBe('Pepa');
  expect(Math.abs((await settledScroll(page)) - before)).toBeLessThanOrEqual(2);
});

test('almacenamiento bloqueado', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    const { Storage } = globalThis;
    Storage.prototype.setItem = Storage.prototype.getItem = () => {
      throw new Error('bloqueado');
    };
  });
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill('Lola');
  await page.keyboard.press('Enter');
  await passButton(page).click();
  await expectInHall(page);
  await backToDesk(page).click();
  await expect(nameField(page)).toHaveValue('Lola');
  expect(errors).toEqual([]);
});

test('el nombre se corta justo a las 14 letras, al teclear y en lo que se guarda', async ({
  page,
}) => {
  await page.goto('/');
  await wakeBoss(page);
  await page.keyboard.type('ABCDEFGHIJKLMN'); // 14: caben
  await expect(nameField(page)).toHaveValue('ABCDEFGHIJKLMN');
  await page.keyboard.type('OPQ'); // la 15.ª ya no entra
  await expect(nameField(page)).toHaveValue('ABCDEFGHIJKLMN');
  await nameField(page).fill('Ana María Fernández de la Vega');
  await expect(nameField(page)).toHaveValue('Ana María Fern');
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText('«Ana María Fern»');
  await passButton(page).click();
  await expectInHall(page);
  expect(await storedName(page)).toBe('Ana María Fern');
  await backToDesk(page).click();
  await expect(nameField(page)).toHaveValue('Ana María Fern');
});

test('un nombre de derecha a izquierda se guarda y se lee del revés sin partir letras', async ({
  page,
}) => {
  const errors = collectErrors(page);
  const hebrew = 'שלום'; // שלום
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill(hebrew);
  await expect(nameField(page)).toHaveValue(hebrew);
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText(`«${[...hebrew].reverse().join('')}»`);
  await expect(bossSays(page)).toContainText(`«${hebrew}»`);
  await passButton(page).click();
  await expectInHall(page);
  expect(await storedName(page)).toBe(hebrew);
  await page.reload();
  await expectInHall(page);
  expect(errors).toEqual([]);
});

test('con sessionStorage roto la entrada sigue ahí tras recargar y no falla', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    const { Storage, sessionStorage } = globalThis;
    const { getItem, setItem } = Storage.prototype;
    Storage.prototype.getItem = function (key) {
      if (this === sessionStorage) throw new Error('bloqueado');
      return getItem.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage) throw new Error('bloqueado');
      return setItem.call(this, key, value);
    };
  });
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill('Lola');
  await page.keyboard.press('Enter');
  await passButton(page).click();
  await expectInHall(page);
  expect(await storedName(page)).toBe('Lola'); // el nombre sí se guarda: es localStorage
  await page.reload();
  await expect(passButton(page)).toBeVisible(); // sin sesión, otra vez en el mostrador, ya con nombre
  await expect(bossSays(page)).toContainText('Lola');
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  await passButton(page).click();
  await expectInHall(page);
  expect(errors).toEqual([]);
});

test('en el mostrador Escape y Atrás no atrapan ni rompen nada', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/games/2048/index.html');
  await page.goto('/');
  await expect(bell(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bell(page)).toBeVisible();
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  await wakeBoss(page);
  await page.keyboard.type('Lo');
  await page.keyboard.press('Escape');
  await expect(nameField(page)).toHaveValue('Lo'); // Escape no borra ni cierra el formulario
  await expect(nameField(page)).toBeVisible();
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => history.state)).toBeNull();
  await page.goBack(); // el mostrador no deja entradas de historial: se sale a la página anterior
  await expect(page).toHaveURL(/games\/2048/);
  await page.goForward();
  await expect(bell(page)).toBeVisible();
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  expect(errors).toEqual([]);
});

test('el nombre llega a los récords', async ({ page }) => {
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill('Lola');
  await page.keyboard.press('Enter');
  await passButton(page).click();
  await page.goto('/games/tetris/');
  await page.evaluate(() => Scores.showResult('tetris', 10, ''));
  await expect(page.locator('.sc-form input')).toHaveValue('Lola');
});

test('enlace directo', async ({ page }) => {
  await page.goto('/games/chess/');
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#entrance')).toHaveCount(0);
});

test('la entrada funciona con teclado y mantener Enter no se salta pasos', async ({ page }) => {
  await page.goto('/');
  await bell(page).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // repetición
  await expect(nameField(page)).toBeHidden();
  await page.keyboard.up('Enter');
  await page.keyboard.press('Enter');
  await expect(nameField(page)).toBeFocused();
  await page.keyboard.type('Lola');
  await page.keyboard.down('Enter');
  await expect(passButton(page)).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  await page.keyboard.up('Enter');
  await page.keyboard.press('Enter');
  await expectInHall(page);
});

test('con menos movimiento la puerta no se desliza ni el jefe respira', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('sma_player_name', 'Lola'));
  await page.goto('/');
  const running = await passButton(page).evaluate((button) => {
    const entrance = document.querySelector('#entrance');
    const breathing = entrance.getAnimations({ subtree: true }).length;
    button.click();
    return [breathing, entrance.getAnimations({ subtree: true }).length];
  });
  expect(running).toEqual([0, 0]);
  await expectInHall(page);
});

test('sonido apagado', async ({ page }) => {
  await page.addInitScript(() => {
    globalThis.audioContexts = 0;
    globalThis.AudioContext = class extends AudioContext {
      constructor() {
        super();
        globalThis.audioContexts++;
      }
    };
  });
  const contexts = () => page.evaluate(() => globalThis.audioContexts);
  await page.goto('/');
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false');
  await bell(page).click();
  expect(await contexts()).toBe(0);
  await soundButton(page).click();
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await contexts()).toBe(1);

  await page.reload();
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await contexts()).toBe(0);
  await bell(page).click();
  expect(await contexts()).toBe(1);
});

// Los dos últimos tamaños son los que deja el teclado del móvil.
for (const size of [...SIZES, { width: 360, height: 400 }, { width: 740, height: 170 }]) {
  test(`la entrada cabe en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expectInView(bell(page));
    await wakeBoss(page);
    await giveName(page).click(); // el aviso más largo
    for (const part of [bossSays(page), nameField(page), giveName(page), soundButton(page)]) {
      await expectInView(part);
    }
    await expectNoHorizontalOverflow(page);
    await nameField(page).fill('W'.repeat(13) + 'i');
    await giveName(page).click();
    for (const part of [bossSays(page), passButton(page)]) await expectInView(part);
    await expectNoHorizontalOverflow(page);
    await passButton(page).click();
    await expectInHall(page);
    await backToDesk(page).click();
    for (const part of [nameField(page), giveName(page), passButton(page)]) {
      await expectInView(part);
    }
  });
}

// El máximo de controles: los cinco de siempre y el minirreproductor del walkman (dos botones).
test('en 360 px caben siete controles (con el walkman sonando) sin solaparse con la marca', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await enterHall(page);
  await expect(page.locator('#controls').getByRole('button')).toHaveCount(5);
  await page.locator('#btn-lost').click();
  await page.locator('.lost-object[data-object="walkman"]').click();
  await page.locator('.walkman').getByRole('button', { name: 'Reproducir' }).click();
  await page.locator('.lost-stow').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#lost-box')).toBeHidden();
  await expect(page.locator('#controls').getByRole('button')).toHaveCount(7);
  await page.evaluate(() => document.fonts.ready);
  const fits = await page.locator('#controls').evaluate((controls) => {
    const brand = document.querySelector('.brand');
    const boxes = [...controls.children]
      .filter((button) => !button.hidden)
      .map((button) => button.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);
    return {
      size: Math.min(...boxes.flatMap((box) => [box.width, box.height])),
      gap: Math.min(...boxes.slice(1).map((box, i) => box.left - boxes[i].right)),
      right: Math.max(...boxes.map((box) => box.right)),
      overlap: brand.getBoundingClientRect().right - boxes[0].left,
      brandBottom: brand.getBoundingClientRect().bottom,
    };
  });
  expect(fits.size).toBeGreaterThanOrEqual(44);
  expect(fits.gap).toBeGreaterThanOrEqual(0);
  expect(fits.right).toBeLessThanOrEqual(360);
  expect(fits.overlap).toBeLessThanOrEqual(0);
  expect(fits.brandBottom).toBeLessThanOrEqual(58);
});

// Plano del salón y "Nosotros"

const planButton = (page) => page.getByRole('button', { name: 'Plano', exact: true });
const plan = (page) => page.locator('#floor-plan');
const planRows = (page) => page.locator('.plan-game');
const planSearch = (page) => page.locator('.search-input');
const planFilter = (page, name) => plan(page).getByRole('button', { name, exact: true });
const pick = (page, id) => page.locator(`.plan-game[data-game="${id}"] .plan-pick`);
const playFromPlan = (page, id) => page.locator(`.plan-game[data-game="${id}"] .plan-play`);
const surprise = (page) => plan(page).getByRole('button', { name: 'Elige por mí' });
const aboutSign = (page) => page.getByRole('button', { name: 'Nosotros', exact: true });
const aboutDialog = (page) => page.locator('#about');

async function openPlan(page) {
  await planButton(page).click();
  await expect(plan(page)).toBeVisible();
}

test('el plano lista los 23 juegos y permite buscar y filtrar', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await openPlan(page);
  await expect(planRows(page)).toHaveCount(23);
  expect(games).toHaveLength(23);
  const rowIds = await planRows(page).evaluateAll((rows) => rows.map((row) => row.dataset.game));
  // El orden del pasillo y, detrás, los juegos de la caja de objetos perdidos.
  const boxed = games.filter((game) => game.place === 'lost').map((game) => game.id);
  expect([...boxed].sort()).toEqual(['solitaire', 'truco']);
  expect(rowIds).toEqual([...hallGames().map((game) => game.id), ...boxed]);
  for (const id of boxed) {
    const row = page.locator(`.plan-game[data-game="${id}"]`);
    await expect(row.locator('.plan-lost')).toHaveText('En objetos perdidos');
    await expect(row.locator('.plan-pick')).toHaveCount(0); // no hay máquina a la que ir
    await expect(row.locator('.plan-play')).toHaveText('Jugar');
  }
  await expect(page.locator('.plan-lost')).toHaveCount(2);
  await expect(page.locator('.plan-pick')).toHaveCount(21);

  // Cada consulta, con su cifra fija y con la que da el catálogo.
  const searches = [
    ['ajedrez', 1],
    ['AJEDREZ ', 1],
    ['logica', 1],
    ['lógica', 1],
    ['2 jugadores', 8], // incluye los juegos de 1-2
    ['1-4 jugadores', 2],
    ['nigromante', 1],
    ['laberinto', 3],
    ['estrategia', 3],
  ];
  for (const [query, count] of searches) {
    await planSearch(page).fill(query);
    expect(searchGames({ query }), query).toHaveLength(count);
    await expect(planRows(page), query).toHaveCount(count);
  }
  await planSearch(page).fill('logica');
  await expect(page.locator('.plan-game[data-game="minesweeper"]')).toBeVisible();

  await planSearch(page).fill('');
  const filters = [
    ['Arcade', 10],
    ['Puzzle', 4],
    ['Mesa', 7],
    ['Cartas', 2],
    ['Todos', 23],
  ];
  for (const [name, count] of filters) {
    await planFilter(page, name).click();
    await expect(planFilter(page, name)).toHaveAttribute('aria-pressed', 'true');
    await expect(planRows(page), name).toHaveCount(count);
  }
  await planFilter(page, 'Mesa').click();
  await planSearch(page).fill('go');
  await expect(planRows(page)).toHaveCount(searchGames({ query: 'go', filter: 'mesa' }).length);
  await planSearch(page).fill('ARRÁKIS laberinto');
  await expect(planRows(page)).toHaveCount(1);
  await expect(planRows(page)).toHaveAttribute('data-game', 'laberinto-arrakis');
  await expect(planRows(page).locator('.plan-meta')).toHaveText('Mesa · 1-4 jugadores');
  await expect(pick(page, 'laberinto-arrakis')).toBeVisible();
  expect(errors).toEqual([]);
});

test('sin resultados lo dice y quitar filtros devuelve los 23', async ({ page }) => {
  await enterHall(page);
  await openPlan(page);
  await planFilter(page, 'Cartas').click();
  await planSearch(page).fill('zzzz');
  await expect(planRows(page)).toHaveCount(0);
  await expect(plan(page)).toContainText('No hay ningún juego');
  await expect(surprise(page)).toBeDisabled();
  await plan(page).getByRole('button', { name: 'Quitar filtros' }).click();
  await expect(planRows(page)).toHaveCount(23);
  await expect(planSearch(page)).toHaveValue('');
  await expect(planFilter(page, 'Todos')).toHaveAttribute('aria-pressed', 'true');
  await expect(surprise(page)).toBeEnabled();
});

test('elegir cierra el plano y deja la máquina a la vista y con foco, sin abrirla', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await openPlan(page);
  await pick(page, 'battleship').click(); // ratón: el foco no es de teclado; la última del pasillo
  await expect(plan(page)).toBeHidden();
  await expect(cabinet(page, 'battleship')).toBeFocused();
  await expectInView(cabinet(page, 'battleship'));
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
  await expect(page.locator('#hallway')).not.toHaveAttribute('inert');

  // Y al revés: otra al principio del pasillo.
  await openPlan(page);
  await pick(page, 'mago').click();
  await expect(cabinet(page, 'mago')).toBeFocused();
  await expectInView(cabinet(page, 'mago'));
  expect(errors).toEqual([]);
});

test('"Jugar" abre el juego desde el plano y al salir vuelve a su máquina', async ({
  page,
  isMobile,
}) => {
  await mockExternal(page);
  await enterHall(page);
  for (const id of ['battleship', 'laberinto-arrakis', 'element-td', 'mundial-2026']) {
    await openPlan(page);
    await playFromPlan(page, id).click();
    await expect(plan(page)).toBeHidden();
    await expect(page.locator('#game-overlay')).toHaveClass(/open/);
    const frame = page.locator('#game-container iframe');
    await expect(frame).toBeVisible();
    if (id === 'laberinto-arrakis') {
      await expect(frame).toHaveAttribute('src', 'games/laberinto-arrakis/index.html');
    }
    if (id === 'mundial-2026') {
      await expect(frame).toHaveAttribute('src', 'https://f3r4lonso.github.io/mundial-2026/');
    }
    if (isMobile && id === 'mundial-2026') await page.locator('#btn-back').tap();
    else await page.keyboard.press('Escape');
    await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
    await expect(cabinet(page, id)).toBeFocused();
    await expectInView(cabinet(page, id));
  }
});

test('"Jugar" en Truco y Solitario los abre directo, sin mover el pasillo, y al salir el foco va a Objetos perdidos', async ({
  page,
}) => {
  await enterHall(page);
  for (const [id, path] of [
    ['truco', 'games/truco/index.html'],
    ['solitaire', 'games/solitaire/index.html'],
  ]) {
    const before = await settledScroll(page);
    await openPlan(page);
    await playFromPlan(page, id).click();
    await expect(plan(page)).toBeHidden();
    await expect(page.locator('#game-overlay')).toHaveClass(/open/);
    await expect(page.locator('#game-container iframe')).toHaveAttribute('src', path);
    await expect(page.locator('#lost-box')).toHaveCount(0); // la caja ni se descarga
    await page.keyboard.press('Escape');
    await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
    await expect(page.locator('#btn-lost')).toBeFocused();
    expect(await settledScroll(page)).toBe(before);
  }
});

test('"Elige por mí" va a la máquina, la señala y no la abre', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99; // elige el ultimo de Mesa: Hundir la flota
  });
  await enterHall(page);
  await openPlan(page);
  await planFilter(page, 'Mesa').click();
  await surprise(page).click();
  await expect(plan(page)).toBeHidden();
  await expect(cabinet(page, 'battleship')).toHaveClass(/picked/);
  await expect(cabinet(page, 'battleship')).toBeFocused();
  await expectInView(cabinet(page, 'battleship'));
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
});

test('"Elige por mí" no sortea juegos de la caja: con solo Cartas se apaga', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99; // con todos, el último de la lista sería un juego de la caja
  });
  await enterHall(page);
  await openPlan(page);
  await planFilter(page, 'Cartas').click();
  await expect(planRows(page)).toHaveCount(2);
  await expect(surprise(page)).toBeDisabled();
  await planFilter(page, 'Todos').click();
  await surprise(page).click();
  await expect(plan(page)).toBeHidden();
  await expect(cabinet(page, 'battleship')).toHaveClass(/picked/);
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
});

test('"Elige por mí" escoge entre los resultados visibles', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await enterHall(page);
  await openPlan(page);
  await planFilter(page, 'Arcade').click();
  const last = await planRows(page).last().getAttribute('data-game');
  expect(last).toBe('mundial-2026');
  await surprise(page).click();
  await expect(page.locator('.cabinet.picked')).toHaveCount(1);
  await expect(cabinet(page, last)).toHaveClass(/picked/);
  await openPlan(page);
  await planFilter(page, 'Mesa').click();
  // Con el teclado: un segundo clic en el mismo punto antes de 500 ms lo descarta el filtro de
  // doble clic del primero, aunque el plano se haya vuelto a abrir (bug menor reportado).
  await surprise(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.cabinet.picked')).toHaveCount(1); // la anterior ya no
  await expect(cabinet(page, 'battleship')).toHaveClass(/picked/);
});

test('el plano se cierra con Escape, retiene el foco y deja el pasillo quieto', async ({
  page,
}) => {
  await enterHall(page);
  await planButton(page).focus();
  await page.keyboard.press('Enter');
  await expect(plan(page)).toBeVisible();
  await expect(page.locator('#floor-plan :focus')).toHaveCount(1); // en el campo, o en Cerrar con el dedo
  const before = await scrollLeft(page);

  // Nada de lo tapado recibe el foco: al salir por la última pieza solo queda el documento.
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press('Tab');
    const covered = await page.evaluate(() => {
      const { activeElement } = document;
      return activeElement.closest('#hallway, #controls') !== null;
    });
    expect(covered).toBe(false);
  }
  await page.keyboard.press('Escape');
  await expect(plan(page)).toBeHidden();
  await expect(planButton(page)).toBeFocused();
  expect(await scrollLeft(page)).toBe(before);
});

test('el plano no se abre en la entrada', async ({ page }) => {
  await page.goto('/');
  await expect(planButton(page)).toBeHidden();
  await expect(plan(page)).toBeHidden();
  await expectDeskControls(page);
});

test('el plano no se abre con un juego delante', async ({ page }) => {
  await enterHall(page);
  await openGame(page, 'snake');
  await expect(page.locator('#controls')).toHaveAttribute('inert', '');
  // Un clic programático salta el inert: el botón mismo tiene que negarse.
  await page.evaluate(() => document.getElementById('btn-plan').click());
  await expect(plan(page)).toBeHidden();
  expect(await plan(page).evaluate((dialog) => dialog.open)).toBe(false);
  await closeGame(page);
  await expect(planButton(page)).toBeEnabled();
  await openPlan(page);
});
test('"Nosotros" se lee desde el plano y desde el cartel del final', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);

  await openPlan(page);
  await plan(page).getByRole('button', { name: 'Nosotros' }).click();
  await expect(aboutDialog(page)).toBeVisible();
  await expect(aboutDialog(page)).toContainText('Bastión de los Seis');
  await page.keyboard.press('Escape');
  await expect(aboutDialog(page)).toBeHidden();
  await expect(plan(page)).toBeVisible(); // Escape solo cierra lo de encima
  await expect(plan(page).getByRole('button', { name: 'Nosotros' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(planButton(page)).toBeFocused();

  await aboutSign(page).focus();
  await expectInView(aboutSign(page));
  await page.keyboard.press('Enter');
  await expect(aboutDialog(page)).toBeVisible();
  // Todos los juegos del catálogo, con su nombre.
  const text = await aboutDialog(page).innerText();
  for (const { title } of games) expect(text, title).toContain(title);
  await expect(
    aboutDialog(page).getByRole('link', { name: /DJ Gengis .* en Suno/ }),
  ).toHaveAttribute('href', 'https://suno.com/@monstergengis');
  await aboutDialog(page).getByRole('button', { name: 'Cerrar' }).click();
  await expect(aboutSign(page)).toBeFocused();
  expect(errors).toEqual([]);
});

test('los juegos externos lo dicen también en el plano', async ({ page }) => {
  await enterHall(page);
  await openPlan(page);
  const external = games.filter((game) => game.external).map((game) => game.id);
  expect(external).toHaveLength(7);
  for (const { id } of games) {
    const row = page.locator(`.plan-game[data-game="${id}"]`);
    await expect(row.getByText('Web externa')).toHaveCount(external.includes(id) ? 1 : 0);
  }
});

test('el texto de un juego entra como texto', async ({ page }) => {
  await enterHall(page);
  await openPlan(page);
  await planSearch(page).fill('<img src=x onerror=alert(1)>');
  await expect(planRows(page)).toHaveCount(0);
  await expect(page.locator('.plan-empty img')).toHaveCount(0);
});

for (const size of [
  ...SIZES,
  { width: 360, height: 400 }, // con el teclado del móvil abierto
  { width: 740, height: 170 },
]) {
  test(`el plano cabe en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await enterHall(page);
    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page);
    const tall = size.height >= 300;
    const button = planButton(page);
    expect(Math.min(...Object.values(await button.boundingBox()).slice(2))).toBeGreaterThanOrEqual(
      44,
    );
    await openPlan(page);
    await expectInView(plan(page));
    await expectInView(planSearch(page));
    await expectNoHorizontalOverflow(page);
    for (const part of [planFilter(page, 'Todos'), surprise(page)]) {
      if (tall) await expectInView(part);
    }
    // La lista se desplaza por dentro, no la página.
    const scroll = await page.locator('#floor-plan .paper-scroll').evaluate((list) => ({
      scrolls: list.scrollHeight > list.clientHeight,
      page: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    }));
    expect(scroll.scrolls).toBe(true);
    expect(scroll.page).toBeLessThanOrEqual(1);
    // Al final de la lista: la última máquina y, detrás, un juego de la caja (solo «Jugar»).
    await playFromPlan(page, 'solitaire').scrollIntoViewIfNeeded();
    await expectInView(planSearch(page));
    for (const target of [
      pick(page, 'battleship'),
      playFromPlan(page, 'battleship'),
      playFromPlan(page, 'solitaire'),
    ]) {
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    await expect(plan(page).getByRole('button', { name: 'Cerrar' })).toBeVisible();
  });
}

test('el botón Plano lleva su nombre con y sin texto a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await enterHall(page);
  await expect(planButton(page).locator('.plan-label')).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(planButton(page).locator('.plan-label')).toBeHidden();
  await expect(planButton(page)).toHaveAccessibleName('Plano');
});

test('las flechas se ignoran al escribir y con un diálogo abierto', async ({ page }) => {
  await enterHall(page);
  await page.locator('#hallway').hover();
  const before = await scrollLeft(page);

  // Escribiendo en un campo cualquiera.
  await page.evaluate(() => {
    const field = document.createElement('input');
    field.id = 'probe';
    document.body.append(field);
    field.focus();
  });
  await page.keyboard.press('ArrowRight');
  expect(await settledScroll(page)).toBe(before);
  await page.locator('#probe').evaluate((field) => field.remove());

  // En el campo del plano y en otro botón del diálogo.
  await openPlan(page);
  await planSearch(page).focus();
  await page.keyboard.type('ab');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await planFilter(page, 'Mesa').focus();
  await page.keyboard.press('ArrowRight');
  expect(await settledScroll(page)).toBe(before);
  await page.keyboard.press('Escape');

  // Y fuera del diálogo sí se mueve.
  await cabinet(page, 'mago').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scrollLeft(page)).not.toBe(before);
});

// Entrada

test('la voz del jefe se anuncia una sola vez', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[aria-describedby="boss-says"]')).toHaveCount(0);
  await expect(bossSays(page)).toHaveAttribute('role', 'status');
});

test('un aviso repetido se vuelve a anunciar', async ({ page }) => {
  await page.goto('/');
  await wakeBoss(page);
  await nameField(page).fill('   ');
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText('Escribe');
  const line = await bossSays(page).textContent();
  // Un lector solo anuncia lo que cambia: el texto tiene que vaciarse y volver.
  await page.evaluate(() => {
    const says = document.getElementById('boss-says');
    globalThis.seen = [];
    new MutationObserver(() => globalThis.seen.push(says.textContent)).observe(says, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => globalThis.seen.at(-1))).toBe(line);
  const seen = await page.evaluate(() => globalThis.seen);
  expect(seen).toContain('');
});

test('un nombre se corta por letras enteras, sin tope del campo', async ({ page }) => {
  await page.goto('/');
  await wakeBoss(page);
  await expect(nameField(page)).not.toHaveAttribute('maxlength');
  await nameField(page).pressSequentially('★'.repeat(14));
  await expect(nameField(page)).toHaveValue('★'.repeat(14));
  await nameField(page).pressSequentially('★★');
  await expect(nameField(page)).toHaveValue('★'.repeat(14));

  // Un emoji compuesto no se parte por la mitad.
  const family = '\u{1F468}‍\u{1F469}‍\u{1F467}';
  await nameField(page).fill('');
  await page.keyboard.insertText(family + family);
  await expect(nameField(page)).toHaveValue(family);
  await nameField(page).fill('\u{1F600}'.repeat(10));
  await expect(nameField(page)).toHaveValue('\u{1F600}'.repeat(7));
  // Escribir un espacio entre palabras sigue valiendo.
  await nameField(page).fill('');
  await nameField(page).pressSequentially('Ana Lu');
  await expect(nameField(page)).toHaveValue('Ana Lu');
});

test('al cambiar el nombre el foco va al campo, aunque ya haya uno', async ({ page }) => {
  await enterHall(page);
  await backToDesk(page).click();
  await expect(nameField(page)).toHaveValue('Lola');
  await expect(nameField(page)).toBeFocused();
});

test('apretar la nariz seguido no suelta el aplastón antes de tiempo', async ({ page }) => {
  // Reloj en pausa: con la máquina cargada, el tiempo real entre órdenes no debe contar.
  await page.clock.install({ time: 0 });
  await page.goto('/');
  const nose = page.getByRole('button', { name: 'Apretarle la nariz' });
  await expect(nose).toBeVisible();
  await page.clock.pauseAt(60_000);
  const squeezed = () =>
    page.locator('.boss').evaluate((boss) => boss.classList.contains('squeezed'));
  await nose.click();
  await page.clock.runFor(100);
  await nose.click();
  await page.clock.runFor(100); // 200 ms desde la primera: su temporizador ya habría saltado
  expect(await squeezed()).toBe(true);
  await page.clock.runFor(100);
  expect(await squeezed()).toBe(false);
});

// Plano: retoques de la revisión

test('un doble clic en "Elegir" no abre lo que queda debajo', async ({ page }) => {
  await enterHall(page);
  await openPlan(page);
  await pick(page, 'mago').dblclick(); // el segundo clic cae sobre el pasillo
  await expect(plan(page)).toBeHidden();
  await expect(cabinet(page, 'mago')).toBeFocused();
  await settledScroll(page);
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
});

test('mantener Enter en "Elige por mí" no quita la señal de golpe', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99; // elige el ultimo de Mesa: Hundir la flota
  });
  await enterHall(page);
  await openPlan(page);
  await planFilter(page, 'Mesa').click();
  await surprise(page).focus();
  await page.keyboard.press('Enter');
  await expect(cabinet(page, 'battleship')).toHaveClass(/picked/);
  await page.evaluate(() =>
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }),
    ),
  );
  await expect(cabinet(page, 'battleship')).toHaveClass(/picked/);
  await page.keyboard.press('Tab');
  await expect(cabinet(page, 'battleship')).not.toHaveClass(/picked/);
});

test('el plano nombra sus grupos y su lista con semántica de lista', async ({ page }) => {
  await enterHall(page);
  await openPlan(page);
  await expect(plan(page).getByRole('group', { name: 'Categoría' })).toBeVisible();
  await expect(plan(page).locator('.plan-list')).toHaveAttribute('role', 'list');
});

test('"Nosotros" agrupa cada juego por sus jugadores y nombra los externos', async ({ page }) => {
  await enterHall(page);
  await aboutSign(page).focus();
  await page.keyboard.press('Enter');
  const items = await aboutDialog(page).locator('.about-steps li').allInnerTexts();
  const groups = [...new Set(games.map((game) => game.players))];
  for (const players of groups) {
    const label = playersLabel(players);
    const line = items.find((item) => item.startsWith(`${label}:`));
    expect(line, label).toBeTruthy();
    for (const game of games) {
      expect(line.includes(game.title), `${game.title} en ${label}`).toBe(game.players === players);
    }
  }
  const external = games.filter((game) => game.external);
  expect(external).toHaveLength(7);
  const line = items.find((item) => /externas/.test(item));
  for (const game of games) expect(line.includes(game.title), game.title).toBe(!!game.external);
});

// Pantallas encendidas

const LOOPS = {
  mago: ['flag', 'orb'],
  'element-td': ['element-spark'],
  'dungeons-loop': ['duel-spark'],
  fruitninja: ['half-a', 'half-b', 'juice', 'spark', 'slash'],
  arcanoel: ['brick', 'ball', 'paddle'],
  snake: ['snake', 'apple'],
  pacman: ['pacman', 'ghost'],
  'baker-woman': ['cakebox', 'splash', 'candle', 'baker'],
  'mundial-2026': ['mundial-ball'],
  'bad-education': ['shadow', 'lamp'],
  tetris: ['piece'],
  2048: ['tile', 'merge'],
  minesweeper: ['mine', 'flagged'],
  memory: ['match-a', 'match-b', 'card'],
  chess: ['knight'],
  'laberinto-arrakis': ['arrakis-worm'],
  go: ['stone'],
  checkers: ['king'],
  connect4: ['disc'],
  tictactoe: ['mark', 'line'],
  battleship: ['wave-back', 'ship', 'wave-front', 'target'],
  // truco y solitaire ya no tienen máquina: están en la caja de objetos perdidos.
};

// Máquinas con alguna animación CSS corriendo dentro (el jefe y los juguetes quedan fuera).
const runningScreens = (page) =>
  page.evaluate(() => {
    const ids = new Set();
    for (const animation of document.getAnimations()) {
      if (!(animation instanceof CSSAnimation) || animation.playState !== 'running') continue;
      const owner = animation.effect?.target?.closest?.('.cabinet');
      if (owner) ids.add(owner.dataset.game);
    }
    return [...ids].sort();
  });

// Proporción de la pantalla: área del rectángulo `.screen` que cae dentro de la caja del pasillo
// (sin bordes ni barras) entre el área total de `.screen`. Es la que da el IntersectionObserver
// de hallway.js, que enciende la pantalla con una proporción de 0,25 o más.
const screenRatios = (page) =>
  page.evaluate(() => {
    const hall = document.querySelector('#hallway');
    const box = hall.getBoundingClientRect();
    const view = {
      left: box.left + hall.clientLeft,
      top: box.top + hall.clientTop,
      right: box.left + hall.clientLeft + hall.clientWidth,
      bottom: box.top + hall.clientTop + hall.clientHeight,
    };
    return Object.fromEntries(
      [...document.querySelectorAll('.cabinet')].map((cabinet) => {
        const screen = cabinet.querySelector('.screen').getBoundingClientRect();
        const wide = Math.min(screen.right, view.right) - Math.max(screen.left, view.left);
        const high = Math.min(screen.bottom, view.bottom) - Math.max(screen.top, view.top);
        const ratio = wide > 0 && high > 0 ? (wide * high) / (screen.width * screen.height) : 0;
        return [cabinet.dataset.game, ratio];
      }),
    );
  });

const visibleScreens = async (page) =>
  Object.entries(await screenRatios(page))
    .filter(([, ratio]) => ratio >= 0.25)
    .map(([id]) => id)
    .sort();

// Con el pasillo quieto: mientras se mueve, los bucles están pausados (`.moving`) y no cuentan.
const expectLit = async (page) => {
  await settledScroll(page);
  await expect
    .poll(async () => {
      const [running, visible] = await Promise.all([runningScreens(page), visibleScreens(page)]);
      return running.length > 0 && JSON.stringify(running) === JSON.stringify(visible);
    })
    .toBe(true);
};
const expectDark = async (page) => {
  await expect.poll(() => runningScreens(page)).toEqual([]);
  await expect(page.locator('.screen-on')).toHaveCount(0);
};

test('las pantallas encendidas son las de las máquinas visibles y cambian al desplazarse', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await expectLit(page);
  const before = await runningScreens(page);
  await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft = hall.scrollWidth;
  });
  await expectLit(page);
  expect(await runningScreens(page)).not.toEqual(before);
  await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft = hall.scrollWidth / 2;
  });
  await expectLit(page);
  expect(errors).toEqual([]);
});

// Mientras el pasillo se mueve, los bucles de las pantallas encendidas se pausan (la pintura de SVG
// animado es del hilo principal) pero las pantallas siguen "encendidas".
const loopAnimations = () =>
  document
    .getAnimations()
    .filter((a) => a instanceof CSSAnimation && a.effect?.target?.closest?.('.cabinet'));

// Mueve el pasillo `frames` fotogramas y mide en el último; después espera a que pare del todo.
const scrollBurst = (page, frames = 40) =>
  page.evaluate(
    ({ frames, loopSource }) =>
      new Promise((resolve) => {
        const loops = new Function(`return (${loopSource})()`);
        const hall = document.querySelector('#hallway');
        let lastScroll = 0;
        hall.addEventListener('scroll', () => (lastScroll = performance.now()), { passive: true });
        let n = 0;
        const during = {};
        const tick = () => {
          hall.scrollLeft += 5;
          if (++n < frames) {
            requestAnimationFrame(tick);
            return;
          }
          const all = loops();
          during.moving = hall.classList.contains('moving');
          during.lit = document.querySelectorAll('.screen-on').length;
          during.total = all.length;
          during.running = all.filter((a) => a.playState === 'running').length;
          const waitForStill = () => {
            if (hall.classList.contains('moving')) {
              requestAnimationFrame(waitForStill);
              return;
            }
            const after = loops();
            resolve({
              during,
              stillAfterMs: performance.now() - lastScroll,
              lit: document.querySelectorAll('.screen-on').length,
              running: after.filter((a) => a.playState === 'running').length,
            });
          };
          requestAnimationFrame(waitForStill);
        };
        requestAnimationFrame(tick);
      }),
    { frames, loopSource: loopAnimations.toString() },
  );

test('al desplazarse el pasillo las pantallas siguen encendidas pero sus bucles se pausan', async ({
  page,
}) => {
  await enterHall(page);
  await expectLit(page);
  const { during } = await scrollBurst(page);
  expect(during.moving).toBe(true);
  expect(during.lit).toBeGreaterThan(0); // `.screen-on` conserva su significado
  expect(during.total).toBeGreaterThan(0);
  expect(during.running).toBe(0);
});

test('unos 150 ms después de parar el pasillo, los bucles vuelven a correr', async ({ page }) => {
  await enterHall(page);
  await expectLit(page);
  const { stillAfterMs, lit, running } = await scrollBurst(page);
  expect(stillAfterMs).toBeGreaterThanOrEqual(100);
  expect(stillAfterMs).toBeLessThan(700);
  expect(lit).toBeGreaterThan(0);
  expect(running).toBeGreaterThan(0);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
  await expectLit(page);
});

test('con movimiento reducido el desplazamiento no marca el pasillo ni cambia nada', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await expect(page.locator('.cabinet')).toHaveCount(21);
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const hall = document.querySelector('#hallway');
        let n = 0;
        hall.addEventListener('scroll', () => {
          globalThis.sawMoving ||= hall.classList.contains('moving');
        });
        const tick = () => {
          hall.scrollLeft += 5;
          if (++n < 30) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      }),
  );
  expect(await page.evaluate(() => globalThis.sawMoving ?? false)).toBe(false);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
  await expectDark(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('abrir un juego o ocultar la pestaña en pleno desplazamiento no deja la marca puesta', async ({
  page,
}) => {
  await enterHall(page);
  await expectLit(page);
  const keepScrolling = () =>
    page.evaluate(() => {
      const hall = document.querySelector('#hallway');
      globalThis.scrolling = setInterval(() => {
        hall.scrollLeft =
          hall.scrollLeft + 3 >= hall.scrollWidth - hall.clientWidth ? 0 : hall.scrollLeft + 3;
      }, 16);
    });
  const stopScrolling = () => page.evaluate(() => clearInterval(globalThis.scrolling));
  const hide = (hidden) =>
    page.evaluate((value) => {
      for (const key of ['hidden', 'visibilityState']) {
        Object.defineProperty(document, key, {
          configurable: true,
          get: () => (key === 'hidden' ? value : value ? 'hidden' : 'visible'),
        });
      }
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);

  // Pestaña oculta con el pasillo en marcha: la marca se quita aunque sigan llegando `scroll`.
  await keepScrolling();
  await expect(page.locator('#hallway.moving')).toHaveCount(1);
  await hide(true);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
  await afterFrames(page, 20);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
  await stopScrolling();
  await hide(false);
  await expectLit(page);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);

  // Un juego que se abre con el pasillo en marcha.
  await keepScrolling();
  await expect(page.locator('#hallway.moving')).toHaveCount(1);
  await cabinet(page, 'snake').evaluate((element) => element.click());
  await expect(overlay(page)).toHaveClass(/open/);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
  await stopScrolling();
  await afterFrames(page, 20);
  await expect(page.locator('#hallway.moving')).toHaveCount(0);
});

test('las pantallas se apagan con un juego abierto y vuelven al cerrarlo', async ({ page }) => {
  await enterHall(page);
  await expectLit(page);
  await openGame(page, 'snake');
  await expectDark(page);
  await closeGame(page);
  await expectLit(page);
});

test('las pantallas se apagan con la pestaña oculta', async ({ page }) => {
  await enterHall(page);
  await expectLit(page);
  const hide = (hidden) =>
    page.evaluate((value) => {
      for (const key of ['hidden', 'visibilityState']) {
        Object.defineProperty(document, key, {
          configurable: true,
          get: () => (key === 'hidden' ? value : value ? 'hidden' : 'visible'),
        });
      }
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expectDark(page);
  await hide(false);
  await expectLit(page);
});

test('las pantallas se apagan con el plano abierto y en la entrada', async ({ page }) => {
  await enterHall(page);
  await expectLit(page);
  await openPlan(page);
  await expectDark(page);
  await page.keyboard.press('Escape');
  await expect(plan(page)).toBeHidden();
  await expectLit(page);
  await page.getByRole('button', { name: 'Volver a la entrada' }).click();
  await expectDark(page);
});

test('sin pasar por la entrada las pantallas están apagadas', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body.at-desk')).toHaveCount(1);
  await expectDark(page);
});

test('con movimiento reducido las pantallas no se encienden nunca', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await expect(page.locator('.cabinet')).toHaveCount(21);
  await expectDark(page);
  await page.locator('#hallway').evaluate((hall) => {
    hall.scrollLeft = hall.scrollWidth;
  });
  await expectDark(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

  // Al activarlo con la página abierta, se apagan.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expectLit(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectDark(page);
});

test('cada pieza de cada dibujo tiene su bucle: transform u opacity, de 2 a 5 s', async ({
  page,
}) => {
  await enterHall(page);
  await expect(page.locator('.cabinet')).toHaveCount(21);
  const report = await page.evaluate(() => {
    // Enciende todas a la vez solo para revisar la hoja de estilos.
    const cabinets = [...document.querySelectorAll('.cabinet')];
    for (const cabinet of cabinets) cabinet.classList.add('screen-on');
    const out = {};
    for (const cabinet of cabinets) {
      const parts = {};
      for (const part of cabinet.querySelectorAll('[class^="loop-"]')) {
        const name = part.getAttribute('class').slice(5);
        parts[name] = part.getAnimations().map((animation) => {
          const { duration, iterations } = animation.effect.getTiming();
          const props = new Set(
            animation.effect.getKeyframes().flatMap((frame) => Object.keys(frame)),
          );
          for (const key of ['offset', 'easing', 'composite', 'computedOffset']) props.delete(key);
          return { duration, iterations, props: [...props].sort() };
        });
        if (part.hasAttribute('transform')) parts[name].push('transform-attr');
      }
      out[cabinet.dataset.game] = parts;
    }
    for (const cabinet of cabinets) cabinet.classList.remove('screen-on');
    return out;
  });
  expect(Object.keys(report).sort()).toEqual(Object.keys(LOOPS).sort());
  for (const [id, names] of Object.entries(LOOPS)) {
    expect(Object.keys(report[id]).sort(), id).toEqual([...names].sort());
    for (const [name, animations] of Object.entries(report[id])) {
      expect(animations.length, `${id} ${name}`).toBeGreaterThan(0);
      for (const animation of animations) {
        expect(animation, `${id} ${name}`).not.toBe('transform-attr');
        expect(animation.iterations).toBe(Infinity);
        expect(animation.duration).toBeGreaterThanOrEqual(2000);
        expect(animation.duration).toBeLessThanOrEqual(5000);
        for (const prop of animation.props) expect(['opacity', 'transform']).toContain(prop);
      }
    }
  }
});

test('Conecta 4: la ficha se ve caer por los huecos del tablero', async ({ page }) => {
  await enterHall(page);
  await cabinet(page, 'connect4').evaluate((element) => {
    element.scrollIntoView({ inline: 'center', behavior: 'instant' });
  });
  await expect.poll(() => runningScreens(page)).toContain('connect4');
  const seen = await cabinet(page, 'connect4').evaluate((element) => {
    const box = element.querySelector('.screen').getBoundingClientRect();
    const disc = element.querySelector('.loop-disc');
    const animation = disc.getAnimations()[0];
    animation.pause();
    const total = animation.effect.getComputedTiming().duration;
    const rows = [1, 2].map((row) => [
      box.left + (120 * box.width) / 140,
      box.top + ((33 + row * 16.8) * box.height) / 110,
    ]);
    let hits = 0;
    for (let at = 0; at < total; at += total / 200) {
      animation.currentTime = at;
      if (
        rows.some(([x, y]) => {
          const top = document.elementsFromPoint(x, y)[0];
          return top && disc.contains(top);
        })
      ) {
        hits += 1;
      }
    }
    animation.play();
    return hits;
  });
  expect(seen).toBeGreaterThan(5);
});

test('Acorazado: las olas cubren la pantalla aunque se desplacen un periodo entero', async ({
  page,
}) => {
  await enterHall(page);
  const spans = await cabinet(page, 'battleship').evaluate((element) =>
    ['wave-back', 'wave-front'].map((name) => {
      const box = element.querySelector(`.loop-${name} path`).getBBox();
      return [box.x, box.x + box.width];
    }),
  );
  for (const [left, right] of spans) {
    expect(left).toBeLessThanOrEqual(-40);
    expect(right).toBeGreaterThanOrEqual(180);
  }
});

test('cada máquina marca su pantalla y su ranura para la ficha y la cámara', async ({ page }) => {
  await enterHall(page);
  await expect(page.locator('.cabinet .screen')).toHaveCount(21);
  await expect(page.locator('.cabinet .slot')).toHaveCount(21);
  // La pantalla mide lo que el cristal, también con dibujos que asoman (olas, líneas).
  const ratios = await page.locator('.cabinet:not([data-game="mundial-2026"])').evaluateAll((all) =>
    all.map((element) => {
      const glass = element.querySelector('.screen').getBoundingClientRect();
      return glass.width / element.getBoundingClientRect().width;
    }),
  );
  for (const ratio of ratios) expect(ratio).toBeCloseTo(0.7, 1);
  const tvScreen = await cabinet(page, 'mundial-2026').locator('.screen').boundingBox();
  expect(tvScreen.width).toBeGreaterThan(0);
  expect(tvScreen.height).toBeGreaterThan(0);
});

// Una pantalla asomando poco no se enciende: el umbral es una proporción de 0,25 de `.screen`.
for (const size of [
  { width: 1366, height: 768 },
  { width: 360, height: 740 },
]) {
  test(`la pantalla se enciende al enseñar un 25 % (${size.width}x${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await enterHall(page);
    await expectLit(page);
    await settledScroll(page); // que ningún deslizamiento inicial compita con el desplazamiento

    // Deja `id` con `fraction` de su pantalla visible por el borde derecho o el izquierdo,
    // calculando el desplazamiento con la geometría de `.screen` (no con posiciones fijas).
    // Con la fila aún inclinada por el desplazamiento anterior (`skewX` en hallway.js) los
    // rectángulos salen movidos unos píxeles: se espera a que se enderece antes de medir.
    const show = async (id, side, fraction) => {
      await page.waitForFunction(() => !document.querySelector('.hall-row').style.transform);
      return page.evaluate(
        ([gameId, edge, target]) => {
          const hall = document.querySelector('#hallway');
          const box = hall.getBoundingClientRect();
          const left = box.left + hall.clientLeft;
          const right = left + hall.clientWidth;
          const screen = document
            .querySelector(`.cabinet[data-game="${gameId}"] .screen`)
            .getBoundingClientRect();
          const high = Math.min(screen.bottom, box.top + hall.clientTop + hall.clientHeight);
          const vertical = (high - Math.max(screen.top, box.top + hall.clientTop)) / screen.height;
          const wide = (target * screen.width) / vertical;
          hall.scrollLeft +=
            edge === 'right' ? screen.left - (right - wide) : screen.right - (left + wide);
        },
        [id, side, fraction],
      );
    };
    const expectRatio = async (id, fraction) => {
      await expect
        .poll(async () => Math.abs((await screenRatios(page))[id] - fraction))
        .toBeLessThan(0.03);
      const lit = fraction >= 0.25;
      await expect.poll(async () => (await runningScreens(page)).includes(id)).toBe(lit);
      // Las demás visibles siguen encendidas: no se apaga todo.
      await expectLit(page);
    };

    for (const [id, side] of [
      ['tetris', 'right'],
      ['chess', 'left'],
    ]) {
      await show(id, side, 0.1);
      await expectRatio(id, 0.1);
      await show(id, side, 0.4);
      await expectRatio(id, 0.4);
      // Cruzar el umbral en los dos sentidos.
      await show(id, side, 0.2);
      await expectRatio(id, 0.2);
      await show(id, side, 0.3);
      await expectRatio(id, 0.3);
      await show(id, side, 0.1);
      await expectRatio(id, 0.1);
    }
  });
}

// ===== El jefe en el salón y DJ Gengis =====

const dj = (page) => page.locator('.hall-dj');
const djBody = (page) => page.getByRole('button', { name: 'Música de DJ Gengis', exact: true });
const djNow = (page) => page.locator('.dj-now');
const djBubble = (page) => page.locator('.dj-bubble');
const pressDj = (page) => djBody(page).evaluate((button) => button.click()); // sin moverse del sitio
// Lo que se lee al poner un tema por primera vez: el título y su presentación.
const noteOf = (index) => `Suena ${TRACKS[index].title}. DJ Gengis: ${intros[TRACKS[index].id]}`;
// Dados trucados: el jefe dice sus frases en orden, y las primeras no son chistes en dos tiempos.
const loadDice = (page) =>
  page.addInitScript(() => {
    Math.random = () => 0;
  });
const hallBoss = (page) => page.locator('.hall-boss');
const bossBody = (page) => page.locator('.hall-boss-body');
const bossNose = (page) => page.getByRole('button', { name: 'Estrujar la nariz del jefe' });
const bossBubble = (page) => page.locator('.boss-bubble');
const edgeBubble = (page) => page.locator('.edge-bubble');
const liveRegion = (page) => page.locator('[aria-live="polite"]');
// Reloj del navegador parado: solo avanza con runFor, así los 3 s del bocadillo no dependen de la carga.
const freezeClock = (page) => page.clock.pauseAt(Date.now() + 1000);
const toyButtons = (page) => page.locator('.toy button, .hall-boss button');

// Deja el centro de `locator` en el centro del pasillo, o su borde izquierdo a 24 px.
const centerOn = (locator) =>
  locator.evaluate((element) => {
    const hall = document.querySelector('#hallway');
    const box = element.getBoundingClientRect();
    const view = hall.getBoundingClientRect();
    hall.scrollLeft += box.left + box.width / 2 - (view.left + view.width / 2);
  });
const alignLeft = (locator) =>
  locator.evaluate((element) => {
    const hall = document.querySelector('#hallway');
    hall.scrollLeft +=
      element.getBoundingClientRect().left - hall.getBoundingClientRect().left - 24;
  });
const bossVisible = (page) =>
  hallBoss(page).evaluate((element) => {
    const box = element.getBoundingClientRect();
    const view = document.querySelector('#hallway').getBoundingClientRect();
    const middle = box.left + box.width / 2;
    return middle >= view.left && middle <= view.right;
  });
const hasClass = (locator, name) => locator.evaluate((el, cls) => el.classList.contains(cls), name);

// Cuántas veces ha sonado cada onda desde la última lectura (el sonido va encendido).
async function spyOnSound(page) {
  await page.addInitScript(() => {
    globalThis.played = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      globalThis.played.push(this.type);
      return start.apply(this, args);
    };
  });
}
const takePlayed = (page) =>
  page.evaluate(() => {
    const out = globalThis.played;
    globalThis.played = [];
    return out;
  });

test('DJ Gengis y el jefe están en su sitio del pasillo y no cuentan como máquinas', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await enterHall(page);
  const order = await page.locator('.hall-row .station').evaluateAll((all) =>
    all
      .map((station) => station.querySelector('.cabinet, .toy, .hall-boss'))
      .filter(Boolean)
      .map((el) => el.dataset.game ?? el.dataset.toy),
  );
  expect(order).toEqual(stations.filter(({ type }) => type !== 'about').map(({ id }) => id));
  await expect(page.locator('.cabinet')).toHaveCount(21);
  await expect(page.locator('.toy')).toHaveCount(2);
  await expect(page.locator('.toy.screen-on, .hall-boss.screen-on')).toHaveCount(0);
  await expect(liveRegion(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('DJ Gengis: un toque pincha, otro para y el siguiente cambia de tema', async ({ page }) => {
  const errors = collectErrors(page);
  const music = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp3')) music.push(request.url().split('/').at(-1));
  });
  await enterHall(page);
  await expect(djNow(page)).toHaveText('Pídele un tema');
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false');
  expect(music).toEqual([]); // nada se descarga hasta pedir música

  await djBody(page).click();
  await expect(djNow(page)).toHaveText(TRACKS[0].title);
  await expect(dj(page)).toHaveClass(/playing/);
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(djBubble(page)).toHaveText(intros[TRACKS[0].id]);

  await djBody(page).click();
  await expect(dj(page)).not.toHaveClass(/playing/);
  await expect(djNow(page)).toHaveText('Pídele un tema');
  expect(djLines.stop).toContain(await djBubble(page).textContent());

  await djBody(page).click();
  await expect(djNow(page)).toHaveText(TRACKS[1].title);
  expect([...new Set(music)]).toEqual([`${TRACKS[0].id}.mp3`, `${TRACKS[1].id}.mp3`]);
  expect(errors).toEqual([]);
});

test('DJ Gengis: al acabar la vuelta repite los temas con otras frases', async ({ page }) => {
  await enterHall(page);
  for (let i = 0; i < TRACKS.length; i++) {
    await pressDj(page);
    await expect(djBubble(page)).toHaveText(intros[TRACKS[i].id]);
    await pressDj(page);
  }
  await pressDj(page);
  await expect(djNow(page)).toHaveText(TRACKS[0].title);
  expect(djLines.play).toContain(await djBubble(page).textContent());
});

test('DJ Gengis: apagar el sonido lo para y encenderlo no lo reanuda', async ({ page }) => {
  await enterHall(page);
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
  await soundButton(page).click();
  await expect(dj(page)).not.toHaveClass(/playing/);
  await soundButton(page).click();
  await expect(dj(page)).not.toHaveClass(/playing/);
});

test('DJ Gengis calla dentro de un juego y vuelve al salir, solo si sonaba', async ({ page }) => {
  await enterHall(page);
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
  await openGame(page, 'snake');
  await expect(dj(page)).not.toHaveClass(/playing/);
  await page.keyboard.press('Escape');
  await expectHallReady(page);
  await expect(djNow(page)).toHaveText(TRACKS[0].title);
  await expect(dj(page)).toHaveClass(/playing/);

  await djBody(page).click(); // parado a mano
  await openGame(page, 'snake');
  await page.keyboard.press('Escape');
  await expectHallReady(page);
  await expect(dj(page)).not.toHaveClass(/playing/);
});

test('un tema que no carga avisa y no se queda sonando', async ({ page }) => {
  await page.route('**/music/*.mp3', (route) => route.fulfill({ status: 404, body: '' }));
  await enterHall(page);
  await djBody(page).click();
  await expect(djNow(page)).toHaveText('Ese tema no suena');
  await expect(dj(page)).not.toHaveClass(/playing/);
});

test('DJ Gengis y el walkman no suenan a la vez', async ({ page }) => {
  await enterHall(page);
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
  await page.locator('#btn-lost').click();
  await page.locator('.lost-object[data-object="walkman"]').click();
  await page.getByRole('button', { name: 'Reproducir', exact: true }).click();
  await expect(page.locator('.walkman')).toHaveClass(/playing/);
  await expect(dj(page)).not.toHaveClass(/playing/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('#btn-walkman')).toHaveAccessibleName('Walkman: pausar');
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
  await expect(page.locator('#btn-walkman')).toHaveCount(0);
});

test('el bocadillo de DJ Gengis se lee una vez y se va', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await pressDj(page);
  await page.clock.runFor(3100);
  await pressDj(page); // lo para
  const line = await djBubble(page).textContent();
  await expect(liveRegion(page)).toHaveText(`DJ Gengis: ${line}`);
  await expect(djBubble(page)).toHaveClass(/show/);
  await page.clock.runFor(3600);
  await expect(djBubble(page)).not.toHaveClass(/show/);
});

test('un chiste sale en dos tiempos y se lee de una vez', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await page.evaluate(async () => {
    const { createBoss } = await import('/games/portal/boss.js');
    const stage = document.createElement('div');
    stage.id = 'joke-stage';
    document.body.append(stage);
    const lines = [['¿Pregunta?', 'Remate.'], 'Otra cosa.'];
    globalThis.jokeBoss = createBoss({
      brain: { react: () => lines.shift() },
      hallway: { isVisible: () => false },
      sound: { play() {} },
      stage,
    });
    globalThis.jokeBoss.disturb('music');
  });
  const joke = page.locator('#joke-stage .edge-bubble');
  const live = page.locator('#joke-stage [aria-live]');
  await expect(joke).toHaveText('¿Pregunta?');
  await expect(live).toHaveText('¿Pregunta? Remate.');
  await page.clock.runFor(1900);
  await expect(joke).toHaveText('Remate.');
  await expect(joke).toHaveClass(/show/);
  await page.clock.runFor(3000);
  await expect(joke).not.toHaveClass(/show/);
});

test('el jefe duerme, se despierta al tocarlo, habla junto a él y vuelve a dormirse', async ({
  page,
}) => {
  await loadDice(page);
  await page.clock.install();
  const errors = collectErrors(page);
  await enterHall(page);
  await freezeClock(page);
  await centerOn(hallBoss(page));
  await expect.poll(() => bossVisible(page)).toBe(true);
  const sleepMarks = page.locator('.hall-boss [data-part="sleep"]');
  const visibility = (locator) => locator.evaluate((el) => getComputedStyle(el).visibility);
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
  expect(await visibility(sleepMarks)).toBe('visible');
  await expect(bossBody(page)).toHaveAccessibleName(/jefe/i);

  await bossBody(page).click();
  await expect(hallBoss(page)).toHaveClass(/awake/);
  expect(await visibility(sleepMarks)).toBe('hidden');
  await expect(bossBubble(page)).toHaveClass(/show/);
  const line = await bossBubble(page).textContent();
  expect(bossLines.poke).toContain(line);
  await expect(liveRegion(page)).toHaveText(line);
  await expect(edgeBubble(page)).not.toHaveClass(/show/);

  // El bocadillo sale junto a él, dentro del pasillo.
  const [bubble, boss, view] = await Promise.all([
    bossBubble(page).boundingBox(),
    bossBody(page).boundingBox(),
    page.locator('#hallway').boundingBox(),
  ]);
  expect(bubble.x).toBeGreaterThanOrEqual(view.x);
  expect(bubble.x + bubble.width).toBeLessThanOrEqual(view.x + view.width + 1);
  expect(bubble.y).toBeGreaterThanOrEqual(view.y - 1);
  expect(bubble.y + bubble.height).toBeGreaterThan(boss.y - 30);
  expect(bubble.y + bubble.height).toBeLessThan(boss.y + boss.height / 2);

  await page.clock.runFor(2900);
  await expect(bossBubble(page)).toHaveClass(/show/);
  await page.clock.runFor(200);
  await expect(bossBubble(page)).not.toHaveClass(/show/);
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(2700); // 5,8 s
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(400);
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
  expect(await visibility(sleepMarks)).toBe('visible');
  expect(errors).toEqual([]);
});

test('tocar al jefe otra vez reinicia el sueño y siempre contesta', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await centerOn(hallBoss(page));
  await bossBody(page).click();
  const first = await bossBubble(page).textContent();
  await page.clock.runFor(5000);
  await bossBody(page).click(); // sin esperar el hueco de 4 s
  await expect(bossBubble(page)).toHaveClass(/show/);
  expect(await bossBubble(page).textContent()).not.toBe(first);
  await page.clock.runFor(5000); // 5 s desde el segundo toque: sigue despierto
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(1200);
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
});

test('la nariz del jefe se aprieta, lo despierta y vuelve sola', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await centerOn(hallBoss(page));
  await bossNose(page).click();
  await expect(hallBoss(page)).toHaveClass(/squeezed/);
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(200);
  await expect(hallBoss(page)).not.toHaveClass(/squeezed/);
});

for (const size of [
  { width: 360, height: 740 },
  { width: 740, height: 360 },
]) {
  test(`un tema con el jefe fuera de la vista: queja en el borde, sin tapar nada (${size.width}x${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.clock.install();
    const errors = collectErrors(page);
    await enterHall(page);
    await freezeClock(page);
    await alignLeft(dj(page));
    await expect.poll(() => bossVisible(page)).toBe(false);
    await djBody(page).click();
    await expect(edgeBubble(page)).toHaveClass(/show/);
    const line = await edgeBubble(page).textContent();
    expect(bossLines.music).toContain(line);
    await expect(liveRegion(page)).toHaveCount(1);
    await expect(liveRegion(page)).toContainText(line); // tras la presentación del tema
    await expect(hallBoss(page)).not.toHaveClass(/awake/);

    const box = await edgeBubble(page).boundingBox();
    const controls = await page.locator('#controls').boundingBox();
    const apart =
      box.x + box.width <= controls.x ||
      controls.x + controls.width <= box.x ||
      box.y + box.height <= controls.y ||
      controls.y + controls.height <= box.y;
    expect(apart, 'el bocadillo tapa los controles').toBe(true);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    expect(await edgeBubble(page).evaluate((el) => getComputedStyle(el).pointerEvents)).toBe(
      'none',
    );
    await expectNoHorizontalOverflow(page);

    await page.clock.runFor(3100);
    await expect(edgeBubble(page)).not.toHaveClass(/show/);
    expect(errors).toEqual([]);
  });
}

// Cada tema se anuncia una vez: la presentación y, si habla, la queja del jefe.
// El hueco de 4 s limita al jefe (visible y anunciado), no a la presentación.
test('cada tema se anuncia con la queja del jefe, y solo dentro del hueco de 4 s', async ({
  page,
}) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await centerOn(dj(page));
  await pressDj(page);
  const first = await liveRegion(page).textContent();
  expect(first.startsWith(`${noteOf(0)} `)).toBe(true);
  const line = first.slice(noteOf(0).length + 1);
  expect(bossLines.music).toContain(line);

  await page.clock.runFor(3500);
  await pressDj(page); // para
  await pressDj(page); // dentro del hueco: el jefe calla, el tema se anuncia
  await expect(liveRegion(page)).toHaveText(noteOf(1));
  expect(await hasClass(edgeBubble(page), 'show')).toBe(false);
  expect(await hasClass(bossBubble(page), 'show')).toBe(false);

  await page.clock.runFor(600);
  await pressDj(page);
  await pressDj(page); // pasados los 4 s: tema y queja en un solo anuncio
  const next = await liveRegion(page).textContent();
  expect(next.startsWith(`${noteOf(2)} `)).toBe(true);
  const nextLine = next.slice(noteOf(2).length + 1);
  expect(bossLines.music).toContain(nextLine);
  expect(nextLine).not.toBe(line);
  // El bocadillo del jefe solo lleva su queja.
  await expect(edgeBubble(page).or(bossBubble(page)).filter({ hasText: nextLine })).toHaveCount(1);

  await page.clock.runFor(3100);
  await expect(liveRegion(page)).toHaveText('');
});

test('un aviso repetido se vuelve a anunciar con el jefe callado', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await page.evaluate(async () => {
    const { createBoss } = await import('/games/portal/boss.js');
    const stage = document.createElement('div');
    document.body.append(stage);
    const boss = createBoss({
      brain: { react: () => null }, // siempre callado: solo queda el aviso
      hallway: { isVisible: () => false },
      sound: { play() {} },
      stage,
    });
    const live = stage.querySelector('[aria-live="polite"]');
    globalThis.announced = [];
    new MutationObserver(() => globalThis.announced.push(live.textContent)).observe(live, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    globalThis.noteBoss = boss;
    boss.disturb('music', 'Igual.');
  });
  await page.clock.runFor(20);
  await page.evaluate(() => globalThis.noteBoss.disturb('music', 'Igual.'));
  await page.clock.runFor(400);
  const seen = await page.evaluate(() => globalThis.announced);
  expect(seen[0]).toBe('Igual.');
  expect(seen).toContain('');
  expect(seen.at(-1)).toBe('Igual.');
});

// Una molestia callada por el hueco de 4 s sigue contando para el sueño del jefe, pero no lo despierta.
test('una molestia callada reinicia los 6 s de un jefe despierto', async ({ page }) => {
  await loadDice(page);
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await centerOn(hallBoss(page));
  await bossBody(page).click(); // t = 0: despierto, habla
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(3500);
  await pressDj(page); // dentro del hueco: calla
  await expect(bossBubble(page)).not.toHaveClass(/show/);
  await page.clock.runFor(5500); // 9 s desde el toque, 5,5 s desde la molestia
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await page.clock.runFor(600);
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
});

test('una molestia callada nunca despierta a un jefe dormido', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  await centerOn(dj(page));
  await pressDj(page); // queja por el borde, duerme
  await centerOn(hallBoss(page));
  await expect.poll(() => bossVisible(page)).toBe(true);
  await page.clock.runFor(1000);
  await pressDj(page);
  await pressDj(page); // otro tema dentro del hueco, con él a la vista
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
  await expect(bossBubble(page)).not.toHaveClass(/show/);
});

test('con el jefe a la vista un tema lo despierta y su queja sale junto a él', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1366, height: 768 });
  await enterHall(page);
  await freezeClock(page);
  await centerOn(hallBoss(page));
  await expect.poll(() => bossVisible(page)).toBe(true);
  // El DJ queda lejos, pero el clic llega igual: aquí importa dónde sale la queja.
  await pressDj(page);
  await expect(bossBubble(page)).toHaveClass(/show/);
  await expect(hallBoss(page)).toHaveClass(/awake/);
  expect(bossLines.music).toContain(await bossBubble(page).textContent());
  await expect(edgeBubble(page)).not.toHaveClass(/show/);
});

test('una voz idéntica se vuelve a anunciar y la región viva es una sola', async ({ page }) => {
  await page.clock.install();
  await enterHall(page);
  await freezeClock(page);
  const regions = await page.evaluate(async () => {
    const { createBoss } = await import('/games/portal/boss.js');
    const stage = document.createElement('div');
    document.body.append(stage);
    const boss = createBoss({
      brain: { react: () => 'Igual.' },
      hallway: { isVisible: () => false },
      sound: { play() {} },
      stage,
    });
    const live = stage.querySelectorAll('[aria-live="polite"]');
    globalThis.announced = [];
    new MutationObserver(() => globalThis.announced.push(live[0].textContent)).observe(live[0], {
      childList: true,
      characterData: true,
      subtree: true,
    });
    globalThis.voiceBoss = boss;
    boss.disturb('poke');
    return live.length;
  });
  expect(regions).toBe(1);
  await page.clock.runFor(20);
  await page.evaluate(() => globalThis.voiceBoss.disturb('poke'));
  await page.clock.runFor(400);
  const seen = await page.evaluate(() => globalThis.announced);
  expect(seen).toContain('');
  expect(seen[0]).toBe('Igual.');
  expect(seen.at(-1)).toBe('Igual.');
});

test('arrastrar sobre el DJ o el jefe no lo activa', async ({ page }) => {
  await enterHall(page);
  const drag = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 12, y, { steps: 4 }); // más de 7 px, sin salir del botón
    await page.mouse.up();
  };
  await drag(djBody(page));
  await expect(dj(page)).not.toHaveClass(/playing/);
  await expect(djBubble(page)).not.toHaveClass(/show/);
  await drag(bossBody(page));
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
  await drag(bossNose(page));
  await expect(hallBoss(page)).not.toHaveClass(/awake/);
  await expect(bossBubble(page)).not.toHaveClass(/show/);
  await expect(edgeBubble(page)).not.toHaveClass(/show/);
  // Y un toque corto sí funciona en el mismo sitio.
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
});

test('con teclado: el jefe y el DJ se activan y se anuncian', async ({ page }) => {
  await enterHall(page);
  await djBody(page).focus();
  await page.keyboard.press('Enter');
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'false');
  await bossBody(page).focus();
  await expect.poll(() => bossVisible(page)).toBe(true); // enfocarlo lo trae a la vista
  await page.keyboard.press('Enter');
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await expect(liveRegion(page)).not.toHaveText('');
});

test('botones reales con nombre y zona táctil de 44 px, y texto legible', async ({ page }) => {
  await enterHall(page);
  const report = await page.evaluate(async () => {
    const hall = document.querySelector('#hallway');
    const sizes = [];
    for (const button of document.querySelectorAll('.toy button, .hall-boss button')) {
      const box = button.getBoundingClientRect();
      sizes.push({
        name: button.getAttribute('aria-label') ?? button.textContent.trim(),
        width: box.width,
        height: box.height,
      });
    }
    // Contraste de lo que se lee, con fondo propio y opaco.
    const luminance = (rgb) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const parse = (value) => value.match(/[\d.]+/g).map(Number);
    document.querySelector('.boss-bubble').classList.add('show');
    document.querySelector('.edge-bubble').classList.add('show');
    const contrasts = {};
    for (const selector of ['.dj-now', '.dj-bubble', '.boss-bubble', '.edge-bubble']) {
      const style = getComputedStyle(document.querySelector(selector));
      const [text, back] = [parse(style.color), parse(style.backgroundColor)];
      const [a, b] = [luminance(text.slice(0, 3)), luminance(back.slice(0, 3))];
      contrasts[selector] = {
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        opaque: back.length === 3 || back[3] === 1,
        size: parseFloat(style.fontSize),
      };
    }
    document.querySelector('.boss-bubble').classList.remove('show');
    document.querySelector('.edge-bubble').classList.remove('show');
    hall.scrollLeft = 0;
    return { sizes, contrasts };
  });
  expect(report.sizes.length).toBeGreaterThanOrEqual(3);
  for (const { name, width, height } of report.sizes) {
    expect(name.length, 'cada botón con nombre').toBeGreaterThan(0);
    expect(width, name).toBeGreaterThanOrEqual(43.9);
    expect(height, name).toBeGreaterThanOrEqual(43.9);
  }
  for (const [selector, { ratio, opaque, size }] of Object.entries(report.contrasts)) {
    expect(ratio, selector).toBeGreaterThanOrEqual(4.5);
    expect(opaque, `${selector} sin fondo opaco`).toBe(true);
    expect(size, selector).toBeGreaterThanOrEqual(14);
  }
});

for (const size of [
  { width: 360, height: 740 },
  { width: 740, height: 360 },
  { width: 640, height: 300 },
  { width: 1366, height: 768 },
]) {
  test(`el jefe y el DJ caben en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.clock.install();
    const errors = collectErrors(page);
    await enterHall(page);
    await freezeClock(page);
    const view = await page.locator('#hallway').boundingBox();
    for (const target of [dj(page), hallBoss(page)]) {
      await centerOn(target);
      const box = await target.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(view.y - 1);
      expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height + 1);
      expect(box.width).toBeGreaterThan(40);
    }
    // La presentación más larga también cabe entera.
    await centerOn(dj(page));
    await djBubble(page).evaluate(
      (element, lines) => {
        element.textContent = lines.sort((a, b) => b.length - a.length)[0];
        element.classList.add('show');
      },
      [...Object.values(intros), ...djLines.play, ...djLines.stop],
    );
    await expect
      .poll(async () => (await djBubble(page).boundingBox()).y)
      .toBeGreaterThanOrEqual(view.y - 1);
    const speech = await djBubble(page).boundingBox();
    expect(speech.x).toBeGreaterThanOrEqual(view.x);
    expect(speech.x + speech.width).toBeLessThanOrEqual(view.x + view.width + 1);

    await centerOn(hallBoss(page));
    await bossBody(page).click();
    await expect(bossBubble(page)).toHaveClass(/show/);
    const bubble = await bossBubble(page).boundingBox();
    expect(bubble.x).toBeGreaterThanOrEqual(view.x);
    expect(bubble.x + bubble.width).toBeLessThanOrEqual(view.x + view.width + 1);
    expect(bubble.y).toBeGreaterThanOrEqual(view.y - 1);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}

test('con menos movimiento todo se resuelve al instante y nada se anima', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterHall(page);
  await centerOn(hallBoss(page));
  await expect(page.locator('.cabinet')).toHaveCount(21);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await bossBody(page).click();
  await expect(hallBoss(page)).toHaveClass(/awake/);
  await expect(bossBubble(page)).toHaveClass(/show/);
  const durations = await page.evaluate(() =>
    ['.dj-bubble', '.boss-bubble', '.edge-bubble', '.hall-boss [data-part="lid"]'].map(
      (selector) => getComputedStyle(document.querySelector(selector)).transitionDuration,
    ),
  );
  for (const duration of durations) expect(duration).toBe('0s');
  await djBody(page).click();
  await expect(dj(page)).toHaveClass(/playing/);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('el jefe solo respira a la vista y con el salón activo', async ({ page }) => {
  await enterHall(page);
  const breathing = () =>
    page.locator('.hall-boss svg').evaluate((svg) => {
      return svg.getAnimations().filter((animation) => animation.playState === 'running').length;
    });
  await expect.poll(breathing).toBe(0); // lejos de la vista
  await centerOn(hallBoss(page));
  await expect.poll(breathing).toBeGreaterThan(0);
  await openPlan(page);
  await expect.poll(breathing).toBe(0);
  await page.keyboard.press('Escape');
  await expect(plan(page)).toBeHidden();
  await expect.poll(breathing).toBeGreaterThan(0);
  await bossBody(page).click(); // despierto no respira
  await expect.poll(breathing).toBe(0);
  await backToDesk(page).click();
  await expect.poll(breathing).toBe(0);
});

test('los botones del DJ y del jefe no reciben foco en el plano ni en la entrada', async ({
  page,
}) => {
  // `focus()` no hace nada en lo tapado: ningún botón se queda con el foco.
  const focusable = () =>
    toyButtons(page).evaluateAll((all) => {
      let count = 0;
      for (const button of all) {
        button.focus({ preventScroll: true });
        if (document.activeElement === button) count++;
      }
      return count;
    });
  await enterHall(page);
  expect(await focusable()).toBeGreaterThanOrEqual(3); // a la vista del salón, sí
  await openPlan(page);
  expect(await focusable()).toBe(0);
  await page.keyboard.press('Escape');
  await expect(plan(page)).toBeHidden();
  await backToDesk(page).click();
  expect(await focusable()).toBe(0);
  await passButton(page).click();
  await expectInHall(page);
  expect(await focusable()).toBeGreaterThanOrEqual(3);
  await openGame(page, 'snake');
  expect(await focusable()).toBe(0);
});

test('con sonido, el DJ y el jefe suenan con su efecto', async ({ page }) => {
  await spyOnSound(page);
  await enterHall(page);
  await soundButton(page).click();
  await takePlayed(page);
  await djBody(page).click();
  expect(await takePlayed(page)).toEqual(['triangle', 'triangle']); // coin
  await djBody(page).click();
  expect(await takePlayed(page)).toEqual(['sine']); // pop
  await centerOn(hallBoss(page));
  await bossBody(page).click();
  expect(await takePlayed(page)).toEqual(['sawtooth', 'sawtooth']); // grumble
  await bossNose(page).click();
  expect(await takePlayed(page)).toEqual(['triangle', 'triangle']); // squish
});

// Escape o Atrás durante la ficha y el acercamiento: las pantallas vuelven a encenderse.
for (const [name, how] of [
  ['Escape', 'escape'],
  ['Atrás', 'back'],
]) {
  test(`${name} durante la entrada en una máquina devuelve las pantallas encendidas`, async ({
    page,
  }) => {
    await enterHall(page);
    await expectLit(page);
    expect(await clickAndInterrupt(page, 'snake', how)).toBe(true);
    await expectHallReady(page);
    await expectLit(page);
    expect(await runningScreens(page)).toEqual(await visibleScreens(page));
  });
}

// ===== La Pokédex del jefe =====
// Las imágenes salen de raw.githubusercontent.com y aquí se simulan. El JSON viene del servidor local.

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);
const dexIndex = JSON.parse(
  readFileSync(new URL('../games/portal/pokedex/data/index.json', import.meta.url), 'utf8'),
);
const count = (query) => searchSpecies(dexIndex.species, query).length;

// `fail`: todas las imágenes dan 404. Devuelve la lista de URL pedidas.
async function mockSprites(page, { fail = false } = {}) {
  const urls = [];
  await page.route('https://raw.githubusercontent.com/**', (route) => {
    urls.push(route.request().url());
    return fail
      ? route.fulfill({ status: 404, contentType: 'text/plain', body: 'no' })
      : route.fulfill({ contentType: 'image/png', body: PNG });
  });
  return urls;
}

// Peticiones a los datos de la Pokédex (el módulo y su CSS no cuentan).
function watchData(page) {
  const urls = [];
  page.on('request', (request) => {
    if (/\/games\/portal\/pokedex\/data\//.test(request.url())) urls.push(request.url());
  });
  return urls;
}

const dexDialog = (page) => page.locator('#pokedex');
const lostBox = (page) => page.locator('#lost-box');
const lostButton = (page) => page.locator('#btn-lost');
const dexObject = (page) => page.locator('.lost-object[data-object="pokedex"]');
const lostBubble = (page) => page.locator('.lost-bubble');
const dexRows = (page) => page.locator('.dex-row');
const dexCount = (page) => page.locator('.dex-count');
const dexSearch = (page) => dexDialog(page).getByLabel('Buscar');
const dexViewport = (page) => page.locator('.dex-viewport');
const dexRowOf = (page, name) => dexRows(page).filter({ hasText: name });
const dexBack = (page) => dexDialog(page).getByRole('button', { name: 'Guardar en la caja' });
const dexClose = (page) => dexDialog(page).getByRole('button', { name: 'Cerrar', exact: true });
const dexDetail = (page) => page.locator('.dex-detail');
const dexRetry = (page) => dexDialog(page).getByRole('button', { name: 'Reintentar' });
const dexToList = (page) => dexDetail(page).getByRole('button', { name: 'Volver a la lista' });
const focusedRow = (page) => page.locator('.dex-row button:focus');

// La Pokédex de Pablo está en la caja de objetos perdidos: se abre la caja y se saca de ella.
async function openLostBox(page) {
  await lostButton(page).click();
  await expect(lostBox(page)).toBeVisible();
  await expect(dexObject(page)).toBeVisible();
}

async function openDex(page) {
  await openLostBox(page);
  await dexObject(page).click();
  await expect(dexDialog(page)).toBeVisible();
  await expect(dexCount(page)).toHaveText('1025 Pokémon');
}

// Cerrada de cualquier forma, vuelve a la caja (que sigue abierta) con el foco en su objeto.
async function expectBackInBox(page) {
  await expect(dexDialog(page)).toBeHidden();
  await expect(lostBox(page)).toBeVisible();
  await expect(dexObject(page)).toBeFocused();
}

const scrollList = (page, top) => dexViewport(page).evaluate((el, y) => (el.scrollTop = y), top);
const listTop = (page) => dexViewport(page).evaluate((el) => el.scrollTop);
const detailNumber = (page) => dexDetail(page).locator('.dex-detail-number');

async function openSpecies(page, query, name) {
  await dexSearch(page).fill(query);
  await dexRowOf(page, name).first().click();
  await expect(dexDetail(page)).toBeVisible();
}

test.describe('Pokédex de Pablo (en la caja de objetos perdidos)', () => {
  test('no hay bolsillos ni botón propio, y nada se pide hasta sacarla de la caja', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const data = watchData(page);
    const sprites = await mockSprites(page);
    const modules = [];
    page.on('request', (request) => {
      if (/\/games\/portal\/pokedex\/[\w-]+\.(js|css)/.test(request.url())) {
        modules.push(request.url());
      }
    });
    await enterHall(page);
    await centerOn(hallBoss(page));
    await expect(page.locator('.dex-pocket')).toHaveCount(0);
    await expect(page.locator('#btn-pokedex')).toHaveCount(0);
    await expect(page.locator('[data-pocket] > *')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    await afterFrames(page, 30);
    expect(modules).toEqual([]); // ni el módulo: ya no se carga con la página
    await openLostBox(page);
    await expect(dexObject(page)).toHaveAccessibleName('Pokédex. Lo perdió Pablo');
    await afterFrames(page, 30);
    expect(modules).toEqual([]);
    expect(data).toEqual([]);
    expect(sprites).toEqual([]);
    await expect(dexDialog(page)).toHaveCount(0); // sin sacarla, ni el diálogo está en la página
    await dexObject(page).click();
    await expect(dexDialog(page)).toBeVisible();
    await expect.poll(() => data.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('un clic la saca: el panel se abre encima de la caja y el jefe de la caja contesta', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await expect(dexDialog(page).getByRole('heading', { name: 'Pokédex', level: 2 })).toBeVisible();
    await expect(lostBox(page)).toHaveJSProperty('open', true);
    await expect(lostBubble(page)).toHaveClass(/show/);
    expect(bossLines.pokedex).toContain(await lostBubble(page).textContent());
    expect(bossLines.pokedex).toContain(await page.locator('.lost-live').textContent());
    // El modelo de «quedártela» desapareció: nada en la sesión.
    expect(await page.evaluate(() => sessionStorage.getItem('sma_portal_pokedex'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Enter la saca con el teclado', async ({ page }) => {
    await mockSprites(page);
    await enterHall(page);
    await openLostBox(page);
    await dexObject(page).focus();
    await page.keyboard.press('Enter');
    await expect(dexDialog(page)).toBeVisible();
    await expect(dexCount(page)).toHaveText('1025 Pokémon');
  });

  test.describe('con el dedo', () => {
    test.use({ hasTouch: true });

    test('un toque la saca y otro en «Guardar en la caja» la guarda', async ({ page }) => {
      await mockSprites(page);
      await enterHall(page);
      await lostButton(page).tap();
      await expect(lostBox(page)).toBeVisible();
      await dexObject(page).tap();
      await expect(dexDialog(page)).toBeVisible();
      await dexBack(page).tap();
      await expect(dexDialog(page)).toBeHidden();
      await expect(lostBox(page)).toBeVisible();
    });
  });

  test('Cerrar la guarda en la caja: vuelve a la caja con el foco en ella y se puede volver a sacar', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexClose(page).click();
    await expectBackInBox(page);
    await page.reload();
    await expect(page.locator('#btn-pokedex, .dex-pocket')).toHaveCount(0);
    await openDex(page);
  });

  test('«Guardar en la caja» vuelve a la caja y el jefe contesta', async ({ page }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexBack(page).click();
    await expectBackInBox(page);
    // Acaba de contestar al sacarla y aun así contesta: guardarla no espera el hueco.
    await expect
      .poll(async () => bossLines.pokedexBack.includes(await lostBubble(page).textContent()))
      .toBe(true);
    expect(await page.evaluate(() => sessionStorage.getItem('sma_portal_pokedex'))).toBeNull();
    // Y Escape en la caja ya la cierra: el foco vuelve a su botón.
    await page.keyboard.press('Escape');
    await expect(lostBox(page)).toBeHidden();
    await expect(lostButton(page)).toBeFocused();
  });

  test('sacarla de la caja no despierta al jefe de la butaca', async ({ page }) => {
    await mockSprites(page);
    await enterHall(page);
    await centerOn(hallBoss(page));
    await expect(hallBoss(page)).not.toHaveClass(/awake/);
    await openDex(page);
    await dexBack(page).click();
    await page.keyboard.press('Escape');
    await expect(lostBox(page)).toBeHidden();
    await expect(hallBoss(page)).not.toHaveClass(/awake/);
    await expect(hallBoss(page)).not.toHaveClass(/dex-grab/);
  });

  test('en el mostrador, sin nombre: se saca de la caja sin abrir el paso al pasillo', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await mockSprites(page);
    await page.goto('/');
    await expect(page.locator('#entrance .dex-pocket')).toHaveCount(0);
    await openDex(page);
    expect(bossLines.pokedex).toContain(await lostBubble(page).textContent());
    await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
    await expect(page.locator('#entrance')).not.toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expectBackInBox(page);
    await page.keyboard.press('Escape');
    await expect(lostBox(page)).toBeHidden();
    await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
    await expect(page.locator('#entrance')).not.toHaveClass(/open/);
    // El botón de la caja se usa en el mostrador igual que el del sonido.
    await expect(lostButton(page)).toBeFocused();
    await expect(page.locator('#btn-plan')).toBeHidden(); // lo demás sigue apagado
    expect(errors).toEqual([]);
  });

  test('con el plano abierto la caja no se abre, ni con clic programático, y después sí', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openLostBox(page); // ya descargada: la siguiente apertura sería inmediata
    await page.keyboard.press('Escape');
    await openPlan(page);
    await lostButton(page).evaluate((button) => button.click());
    await afterFrames(page, 30); // una apertura asíncrona ya habría llegado
    await expect(lostBox(page)).toBeHidden();
    await expect(dexDialog(page)).toHaveCount(0);
    await plan(page).getByRole('button', { name: 'Cerrar' }).click();
    await expect(plan(page)).toBeHidden();
    await openDex(page);
  });

  test('con un juego abierto la caja no se abre', async ({ page }) => {
    await mockSprites(page);
    await mockExternal(page);
    await enterHall(page);
    await openGame(page, 'snake');
    await expect(page.locator('#controls')).toHaveJSProperty('inert', true);
    await lostButton(page).evaluate((button) => button.click());
    await afterFrames(page, 30);
    await expect(lostBox(page)).toHaveCount(0);
    await expect(dexDialog(page)).toHaveCount(0);
    await closeGame(page);
  });

  test('el contador sigue a los filtros y solo hay unas pocas filas en el DOM', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    expect(await dexRows(page).count()).toBeLessThanOrEqual(80);
    expect(await dexRows(page).count()).toBeGreaterThan(5);
    await expect(dexRows(page).first()).toContainText('#001');
    await expect(dexRows(page).first()).toContainText('Bulbasaur');
    await expect(dexRows(page).first()).toContainText('Planta');
    await expect(dexRows(page).first()).toContainText('Veneno');
    await expect(dexRows(page).first()).toHaveAttribute('aria-setsize', '1025');
    await expect(dexRows(page).first()).toHaveAttribute('aria-posinset', '1');
    await scrollList(page, 10_000_000);
    await expect(dexRowOf(page, 'Pecharunt')).toBeVisible();
    await expect(dexRowOf(page, 'Pecharunt')).toContainText('#1025');
    await expect(dexRowOf(page, 'Pecharunt')).toHaveAttribute('aria-posinset', '1025');
    expect(await dexRows(page).count()).toBeLessThanOrEqual(80);
    await scrollList(page, 100 * 64);
    expect(await dexRows(page).count()).toBeLessThanOrEqual(80);
    expect(errors).toEqual([]);
  });

  test('con el teclado: Tab entra en la lista y flechas, Re Pág, Av Pág, Inicio y Fin la recorren', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexDialog(page).getByLabel('Generación').focus();
    await page.keyboard.press('Tab');
    await expect(dexRows(page).first().getByRole('button')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(focusedRow(page)).toContainText('Venusaur');
    await page.keyboard.press('ArrowUp');
    await expect(focusedRow(page)).toContainText('Ivysaur');
    await page.keyboard.press('PageDown');
    await expect
      .poll(async () => Number(/#(\d+)/.exec(await focusedRow(page).textContent())[1]))
      .toBeGreaterThanOrEqual(5); // salta casi una pantalla desde el 2
    await page.keyboard.press('PageUp');
    await expect(focusedRow(page)).toContainText('Ivysaur');
    await page.keyboard.press('End');
    await expect(focusedRow(page)).toContainText('Pecharunt');
    expect(await dexRows(page).count()).toBeLessThanOrEqual(80);
    await page.keyboard.press('Home');
    await expect(focusedRow(page)).toContainText('Bulbasaur');
    expect(await listTop(page)).toBe(0);
    await page.keyboard.press('Enter');
    await expect(dexDetail(page)).toBeVisible();
    await expect(dexDetail(page).getByRole('heading', { name: 'Bulbasaur' })).toBeVisible();
  });

  test('buscar pikachu deja una y su ficha trae categoría, tipo, medidas, habilidades y evoluciones', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexSearch(page).fill('pikachu');
    await expect(dexCount(page)).toHaveText('1 Pokémon');
    await expect(dexRows(page)).toHaveCount(1);
    await dexRows(page).first().click();
    const detail = dexDetail(page);
    await expect(detail.getByRole('heading', { name: 'Pikachu' })).toBeVisible();
    await expect(detailNumber(page)).toHaveText('#025');
    await expect(detail).toContainText('Pokémon Ratón');
    await expect(detail.locator('.dex-chip')).toHaveText(['Eléctrico']);
    await expect(detail).toContainText('0,4 m');
    await expect(detail).toContainText('6 kg');
    await expect(detail).toContainText('Las bolsas de las mejillas');
    await expect(detail).toContainText('Electricidad Estática');
    await expect(detail).toContainText('Pararrayos');
    const stages = detail.locator('.dex-stage');
    await expect(stages).toHaveCount(3);
    await expect(stages.nth(0)).toContainText('Pichu');
    await expect(stages.nth(1)).toContainText('Pikachu');
    await expect(stages.nth(1).locator('[aria-current="true"]')).toHaveCount(1);
    await expect(stages.nth(1).getByRole('button')).toHaveCount(0); // la actual no es un botón
    await expect(stages.nth(2).getByRole('button', { name: /Raichu/ })).toBeVisible();
    await expect(detail.locator('img.dex-art')).toHaveAttribute('alt', 'Pikachu');
    await expect(detail.locator('img.dex-art')).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    );
    await expect(detail.locator('img.dex-art')).toHaveAttribute('referrerpolicy', 'no-referrer');

    await stages
      .nth(2)
      .getByRole('button', { name: /Raichu/ })
      .click();
    await expect(detailNumber(page)).toHaveText('#026');
    await expect(detail.getByRole('heading', { name: 'Raichu' })).toBeVisible();
    await expect(detail.locator('.dex-stage').nth(2).locator('[aria-current="true"]')).toHaveCount(
      1,
    );
  });

  test('anterior y siguiente recorren por número y se apagan en el 1 y en el 1025', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await openSpecies(page, '25', 'Pikachu');
    const prev = dexDetail(page).getByRole('button', { name: 'Anterior' });
    const next = dexDetail(page).getByRole('button', { name: 'Siguiente' });
    await next.click();
    await expect(detailNumber(page)).toHaveText('#026');
    await prev.click();
    await prev.click();
    await expect(detailNumber(page)).toHaveText('#024');
    await dexToList(page).click();
    await openSpecies(page, '1', 'Bulbasaur');
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
    await dexToList(page).click();
    await openSpecies(page, '1025', 'Pecharunt');
    await expect(next).toBeDisabled();
    await expect(prev).toBeEnabled();
    await expect(dexDetail(page)).toContainText('Pokémon Controlador');
    await prev.click();
    await expect(detailNumber(page)).toHaveText('#1024');
  });

  test('buscar por nombre sin signos, por número y filtrar por tipo y generación', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexSearch(page).fill('mrmime');
    await expect(dexCount(page)).toHaveText('1 Pokémon');
    await expect(dexRows(page).first()).toContainText('Mr. Mime');
    await dexSearch(page).fill('#025');
    await expect(dexRows(page).first()).toContainText('Pikachu');
    await dexSearch(page).fill('');
    await expect(dexCount(page)).toHaveText('1025 Pokémon');

    await dexDialog(page).getByLabel('Tipo').selectOption('electric');
    await expect(dexCount(page)).toHaveText(`${count({ type: 'electric' })} Pokémon`);
    await dexDialog(page).getByLabel('Generación').selectOption('1');
    await expect(dexCount(page)).toHaveText(`${count({ type: 'electric', gen: 1 })} Pokémon`);
    await expect(dexRows(page).first().locator('.dex-chip').first()).toHaveText('Eléctrico');
    await dexDialog(page).getByLabel('Tipo').selectOption('all');
    await expect(dexCount(page)).toHaveText('151 Pokémon');
    await dexDialog(page).getByLabel('Generación').selectOption('9');
    await expect(dexCount(page)).toHaveText('120 Pokémon');
    await dexDialog(page).getByLabel('Generación').selectOption('all');
    await expect(dexCount(page)).toHaveText('1025 Pokémon');
  });

  test('sin resultados lo dice y Quitar filtros lo restablece; cada cambio vuelve arriba', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await scrollList(page, 300 * 64);
    await expect.poll(() => listTop(page)).toBeGreaterThan(1000);
    await dexSearch(page).fill('s');
    await expect.poll(() => listTop(page)).toBe(0);
    await scrollList(page, 100 * 64);
    await dexDialog(page).getByLabel('Tipo').selectOption('water');
    await expect.poll(() => listTop(page)).toBe(0);
    await dexSearch(page).fill('zzzz');
    await expect(dexCount(page)).toHaveText('0 Pokémon');
    await expect(dexDialog(page)).toContainText('No hay ningún Pokémon con eso');
    await expect(dexRows(page)).toHaveCount(0);
    await dexDialog(page).getByRole('button', { name: 'Quitar filtros' }).click();
    await expect(dexCount(page)).toHaveText('1025 Pokémon');
    await expect(dexSearch(page)).toHaveValue('');
    await expect(dexDialog(page).getByLabel('Tipo')).toHaveValue('all');
    await expect(dexRows(page).first()).toContainText('Bulbasaur');
  });

  test('respuesta lenta: abrir el 25 y después el 1025 deja el 1025', async ({ page }) => {
    await mockSprites(page);
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route('**/pokedex/data/gen-1.json', async (route) => {
      await held;
      await route.continue();
    });
    await enterHall(page);
    await openDex(page);
    await openSpecies(page, '25', 'Pikachu');
    await expect(detailNumber(page)).toHaveText('#025');
    await expect(dexDetail(page)).not.toContainText('Pokémon Ratón'); // sigue esperando
    await dexToList(page).click();
    await openSpecies(page, '1025', 'Pecharunt');
    await expect(dexDetail(page)).toContainText('Pokémon Controlador');
    release();
    await afterFrames(page, 30); // que llegue también la respuesta vieja, si la hubiera
    await expect(detailNumber(page)).toHaveText('#1025');
    await expect(dexDetail(page).getByRole('heading', { name: 'Pecharunt' })).toBeVisible();
    await expect(dexDetail(page)).toContainText('Pokémon Controlador');
    await expect(dexDetail(page)).not.toContainText('Pokémon Ratón');
  });

  test('si falla el índice sale Reintentar y funciona; la lista nunca queda a medias', async ({
    page,
  }) => {
    await mockSprites(page);
    let failures = 1;
    await page.route('**/pokedex/data/index.json', (route) =>
      failures-- > 0 ? route.fulfill({ status: 500, body: 'error' }) : route.continue(),
    );
    await enterHall(page);
    await openLostBox(page);
    await dexObject(page).click();
    await expect(dexRetry(page)).toBeVisible();
    await expect(dexDialog(page)).toContainText('No se pudo cargar');
    await expect(dexRows(page)).toHaveCount(0);
    await dexRetry(page).click();
    await expect(dexCount(page)).toHaveText('1025 Pokémon');
    await expect(dexRetry(page)).toHaveCount(0);
    await expect(dexRows(page).first()).toContainText('Bulbasaur');
  });

  test('si falla una ficha sale Reintentar, funciona y no se vuelve a pedir lo que ya llegó', async ({
    page,
  }) => {
    await mockSprites(page);
    const data = watchData(page);
    let failures = 1;
    await page.route('**/pokedex/data/gen-1.json', (route) =>
      failures-- > 0 ? route.fulfill({ status: 500, body: 'error' }) : route.continue(),
    );
    await enterHall(page);
    await openDex(page);
    await openSpecies(page, 'pikachu', 'Pikachu');
    await expect(dexRetry(page)).toBeVisible();
    await expect(dexDetail(page).getByRole('heading', { name: 'Pikachu' })).toBeVisible();
    await dexRetry(page).click();
    await expect(dexDetail(page)).toContainText('Pokémon Ratón');
    await dexDetail(page).getByRole('button', { name: 'Siguiente' }).click();
    await expect(detailNumber(page)).toHaveText('#026');
    await expect(dexDetail(page)).toContainText('Pokémon Ratón'); // Raichu, de memoria
    expect(data.filter((url) => url.endsWith('gen-1.json'))).toHaveLength(2); // el fallo y el reintento
  });

  test('con las imágenes en 404 salen siluetas y todo lo demás sigue funcionando', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await mockSprites(page, { fail: true });
    await enterHall(page);
    await openDex(page);
    await expect(dexRows(page).first().locator('.dex-silhouette')).toBeVisible();
    await expect(dexRows(page).first()).toContainText('Bulbasaur');
    await openSpecies(page, 'pikachu', 'Pikachu');
    await expect(dexDetail(page).locator('.dex-silhouette').first()).toBeVisible();
    await expect(dexDetail(page)).toContainText('Pokémon Ratón');
    await expect(dexDetail(page).getByRole('heading', { name: 'Pikachu' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('solo las filas a la vista piden imagen, con carga diferida y sin enviar el origen', async ({
    page,
  }) => {
    const sprites = await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    const first = dexRows(page).first().locator('img');
    await expect(first).toHaveAttribute('referrerpolicy', 'no-referrer');
    await expect(first).toHaveAttribute('loading', 'lazy');
    await expect(first).toHaveAttribute('decoding', 'async');
    await expect(first).toHaveAttribute('alt', '');
    await expect(first).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
    );
    await expect.poll(() => sprites.length).toBeGreaterThan(3);
    expect(sprites.length).toBeLessThan(30);
    expect(sprites.every((url) => /\/sprites\/pokemon\/\d+\.png$/.test(url))).toBe(true);
  });

  test('el pie lleva el aviso de derechos tal cual', async ({ page }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await expect(dexDialog(page).locator('.dex-foot')).toHaveText(
      'Datos de PokéAPI. Pokémon es marca de Nintendo, Creatures y GAME FREAK. Web no oficial',
    );
  });

  test('Escape: de la ficha a la lista y de la lista a cerrar, con el foco en su sitio', async ({
    page,
  }) => {
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexSearch(page).fill('pikachu');
    await dexRows(page).first().getByRole('button').focus();
    await page.keyboard.press('Enter');
    await expect(dexDetail(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dexDetail(page)).toBeHidden();
    await expect(dexDialog(page)).toBeVisible();
    await expect(dexRows(page).first().getByRole('button')).toBeFocused();
    await page.keyboard.press('Escape');
    // Escape con la Pokédex encima de la caja vuelve a la caja, no cierra las dos.
    await expectBackInBox(page);
    // Enter la vuelve a sacar; Escape la guarda otra vez; un Escape más cierra la caja.
    await page.keyboard.press('Enter');
    await expect(dexDialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expectBackInBox(page);
    await page.keyboard.press('Escape');
    await expect(lostBox(page)).toBeHidden();
    await expect(lostButton(page)).toBeFocused();
  });

  test('una petición de cierre (la de Atrás en Android) cierra solo la Pokédex, no la caja', async ({
    page,
  }) => {
    // Atrás de Android sobre un <dialog> modal llega como petición de cierre (`cancel` y `close`);
    // `requestClose()` sigue ese mismo camino. Atrás de escritorio es un límite conocido (README).
    const errors = collectErrors(page);
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    const supported = await dexDialog(page).evaluate((dialog) => {
      if (typeof dialog.requestClose !== 'function') return false;
      dialog.requestClose();
      return true;
    });
    test.skip(!supported, 'Este Chromium no tiene HTMLDialogElement.requestClose');
    await expect(dexDialog(page)).toBeHidden();
    await expect(lostBox(page)).toBeVisible();
    await expect(dexObject(page)).toBeFocused();
    // Y otra petición, ya en la caja, la cierra.
    await lostBox(page).evaluate((dialog) => dialog.requestClose());
    await expect(lostBox(page)).toBeHidden();
    await expect(lostButton(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  for (const size of [
    { width: 360, height: 740 },
    { width: 740, height: 360 },
    { width: 1366, height: 768 },
  ]) {
    test(`${size.width}x${size.height}: el diálogo cabe, se desplaza por dentro y no desborda`, async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await page.setViewportSize(size);
      await mockSprites(page);
      await enterHall(page);
      await openDex(page);
      await expectNoHorizontalOverflow(page);
      await expectInView(dexSearch(page));
      await expect(dexRows(page).first()).toBeVisible();
      const dialogBox = await dexDialog(page).boundingBox();
      expect(dialogBox.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox.y).toBeGreaterThanOrEqual(0);
      expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(size.width + 1);
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(size.height + 1);
      await openSpecies(page, 'pikachu', 'Pikachu');
      await expectNoHorizontalOverflow(page);
      // En lo bajo la ficha entera se alcanza desplazando dentro del diálogo.
      const raichu = dexDetail(page).getByRole('button', { name: /Raichu/ });
      await raichu.scrollIntoViewIfNeeded();
      await expect(raichu).toBeInViewport();
      await expectNoHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  test('con el teclado del móvil abierto (360x400) el campo y la lista siguen a la vista', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 400 });
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await expectInView(dexSearch(page));
    await expect(dexRows(page).first()).toBeInViewport();
    await expectNoHorizontalOverflow(page);
  });

  test('con menos movimiento no hay animaciones del diálogo', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    const motion = await dexDialog(page).evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.animationName, style.transitionDuration];
    });
    expect(motion[0]).toBe('none');
    expect(motion[1].split(',').every((time) => parseFloat(time) === 0)).toBe(true);
    await dexClose(page).click();
    await expectBackInBox(page);
  });

  test('con el sonido apagado no crea ningún AudioContext al sacarla ni devolverla', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      globalThis.contexts = 0;
      const Original = globalThis.AudioContext;
      globalThis.AudioContext = class extends Original {
        constructor(...args) {
          super(...args);
          globalThis.contexts++;
        }
      };
    });
    await mockSprites(page);
    await enterHall(page);
    await openDex(page);
    await dexBack(page).click();
    await expectBackInBox(page);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => globalThis.contexts)).toBe(0);
  });

  test('con el sonido encendido suena pop al sacarla y coin al guardarla', async ({ page }) => {
    await spyOnSound(page);
    await mockSprites(page);
    await enterHall(page);
    await soundButton(page).click();
    await openLostBox(page); // la caja suena pop al abrirse: no cuenta
    await expect.poll(() => page.evaluate(() => globalThis.played.length)).toBeGreaterThan(0);
    await takePlayed(page);
    await dexObject(page).click();
    await expect(dexDialog(page)).toBeVisible();
    await expect(dexCount(page)).toHaveText('1025 Pokémon');
    expect(await takePlayed(page)).toEqual(['sine']); // pop
    await dexBack(page).click();
    // Suena al cerrarse el diálogo, un instante después del clic.
    const heard = [];
    await expect(async () => {
      heard.push(...(await takePlayed(page)));
      expect(heard).toEqual(['triangle', 'triangle']); // coin
    }).toPass();
  });

  test('desactivada con la constante: ni objeto en la caja, ni texto, ni peticiones', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const requested = [];
    page.on('request', (request) => requested.push(request.url()));
    const real = readFileSync(new URL('../games/portal/config.js', import.meta.url), 'utf8');
    expect(real).toMatch(/POKEDEX_ENABLED = true/);
    await page.route('**/games/portal/config.js', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: real.replace('POKEDEX_ENABLED = true', 'POKEDEX_ENABLED = false'),
      }),
    );
    await enterHall(page);
    await expect(page.locator('.cabinet')).toHaveCount(hallGames().length);
    await page.waitForLoadState('networkidle');
    await afterFrames(page, 150); // más que el plazo de la carga diferida (1 s)
    await centerOn(hallBoss(page));
    // La caja abierta: 6 objetos y ningún hueco de la Pokédex.
    await lostButton(page).click();
    await expect(lostBox(page)).toBeVisible();
    await expect(page.locator('.lost-object')).toHaveCount(6);
    await expect(dexObject(page)).toHaveCount(0);
    await expect(page.locator('.lost-objects')).toHaveAttribute('data-count', '6');
    const trace = await page.evaluate(() => ({
      html: document.documentElement.outerHTML,
      names: [...document.querySelectorAll('[aria-label], [title]')].map(
        (el) => el.getAttribute('aria-label') ?? el.getAttribute('title'),
      ),
      pockets: document.querySelectorAll('[data-pocket] > *').length,
    }));
    expect(trace.html).not.toMatch(/pok[eé]dex/i);
    expect(trace.names.join('|')).not.toMatch(/pok[eé]dex/i);
    expect(trace.pockets).toBe(0);
    await expect(page.locator('.dex-pocket')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Pokédex/ })).toHaveCount(0);
    expect(requested.filter((url) => url.includes('/games/portal/pokedex/'))).toEqual([]);
    expect(requested.filter((url) => url.includes('raw.githubusercontent.com'))).toEqual([]);
    expect(errors).toEqual([]);
  });
});

// ===== Todo el recorrido con el teclado, sin ratón ni dedo =====

// Pulsa Tab (o Mayús+Tab) hasta que el foco llega al elemento: es lo que haría quien no usa ratón.
async function tabTo(page, locator, { back = false, max = 90 } = {}) {
  const key = back ? 'Shift+Tab' : 'Tab';
  const handle = await locator.first().elementHandle();
  for (let step = 0; step < max; step++) {
    if (await handle.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(key);
  }
  throw new Error(`El foco no llegó a ${locator} con ${max} pulsaciones de ${key}`);
}

const focusName = (page) =>
  page.evaluate(() => {
    const { activeElement } = document;
    return activeElement?.getAttribute('aria-label') ?? activeElement?.textContent?.trim() ?? '';
  });

test('de la entrada a la Pokédex solo con el teclado', async ({ page }) => {
  const errors = collectErrors(page);
  await mockExternal(page);
  await mockSprites(page);
  await page.goto('/');

  // Entrada: dos veces el timbre, nombre, Enter y "Entrar al salón".
  await tabTo(page, bell(page));
  await page.keyboard.press('Enter');
  await expect(nameField(page)).toBeHidden(); // el jefe despierta, aún sin pedir el nombre
  await page.keyboard.press('Enter');
  await expect(nameField(page)).toBeFocused();
  await page.keyboard.type('Lola');
  await page.keyboard.press('Enter');
  await expect(bossSays(page)).toContainText('Lola');
  await expect(passButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expectInHall(page);
  await expect(page.locator('.cabinet:focus')).toHaveCount(1);
  expect(await storedName(page)).toBe('Lola');

  // Plano: se abre desde los controles, se busca, se juega y Escape devuelve a la máquina.
  await tabTo(page, planButton(page), { back: true });
  await page.keyboard.press('Enter');
  await expect(plan(page)).toBeVisible();
  await tabTo(page, planSearch(page));
  await page.keyboard.type('ajedrez');
  await expect(planRows(page)).toHaveCount(1);
  await tabTo(page, playFromPlan(page, 'chess'));
  await expect.poll(() => focusName(page)).toMatch(/Jugar/);
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
  await expect(gameFrames(page)).toHaveCount(1);
  await expect(page.locator('#overlay-title')).toHaveText('Ajedrez');
  await expect(plan(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expectHallReady(page);
  await expect(cabinet(page, 'chess')).toBeFocused();

  // DJ Gengis: pincha con Espacio y para con Enter.
  await tabTo(page, djBody(page));
  await page.keyboard.press('Space');
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(djBody(page)).toHaveAttribute('aria-pressed', 'false');

  // Pokédex: en la caja de objetos perdidos. Enter abre la caja, Tab llega a ella, Enter la saca
  // y Escape la guarda, con el foco de vuelta en su objeto.
  await tabTo(page, lostButton(page), { back: true });
  await page.keyboard.press('Enter');
  await expect(lostBox(page)).toBeVisible();
  await tabTo(page, dexObject(page));
  await expect(dexObject(page)).toHaveAccessibleName('Pokédex. Lo perdió Pablo');
  await page.keyboard.press('Enter');
  await expect(dexDialog(page)).toBeVisible();
  await expect(dexCount(page)).toHaveText('1025 Pokémon');
  await page.keyboard.press('Escape');
  await expectBackInBox(page);
  await page.keyboard.press('Enter');
  await expect(dexDialog(page)).toBeVisible();
  await tabTo(page, dexSearch(page));
  await page.keyboard.type('pikachu');
  await expect(dexRows(page)).toHaveCount(count({ query: 'pikachu' }));
  await tabTo(page, dexRows(page).first().getByRole('button')); // tras los filtros
  await page.keyboard.press('Enter');
  await expect(dexDetail(page)).toBeVisible();
  await expect(dexDetail(page).getByRole('heading', { name: /Pikachu/ })).toBeVisible();

  // Escape de dentro afuera: ficha, lista, caja, salón.
  await page.keyboard.press('Escape');
  await expect(dexDetail(page)).toBeHidden();
  await expect(dexDialog(page)).toBeVisible();
  await expect(dexRows(page).first().getByRole('button')).toBeFocused();
  await page.keyboard.press('Escape');
  await expectBackInBox(page);
  await page.keyboard.press('Escape');
  await expect(lostBox(page)).toBeHidden();
  await expect(lostButton(page)).toBeFocused();
  await page.keyboard.press('Escape'); // sin nada abierto no pasa nada
  await expect(lostButton(page)).toBeFocused();
  await expect(overlay(page)).not.toHaveClass(/open/);
  expect(errors).toEqual([]);
});

// ===== Texto grande: nada se corta ni se sale de su caja =====

// Cuánto se sale el texto de `element` por cada lado de su caja (0 si cabe), con la tipografía ya cargada.
const textSpill = (locator) =>
  locator.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const text = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return {
      right: Math.max(0, Math.round(text.right - box.right)),
      bottom: Math.max(0, Math.round(text.bottom - box.bottom)),
      scrollX: Math.max(0, element.scrollWidth - element.clientWidth - 1), // 1 px de redondeo
      scrollY: Math.max(0, element.scrollHeight - element.clientHeight - 1),
    };
  });

for (const size of [
  { width: 360, height: 740 },
  { width: 1366, height: 768 },
]) {
  test(`con el texto al 150 % (raíz de 24 px) la cabecera, la entrada y la Pokédex caben en ${size.width}x${size.height}`, async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await mockSprites(page);
    await page.setViewportSize(size);
    const bigText = () =>
      page
        .addStyleTag({ content: 'html { font-size: 24px !important; }' })
        .then(() => page.evaluate(() => document.fonts.ready));

    // Entrada: el rótulo de la puerta.
    await page.goto('/');
    await bigText();
    await expect(page.locator('.door-sign')).toBeVisible();
    expect(await textSpill(page.locator('.door-sign'))).toEqual({
      right: 0,
      bottom: 0,
      scrollX: 0,
      scrollY: 0,
    });
    await expectNoHorizontalOverflow(page);

    // Pasillo: el nombre del salón dentro del techo y los controles a su lado, de 44 px.
    await page.evaluate(() => {
      localStorage.setItem('sma_player_name', 'Lola');
      sessionStorage.setItem('sma_portal_inside', '1');
    });
    await page.reload();
    await bigText();
    await expect(page.locator('.cabinet').first()).toBeVisible();
    const header = await page.evaluate(() => {
      const brand = document.querySelector('.brand');
      const ceiling = document.querySelector('.ceiling').getBoundingClientRect();
      const box = brand.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(brand);
      const text = range.getBoundingClientRect();
      const controls = [...document.querySelectorAll('#controls button')]
        .filter((button) => button.getClientRects().length)
        .map((button) => button.getBoundingClientRect());
      const shown = getComputedStyle(brand).position !== 'absolute';
      return {
        shown,
        // El texto, dentro del techo (sin su viga de 6 px) y sin pisar los controles.
        textAbove: Math.round(ceiling.top - text.top),
        textBelow: Math.round(text.bottom - (ceiling.bottom - 6)),
        textRight: Math.round(text.right - Math.min(...controls.map((c) => c.left))),
        textWide: Math.round(text.width - box.width),
        controls: controls.map((c) => ({
          w: Math.round(c.width),
          h: Math.round(c.height),
          left: Math.round(c.left),
          right: Math.round(c.right),
          bottom: Math.round(c.bottom),
        })),
        view: { width: innerWidth, height: innerHeight },
        ceilingBottom: Math.round(ceiling.bottom),
      };
    });
    if (header.shown && size.width > 600) expect(header.textRight).toBeLessThanOrEqual(0);
    if (header.shown) {
      expect(header.textAbove).toBeLessThanOrEqual(0);
      expect(header.textBelow).toBeLessThanOrEqual(0);
      expect(header.textWide).toBeLessThanOrEqual(1);
    }
    for (const control of header.controls) {
      expect(Math.min(control.w, control.h)).toBeGreaterThanOrEqual(44);
      expect(control.left).toBeGreaterThanOrEqual(0);
      expect(control.right).toBeLessThanOrEqual(header.view.width);
    }
    await expectNoHorizontalOverflow(page);

    // Pokédex abierta: el título cabe y Cerrar sigue entero.
    await openDex(page);
    await expect(dexDialog(page).locator('.dex-title')).toBeVisible();
    expect(await textSpill(dexDialog(page).locator('.dex-title'))).toEqual({
      right: 0,
      bottom: 0,
      scrollX: 0,
      scrollY: 0,
    });
    const close = await dexClose(page).boundingBox();
    expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(44);
    expect(close.x + close.width).toBeLessThanOrEqual(size.width);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}
