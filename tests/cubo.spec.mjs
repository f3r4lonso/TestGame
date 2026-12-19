import { expect, test } from '@playwright/test';
import { enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

const path = '/games/cubo/index.html';
const button = (page, name) => page.getByRole('button', { name, exact: true });

test.beforeEach(({ page }) => {
  const issues = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    // Chromium avisa al leer el framebuffer para vídeo/capturas. No filtrar errores ni otros avisos.
    if (
      message.type() === 'warning' &&
      /^\[\.WebGL-0x[\da-f]+\]GL Driver Message .*GPU stall due to ReadPixels/.test(message.text())
    )
      return;
    if (['error', 'warning'].includes(message.type())) issues.push(message.text());
  });
  page.issues = issues;
});

test.afterEach(({ page }) => {
  expect.soft(page.issues).toEqual([]);
});

async function openCube(page) {
  await page.goto(path);
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(button(page, 'Mezclar')).toBeEnabled();
  await expect(page.locator('#moves')).toHaveText('0');
  await expect(page.locator('#time')).toBeVisible();
  await expect(page.locator('#best')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  return canvas;
}

async function drag(page, touch, x, y, dx, dy) {
  if (!touch) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy);
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  const send = (type, touchPoints) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    await send('touchStart', [{ x, y }]);
    await send('touchMove', [{ x: x + dx, y: y + dy }]);
    await send('touchEnd', []);
  } finally {
    await client.detach();
  }
}

test('página directa: gesto corto y rotación de vista no cuentan', async ({ page, isMobile }) => {
  const canvas = await openCube(page);
  const box = await canvas.boundingBox();
  const side = Math.min(box.width, box.height);
  const x = box.x + box.width / 2 - 0.175 * side;
  const y = box.y + box.height / 2 + 0.11 * side;
  const before = await canvas.screenshot();
  await drag(page, isMobile, x, y, 4, 2);
  await expect(page.locator('#moves')).toHaveText('0');
  await drag(page, isMobile, box.x + 10, box.y + 10, 58, 24);
  await expect.poll(() => canvas.screenshot().then((shot) => shot.equals(before))).toBe(false);
  await expect(page.locator('#moves')).toHaveText('0');
});

test('movimiento reducido: el giro R muestra una imagen intermedia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 60_000);
  const canvas = await openCube(page);
  await page.clock.runFor(100);
  const initial = await canvas.screenshot();
  await page.keyboard.press('r');
  await page.clock.runFor(120);
  const middle = await canvas.screenshot();
  await page.clock.runFor(380);
  await expect(page.locator('#moves')).toHaveText('1');
  const final = await canvas.screenshot();
  expect(middle.equals(initial)).toBe(false);
  expect(middle.equals(final)).toBe(false);
  expect(final.equals(initial)).toBe(false);
});

test('capa central: un giro y ninguna tecla extra durante la animación', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const canvas = await openCube(page);
  const box = await canvas.boundingBox();
  const side = Math.min(box.width, box.height);
  // Centro de la pegatina frontal +Z proyectada en la vista inicial, no el centro del lienzo.
  const x = box.x + box.width / 2 - 0.175 * side;
  const y = box.y + box.height / 2 + 0.11 * side;
  const initial = await canvas.screenshot();
  await canvas.evaluate((el) => {
    // Misma tarea que el primer desplazamiento: no dependemos de la latencia del emulador.
    const press = (event) => {
      if (!event.buttons) return;
      globalThis.removeEventListener('pointermove', press);
      el.dispatchEvent(
        new globalThis.KeyboardEvent('keydown', { bubbles: true, key: 'r', code: 'KeyR' }),
      );
    };
    globalThis.addEventListener('pointermove', press);
  });
  await drag(page, isMobile, x, y, 64, 0);
  await expect(button(page, 'Deshacer')).toBeEnabled();
  await expect(page.locator('#moves')).toHaveText('1');
  const middle = await canvas.screenshot();
  expect(middle.equals(initial)).toBe(false);
  await button(page, 'Deshacer').click();
  await expect(page.locator('#moves')).toHaveText('2');
  await page.keyboard.press('e');
  await expect(page.locator('#moves')).toHaveText('3');
  expect((await canvas.screenshot()).equals(middle)).toBe(true);
});

test('almacenamiento bloqueado: se puede mezclar, girar y reiniciar', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      get() {
        throw new DOMException('Bloqueado', 'SecurityError');
      },
    });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCube(page);
  await button(page, 'Mezclar').click();
  await page.keyboard.press('r');
  await expect(page.locator('#moves')).toHaveText('1');
  await page.keyboard.press('Shift+r');
  await expect(page.locator('#moves')).toHaveText('2');
  await button(page, 'Reiniciar').click();
  await expect(page.locator('#moves')).toHaveText('0');
  await expect(button(page, 'Deshacer')).toBeDisabled();
});

test('resolver respeta la mejor marca actualizada en otra pestaña', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCube(page);
  const other = await context.newPage();
  await other.goto(path);
  await page.bringToFront();
  await button(page, 'Mezclar').evaluate((shuffle) => {
    // Once pares R/R' se anulan y dejan solo R U. Cada giro consume eje, capa y sentido.
    const values = [
      ...Array(11).fill([0, 0.9, 0.2, 0, 0.9, 0.7]).flat(),
      0,
      0.9,
      0.2,
      0.4,
      0.9,
      0.2,
    ];
    const random = Math.random;
    try {
      Math.random = () => values.shift() ?? random();
      shuffle.click();
    } finally {
      Math.random = random;
    }
  });
  await page.keyboard.press('Shift+u');
  await expect(page.locator('#moves')).toHaveText('1');
  await expect(page.locator('#time')).not.toHaveText('00:00.00');
  const key = 'cubo.bestMs.v1';
  await other.evaluate((key) => localStorage.setItem(key, '0'), key);
  await page.keyboard.press('Shift+r');
  await expect(page.getByRole('status')).toContainText(/Resuelto .* con 2 movimientos/);
  await expect(page.locator('#best')).toHaveText('00:00.00');
  expect(await other.evaluate((key) => localStorage.getItem(key), key)).toBe('0');
});

test('sin WebGL se explica el problema', async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = globalThis.HTMLCanvasElement.prototype;
    const original = prototype.getContext;
    prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : original.call(this, type, ...args);
    };
  });
  await page.goto(path);
  await expect(page.getByRole('alert')).toContainText('WebGL');
});

for (const desk of [true, false]) {
  test(`salón: abrir desde ${desk ? 'entrada' : 'pasillo'} y recuperar el foco`, async ({
    page,
    isMobile,
  }) => {
    const three = [];
    page.on('request', (request) => {
      if (/\/three(?:\.module)?(?:\.min)?\.js\b/i.test(request.url())) three.push(request.url());
    });
    if (isMobile) {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.route('https://raw.githubusercontent.com/**', (route) =>
        route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
        }),
      );
    }
    if (desk) await page.goto('/');
    else await enterHall(page);
    // El cubo está en la caja de objetos perdidos, que se abre desde la barra.
    const lost = page.locator('#btn-lost');
    await expect(lost).toBeVisible();
    await expect(lost).toHaveAccessibleName('Objetos perdidos');
    await expect(lost).toHaveAttribute('data-at-desk', '');
    if (isMobile) await lost.tap();
    else await lost.click();
    const cube = page.locator('.lost-object[data-object="cubo"]');
    await expect(cube).toBeVisible();
    await expect(cube).toHaveAccessibleName('Cubo del gaspacho. Lo perdió el gaspacho');
    if (isMobile) {
      // Antes, la Pokédex abierta y cerrada: el cubo sigue saliendo de la caja.
      await page.locator('.lost-object[data-object="pokedex"]').tap();
      const dex = page.locator('#pokedex');
      await expect(dex).toBeVisible();
      await dex.getByRole('button', { name: 'Cerrar', exact: true }).tap();
      await expect(dex).toBeHidden();
      await expect(page.locator('#lost-box')).toBeVisible();
    }
    expect(three).toEqual([]);
    if (isMobile) await cube.tap();
    else await cube.click();
    const frame = page.locator('#game-container iframe');
    await expect(frame).toHaveAttribute('src', /games\/cubo\/index\.html$/);
    const game = frame.contentFrame();
    await expect(game.locator('canvas')).toBeVisible();
    await expect(button(game, 'Mezclar')).toBeEnabled();
    expect(three).toHaveLength(1);
    await game.locator('canvas').click();
    await page.keyboard.press('r');
    await expect(game.locator('#moves')).toHaveText('1');
    await page.locator('#btn-back').click();
    await expect(frame).toHaveCount(0);
    await expect(page.locator('#lost-box')).toBeHidden(); // al salón, no a la caja
    await expect(lost).toBeFocused();
    const hall = page.locator('#hallway');
    await expect(hall).toHaveJSProperty('inert', desk);
    const before = await hall.evaluate((el) => el.scrollLeft);
    await page.keyboard.press('ArrowRight');
    if (desk) {
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve)),
          ),
      );
      expect(await hall.evaluate((el) => el.scrollLeft)).toBe(before);
    } else {
      await expect.poll(() => hall.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
    }
  });
}
