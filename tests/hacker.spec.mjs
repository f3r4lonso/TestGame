/* global document -- dentro de evaluate */
// Morry en el salón y los cinco niveles de su ordenador.
import { test, expect } from '@playwright/test';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

const FINAL = 'SALON{clave_de_prueba}';
const REAL = {
  sma_scores: '{"snake":123,"2048":4096}',
  sma_snake_high: '123',
  sma_hack_otra: 'no-se-toca',
};

const desk = (page) => page.frameLocator('#game-container iframe');

async function openMorry(page) {
  const accept = page.getByRole('button', { name: 'Aceptar el reto' });
  await accept.scrollIntoViewIfNeeded();
  await accept.click();
  await expect(page.locator('#overlay-title')).toHaveText('El PC de Morry');
  const game = desk(page);
  await expect(game.locator('#level-title')).toContainText('Nivel');
  return game;
}

// Todo lo guardado salvo las dos claves del hacker.
const otherKeys = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).filter(
        ([key]) => key !== 'sma_hack_record' && key !== 'sma_hack_progress',
      ),
    ),
  );

function controls(game) {
  const input = game.locator('#input');
  const button = (name) => game.getByRole('button', { name, exact: true });
  return {
    input,
    button,
    async type(command) {
      await input.fill(command);
      await button('Ejecutar').click();
    },
    // El último trozo tocable de la terminal que casa con `text`.
    token: (text) => game.locator('#log .paste', { hasText: text }).last(),
    async next(level) {
      await button('Siguiente nivel').click();
      await expect(game.locator('#level-title')).toContainText(`Nivel ${level} de 5`);
    },
  };
}

test('los cinco niveles, del salón a «Salón hackeado»', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await page.evaluate((real) => {
    for (const [key, value] of Object.entries(real)) localStorage.setItem(key, value);
  }, REAL);
  const game = await openMorry(page);
  const before = await otherKeys(page);
  const { input, button, type, token, next } = controls(game);
  const win = game.locator('#win');

  // 1: el récord
  await expect(game.locator('#level-title')).toContainText('Nivel 1 de 5');
  await button('cat leeme.txt').click();
  await button('storage').click();
  await expect(game.locator('#log')).toContainText('sma_hack_record = 999999');
  await type('storage sma_hack_record 999999');
  await expect(win).toBeEmpty();
  await type('storage sma_hack_record 1000000');
  await expect(win).toContainText('SALON{record_falso}');
  await next(2);

  // 2: la clave partida, sin teclear los trozos
  await button('decodificar base64').click();
  await button('cat parte1.txt').click();
  await token('U0FMT057').click();
  await expect(win).toBeEmpty();
  await button('cat parte2.txt').click();
  await token('YV9hYmll').click();
  await expect(input).toHaveValue('decodificar base64 U0FMT057Y2FycGV0YV9hYmllcnRhfQ==');
  await button('Ejecutar').click();
  await expect(win).toContainText('SALON{carpeta_abierta}');
  await next(3);

  // 3: rot 7 y base64
  await button('cat nota.txt').click();
  await button('decodificar rot').click();
  await input.pressSequentially('7');
  await token('At90').click();
  await button('Ejecutar').click();
  await expect(win).toBeEmpty();
  await button('decodificar base64').click();
  await game.locator('#log .paste').last().click();
  await button('Ejecutar').click();
  await expect(win).toContainText('SALON{galeria_cifrada}');
  await next(4);

  // 4: el pase
  await type('curl /api/hack/pase');
  await expect(token('eyJ')).toBeVisible();
  await button('curl').click();
  await input.pressSequentially('panel?pase=');
  await token('eyJ').click();
  await button('Ejecutar').click();
  await expect(game.locator('#log .error').last()).toContainText('403');
  await expect(win).toBeEmpty();
  await type('codificar base64 {"usuario":"invitado","admin":true}');
  await button('curl').click();
  await input.pressSequentially('panel?pase=');
  await token('eyJ').click();
  await button('Ejecutar').click();
  await expect(win).toContainText('SALON{nunca_te_fies_del_cliente}');
  await next(5);

  // 5: la caja
  await type('curl /api/hack/caja/documentos?id=0');
  await expect(game.locator('#log')).toContainText('PRIVADO DEL JEFE');
  await type('curl /api/hack/caja/abrir?codigo=1');
  await expect(game.locator('#log .error').last()).toContainText('403');
  await expect(game.locator('#final')).toBeHidden();
  await type('curl /api/hack/caja/abrir?codigo=73212');
  await expect(game.getByRole('heading', { name: 'Salón hackeado' })).toBeVisible();
  await expect(game.locator('#final-name')).toHaveText(
    'Lola, has abierto la caja fuerte del jefe.',
  );
  await expect(game.locator('#final-key')).toHaveText(`Clave final: ${FINAL}`);
  await expect(button('Jugar de nuevo')).toBeHidden();

  expect(await otherKeys(page)).toEqual(before);
  for (const [key, value] of Object.entries(REAL)) expect(before[key]).toBe(value);

  // Cerrar y volver: pantalla final sin clave, y se puede empezar otra vez.
  await page.locator('#btn-back').click();
  await expect(page.locator('#game-overlay')).not.toHaveClass(/open/);
  await openMorry(page).catch(() => {}); // sin título de nivel: se abre en la pantalla final
  await expect(game.locator('#final')).toBeVisible();
  await expect(game.locator('#final-key')).toBeEmpty();
  await button('Jugar de nuevo').click();
  await expect(game.locator('#level-title')).toContainText('Nivel 1 de 5');
  expect(
    await page.evaluate(() => [
      localStorage.getItem('sma_hack_progress'),
      localStorage.getItem('sma_hack_record'),
    ]),
  ).toEqual(['0', '999999']);
  expect(await otherKeys(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('el progreso se conserva al cerrar, las pistas se repiten y lo escrito es texto', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await enterHall(page);
  const game = await openMorry(page);
  const { button, type, next } = controls(game);
  await type('<img src=x onerror=alert(1)>');
  await expect(game.locator('#log')).toContainText('No conozco "<img"');
  await expect(game.locator('#log img')).toHaveCount(0);
  for (let i = 0; i < 4; i++) await button('Pista').click();
  await expect(game.locator('#log .morry', { hasText: 'Pista 3/3' })).toHaveCount(2);
  await type('storage sma_hack_record 1000000');
  await next(2);
  await expectNoHorizontalOverflow(page);
  await page.locator('#btn-back').click();
  await openMorry(page);
  await expect(game.locator('#level-title')).toContainText('Nivel 2 de 5');
  expect(errors).toEqual([]);
});

test('sin servidor, el nivel 4 lo dice', async ({ page }) => {
  const errors = collectErrors(page);
  await page.route('**/api/hack/**', (route) => route.abort());
  await enterHall(page);
  await page.evaluate(() => localStorage.setItem('sma_hack_progress', '3'));
  const game = await openMorry(page);
  await controls(game).type('curl /api/hack/pase');
  await expect(game.locator('#log .error')).toHaveText('El servidor está apagado');
  // La petición abortada es la que provoca esta prueba.
  expect(errors.filter((error) => !error.includes('/api/hack/'))).toEqual([]);
});

test('una respuesta atrasada del nivel 4 no abre la caja del nivel 5', async ({ page }) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  let requests = 0;
  await page.route('**/api/hack/panel**', async (route) => {
    if (++requests === 2) await held;
    await route.continue();
  });
  await enterHall(page);
  await page.evaluate(() => localStorage.setItem('sma_hack_progress', '3'));
  const game = await openMorry(page);
  const { button, type, next } = controls(game);
  const pass = 'eyJ1c3VhcmlvIjoiaW52aXRhZG8iLCJhZG1pbiI6dHJ1ZX0=';
  await type(`curl /api/hack/panel?pase=${pass}`);
  await type(`curl /api/hack/panel?pase=${pass}`); // p. ej. doble Intro con red lenta
  await expect(button('Siguiente nivel')).toBeVisible();
  await expect.poll(() => requests).toBe(2);
  await next(5);
  await type('ayuda'); // hace cola tras la petición retenida: al verse, esa ya se procesó
  const answered = page.waitForResponse('**/api/hack/panel**');
  release();
  await answered;
  await expect(game.locator('#log')).toContainText('esta lista');
  expect(await game.locator('body').evaluate(() => document.querySelector('#final').hidden)).toBe(
    true,
  );
});

test('la pegatina «ROT 7» se lee entera, sin el botón encima', async ({ page }) => {
  await enterHall(page);
  await page.locator('.hall-hacker').scrollIntoViewIfNeeded();
  const sticker = page.locator('.hall-hacker-body svg text');
  await expect(sticker).toHaveText('ROT 7');
  // Línea base de las letras en píxeles de la ventana.
  const baseline = await sticker.evaluate((text) => {
    const matrix = text.getScreenCTM();
    return matrix.b * text.x.baseVal[0].value + matrix.d * text.y.baseVal[0].value + matrix.f;
  });
  const button = await page.getByRole('button', { name: 'Aceptar el reto' }).boundingBox();
  expect(baseline).toBeLessThanOrEqual(button.y);
});
