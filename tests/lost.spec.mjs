/* global document -- dentro de evaluate */
// La caja de objetos perdidos: se abre desde el mostrador o desde el pasillo, cada objeto con su
// etiqueta, el jefe comenta y los juegos y juguetes funcionan. Nada sale a la red.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { bossLines } from '../games/portal/boss-lines.js';
import { ANSWERS } from '../games/portal/lost/eight-ball.js';
import { lostObjects } from '../games/portal/lost/objects.js';
import { collectErrors, enterHall } from './helpers.mjs';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);

// Las imágenes de la Pokédex y cualquier otra salida a la red se cortan aquí: nada llama fuera.
async function offline(page) {
  const outside = [];
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => {
    const url = route.request().url();
    if (url.startsWith('https://raw.githubusercontent.com/')) {
      return route.fulfill({ contentType: 'image/png', body: PNG });
    }
    outside.push(url);
    return route.fulfill({ status: 204, body: '' });
  });
  return outside;
}

const lostButton = (page) => page.locator('#btn-lost');
const box = (page) => page.locator('dialog#lost-box');
const objects = (page) => page.locator('.lost-object');
const object = (page, id) => page.locator(`.lost-object[data-object="${id}"]`);
const bubble = (page) => page.locator('.lost-bubble');
const toyView = (page) => page.locator('.lost-toy');
const toyMount = (page, id) => page.locator(`.lost-toy-mount[data-toy="${id}"]`);
const stow = (page) => page.locator('.lost-stow');
const overlay = (page) => page.locator('#game-overlay');
const soundButton = (page) => page.locator('#btn-sound');
const mini = (page) => page.locator('#btn-walkman');
const miniOpen = (page) => page.locator('#btn-walkman-open');
const dex = (page) => page.locator('#pokedex');

async function press(page, locator, isMobile) {
  if (isMobile) await locator.tap();
  else await locator.click();
}

async function openBox(page, isMobile = false) {
  await expect(lostButton(page)).toBeVisible();
  await press(page, lostButton(page), isMobile);
  await expect(box(page)).toBeVisible();
  await expect(objects(page).first()).toBeFocused();
}

// Entra en una máquina del pasillo con el teclado (sin depender de dónde esté a la vista).
async function openSnake(page) {
  await page.locator('.cabinet[data-game="snake"]').focus();
  await page.keyboard.press('Enter');
  await expect(overlay(page)).toHaveClass(/open/);
}

// La frase visible del bocadillo es una de las de esa fuente.
async function expectBossSays(page, source) {
  await expect(bubble(page)).toHaveClass(/show/);
  await expect.poll(async () => bossLines[source].includes(await bubble(page).textContent())).toBe(true);
}

test.describe('caja de objetos perdidos', () => {
  for (const desk of [true, false]) {
    test(`se abre desde ${desk ? 'el mostrador' : 'el pasillo'} con los 7 objetos, sus etiquetas y el jefe`, async ({
      page,
      isMobile,
    }) => {
      const errors = collectErrors(page);
      const outside = await offline(page);
      if (desk) await page.goto('/');
      else await enterHall(page);
      await expect(lostButton(page)).toHaveAccessibleName('Objetos perdidos');
      await expect(lostButton(page)).toHaveAttribute('data-at-desk', '');
      await expect(lostButton(page)).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(page.locator('#btn-cubo')).toHaveCount(0);
      await openBox(page, isMobile);
      await expect(box(page)).toHaveAccessibleName('Objetos perdidos');
      await expect(objects(page)).toHaveCount(7);
      expect(
        await objects(page).evaluateAll((all) => all.map((button) => button.dataset.object)),
      ).toEqual(lostObjects.map(({ id }) => id));
      for (const { id, name, owner } of lostObjects) {
        await expect(object(page, id)).toHaveAccessibleName(`${name}. Lo perdió ${owner}`);
        await expect(object(page, id)).toContainText(`Perdido por${owner}`);
        await expect(object(page, id)).toBeVisible();
        const size = await object(page, id).boundingBox();
        expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
      }
      await expectBossSays(page, 'lost-open');
      await expect(page.locator('.lost-live')).toHaveAttribute('aria-live', 'polite');
      // Escape en la caja la cierra y el foco vuelve a su botón.
      await page.keyboard.press('Escape');
      await expect(box(page)).toBeHidden();
      await expect(lostButton(page)).toBeFocused();
      expect(outside).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  for (const [id, path] of [
    ['truco', /games\/truco\/index\.html$/],
    ['solitaire', /games\/solitaire\/index\.html$/],
    ['cubo', /games\/cubo\/index\.html$/],
  ]) {
    test(`${id}: abre la capa de juego y al cerrarla se vuelve al salón`, async ({
      page,
      isMobile,
    }) => {
      const errors = collectErrors(page);
      await offline(page);
      await enterHall(page);
      await openBox(page, isMobile);
      await press(page, object(page, id), isMobile);
      await expectBossSays(page, `lost-${id}`);
      await expect(overlay(page)).toHaveClass(/open/);
      await expect(box(page)).toBeHidden();
      await expect(page.locator('#game-container iframe')).toHaveAttribute('src', path);
      await page.locator('#btn-back').click();
      await expect(overlay(page)).not.toHaveClass(/open/);
      await expect(box(page)).toBeHidden(); // al salón, no a la caja
      await expect(lostButton(page)).toBeFocused();
      await expect(page.locator('#hallway')).toHaveJSProperty('inert', false);
      expect(errors).toEqual([]);
    });
  }

  test('con menos movimiento el juego se abre sin esperar y no se puede sacar otro a la vez', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await offline(page);
    await enterHall(page);
    await openBox(page);
    await object(page, 'truco').click();
    await expect(overlay(page)).toHaveClass(/open/);
    await expect(page.locator('#overlay-title')).toContainText(/truco/i);
    await page.keyboard.press('Escape');
    await expect(lostButton(page)).toBeFocused();
  });

  test('sacar un juego y otro enseguida abre solo el primero', async ({ page }) => {
    await offline(page);
    await enterHall(page);
    await openBox(page);
    await object(page, 'truco').click();
    await object(page, 'solitaire').click({ force: true });
    await expect(overlay(page)).toHaveClass(/open/);
    await expect(page.locator('#game-container iframe')).toHaveCount(1);
    await expect(page.locator('#game-container iframe')).toHaveAttribute('src', /truco/);
  });

  test('bola 8: Agitar contesta con una de sus respuestas, bajo la bola y anunciada', async ({
    page,
    isMobile,
  }) => {
    const errors = collectErrors(page);
    await offline(page);
    await enterHall(page);
    await openBox(page, isMobile);
    await press(page, object(page, 'eight'), isMobile);
    await expectBossSays(page, 'lost-eight');
    await expect(toyView(page)).toBeVisible();
    await expect(page.locator('#lost-toy-title')).toHaveText('Bola 8 mágica');
    const shake = toyMount(page, 'eight').getByRole('button', { name: 'Agitar', exact: true });
    await expect(shake).toBeVisible();
    const answer = toyMount(page, 'eight').locator('.eight-ball__live');
    await expect(answer).toHaveAttribute('role', 'status');
    await expect(answer).toHaveAttribute('aria-live', 'polite');
    await press(page, shake, isMobile);
    await expect(shake).toHaveAttribute('aria-disabled', 'true'); // durante el meneo, sin perder el foco
    await expect.poll(async () => ANSWERS.includes(await answer.textContent())).toBe(true);
    const first = await answer.textContent();
    await expect(shake).not.toHaveAttribute('aria-disabled', 'true');
    await press(page, shake, isMobile);
    await expect
      .poll(async () => {
        const text = await answer.textContent();
        return ANSWERS.includes(text) && text !== first;
      })
      .toBe(true);
    // Guardar en la caja: vuelve a la caja con el foco en el objeto.
    await press(page, stow(page), isMobile);
    await expect(toyView(page)).toBeHidden();
    await expect(object(page, 'eight')).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('laberinto: las flechas mueven la bola y Escape lo guarda', async ({ page, isMobile }) => {
    const errors = collectErrors(page);
    await offline(page);
    await enterHall(page);
    await openBox(page, isMobile);
    await press(page, object(page, 'maze'), isMobile);
    await expectBossSays(page, 'lost-maze');
    const canvas = toyMount(page, 'maze').locator('canvas');
    await expect(canvas).toBeFocused();
    await expect(canvas).toHaveAttribute('data-level', '1');
    await expect(canvas).toHaveAttribute('data-ball-x', /\d/);
    const where = async () => [
      await canvas.getAttribute('data-ball-x'),
      await canvas.getAttribute('data-ball-y'),
    ];
    const start = await where();
    // Una pared puede tapar un lado: se prueba en las cuatro direcciones hasta que se mueva.
    let moved = false;
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await page.keyboard.down(key);
      try {
        await expect.poll(where, { timeout: 1500 }).not.toEqual(start);
        moved = true;
      } catch {
        // esa dirección estaba tapada
      } finally {
        await page.keyboard.up(key);
      }
      if (moved) break;
    }
    expect(moved, 'la bola no se movió con ninguna flecha').toBe(true);
    await page.keyboard.press('Escape');
    await expect(toyView(page)).toBeHidden();
    await expect(box(page)).toBeVisible();
    await expect(object(page, 'maze')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(box(page)).toBeHidden();
    await expect(lostButton(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('walkman: play enciende el sonido, guardado sonando queda en la barra, un juego lo calla y apagar lo pausa', async ({
    page,
    isMobile,
  }) => {
    const errors = collectErrors(page);
    await offline(page);
    await enterHall(page);
    await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false'); // apagado de serie
    await openBox(page, isMobile);
    await press(page, object(page, 'walkman'), isMobile);
    await expectBossSays(page, 'lost-walkman');
    const keys = toyMount(page, 'walkman');
    for (const name of ['Reproducir', 'Rebobinar', 'Avanzar', 'Dar la vuelta']) {
      await expect(keys.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(keys.locator('.walkman-title')).toHaveText(/^Cara A, tema 1: /);
    await press(page, keys.getByRole('button', { name: 'Reproducir', exact: true }), isMobile);
    await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(keys.getByRole('button', { name: 'Pausa', exact: true })).toBeVisible();
    await press(page, keys.getByRole('button', { name: 'Avanzar', exact: true }), isMobile);
    await expect(keys.locator('.walkman-title')).toHaveText(/^Cara A, tema 2: /);
    await press(page, keys.getByRole('button', { name: 'Dar la vuelta', exact: true }), isMobile);
    await expect(keys.locator('.walkman-title')).toHaveText(/^Cara B, /);
    await expect(mini(page)).toHaveCount(0); // con el walkman en la mano no hay minirreproductor

    // Guardado sonando: el minirreproductor aparece en la barra.
    await press(page, stow(page), isMobile);
    await expect(object(page, 'walkman')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(box(page)).toBeHidden();
    await expect(mini(page)).toBeVisible();
    await expect(mini(page)).toHaveAccessibleName('Walkman: pausar');
    await expect(miniOpen(page)).toBeVisible();

    // Un juego lo suspende y cerrarlo lo reanuda.
    await openSnake(page);
    await expect(mini(page)).toHaveAccessibleName('Walkman: reanudar');
    await page.locator('#btn-back').click();
    await expect(overlay(page)).not.toHaveClass(/open/);
    await expect(mini(page)).toHaveAccessibleName('Walkman: pausar');

    // Desde el minirreproductor se vuelve a abrir el walkman en la caja.
    await press(page, miniOpen(page), isMobile);
    await expect(box(page)).toBeVisible();
    await expect(toyMount(page, 'walkman').getByRole('button', { name: 'Pausa' })).toBeVisible();
    await expect(mini(page)).toHaveCount(0);
    await press(page, stow(page), isMobile);
    await page.keyboard.press('Escape');
    await expect(mini(page)).toBeVisible();

    // Apagar el sonido lo pausa y quita el minirreproductor, sin dejar el foco perdido.
    await press(page, soundButton(page), isMobile);
    await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(mini(page)).toHaveCount(0);
    await expect(miniOpen(page)).toHaveCount(0);
    // Volver a encenderlo no lo reanuda solo.
    await press(page, soundButton(page), isMobile);
    await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(mini(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('walkman pausado a mano desde la barra: no vuelve a sonar al cerrar un juego', async ({
    page,
  }) => {
    await offline(page);
    await enterHall(page);
    await openBox(page);
    await object(page, 'walkman').click();
    await toyMount(page, 'walkman').getByRole('button', { name: 'Reproducir' }).click();
    await stow(page).click();
    await page.keyboard.press('Escape');
    await expect(mini(page)).toHaveAccessibleName('Walkman: pausar');
    await mini(page).click();
    await expect(mini(page)).toHaveCount(0);
    await expect(soundButton(page)).toBeFocused(); // el foco no se pierde al quitarse el botón
    await openSnake(page);
    await page.locator('#btn-back').click();
    await expect(overlay(page)).not.toHaveClass(/open/);
    await expect(mini(page)).toHaveCount(0);
    await openBox(page);
    await object(page, 'walkman').click();
    await expect(toyMount(page, 'walkman').getByRole('button', { name: 'Reproducir' })).toBeVisible();
  });

  test('Pokédex: se abre encima de la caja; Escape y «Guardar en la caja» vuelven a la caja', async ({
    page,
    isMobile,
  }) => {
    const errors = collectErrors(page);
    const outside = await offline(page);
    await enterHall(page);
    await openBox(page, isMobile);
    await press(page, object(page, 'pokedex'), isMobile);
    await expect(dex(page)).toBeVisible();
    await expect(page.locator('.dex-count')).toHaveText('1025 Pokémon');
    await expectBossSays(page, 'pokedex');
    await expect(box(page)).toHaveJSProperty('open', true); // sigue abierta debajo
    await page.keyboard.press('Escape');
    await expect(dex(page)).toBeHidden();
    await expect(box(page)).toBeVisible();
    await expect(object(page, 'pokedex')).toBeFocused();
    await expectBossSays(page, 'pokedexBack');

    await press(page, object(page, 'pokedex'), isMobile);
    await expect(dex(page)).toBeVisible();
    const give = dex(page).locator('.dex-give');
    await expect(give).toHaveText('Guardar en la caja');
    await press(page, give, isMobile);
    await expect(dex(page)).toBeHidden();
    await expect(box(page)).toBeVisible();
    await expect(object(page, 'pokedex')).toBeFocused();
    // Lo que se quitó con la caja no vuelve.
    await expect(page.locator('.dex-pocket, #btn-pokedex')).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem('sma_portal_pokedex'))).toBeNull();
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('con POKEDEX_ENABLED falso hay 6 objetos y ni rastro de la Pokédex', async ({ page }) => {
    const errors = collectErrors(page);
    const requested = [];
    page.on('request', (request) => requested.push(request.url()));
    await offline(page);
    const real = readFileSync(new URL('../games/portal/config.js', import.meta.url), 'utf8');
    expect(real).toMatch(/POKEDEX_ENABLED = true/);
    await page.route('**/games/portal/config.js', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: real.replace('POKEDEX_ENABLED = true', 'POKEDEX_ENABLED = false'),
      }),
    );
    await enterHall(page);
    await openBox(page);
    await expect(objects(page)).toHaveCount(6);
    await expect(object(page, 'pokedex')).toHaveCount(0);
    expect(
      await objects(page).evaluateAll((all) => all.map((button) => button.dataset.object)),
    ).toEqual(lostObjects.filter(({ id }) => id !== 'pokedex').map(({ id }) => id));
    const html = await box(page).evaluate((dialog) => dialog.outerHTML);
    expect(html).not.toMatch(/pok[eé]dex|Pablo/i);
    expect(requested.filter((url) => url.includes('/games/portal/pokedex/'))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('todo con el teclado: abrir, sacar, usar, guardar y cerrar', async ({ page }) => {
    const errors = collectErrors(page);
    await offline(page);
    await enterHall(page);
    await lostButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(box(page)).toBeVisible();
    await expect(object(page, 'truco')).toBeFocused();
    // Tab recorre los objetos en orden y no se sale del diálogo.
    for (const { id } of lostObjects.slice(1)) {
      await page.keyboard.press('Tab');
      await expect(object(page, id)).toBeFocused();
    }
    // Bola 8: Enter la saca, Tab hasta Agitar, Espacio agita.
    await object(page, 'eight').focus();
    await page.keyboard.press('Enter');
    await expect(toyView(page)).toBeVisible();
    const shake = toyMount(page, 'eight').getByRole('button', { name: 'Agitar', exact: true });
    for (let i = 0; i < 10 && !(await shake.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(shake).toBeFocused();
    await page.keyboard.press('Space');
    await expect
      .poll(async () =>
        ANSWERS.includes(await toyMount(page, 'eight').locator('.eight-ball__live').textContent()),
      )
      .toBe(true);
    await expect(shake).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(object(page, 'eight')).toBeFocused();
    // Truco con Enter: se abre el juego y Escape vuelve al salón con el foco en el botón.
    await object(page, 'truco').focus();
    await page.keyboard.press('Enter');
    await expect(overlay(page)).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(overlay(page)).not.toHaveClass(/open/);
    await expect(lostButton(page)).toBeFocused();
    // Y la caja se vuelve a abrir.
    await page.keyboard.press('Enter');
    await expect(box(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(box(page)).toBeHidden();
    await expect(lostButton(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('cada juguete se descarga al sacarlo, no antes', async ({ page }) => {
    const loaded = [];
    page.on('request', (request) => {
      const match = /\/games\/portal\/lost\/([\w-]+)\.js/.exec(request.url());
      if (match) loaded.push(match[1]);
    });
    await offline(page);
    await enterHall(page);
    await page.waitForLoadState('networkidle');
    expect(loaded).toEqual([]);
    await openBox(page);
    expect(loaded).not.toContain('eight-ball');
    expect(loaded).not.toContain('maze');
    expect(loaded).not.toContain('walkman');
    await object(page, 'maze').click();
    await expect(toyMount(page, 'maze').locator('canvas')).toBeVisible();
    expect(loaded).toContain('maze');
    expect(loaded).not.toContain('walkman');
  });
});
