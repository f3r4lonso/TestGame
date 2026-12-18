/* global PointerEvent -- dentro de evaluate */
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { games } from '../games/portal/catalog.js';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

const root = new URL('../', import.meta.url);

// Cualquier petición a un dominio distinto de localhost queda registrada.
function watchExternal(page) {
  const external = [];
  page.on('request', (request) => {
    const { protocol, hostname } = new URL(request.url());
    if (/^https?:$/.test(protocol) && !['localhost', '127.0.0.1'].includes(hostname)) {
      external.push(request.url());
    }
  });
  return external;
}

const text = (page, selector) => page.locator(selector).innerText();

test.describe('Pac-Man', () => {
  test('carga limpia, sin red externa ni scroll horizontal', async ({ page }) => {
    const errors = collectErrors(page);
    const external = watchExternal(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/pacman/');
    await expect(page.locator('canvas#canvas')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('empezar y moverse cambia el marcador', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    // En móvil el marcador HTML solo se ve en vertical estrecho: se fija ese tamaño.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/pacman/');
    await expect(page.locator('.hud')).toBeVisible();
    await expect(page.locator('#score-val')).toHaveText('0');
    const canvas = page.locator('canvas#canvas');
    await expect(canvas).toBeVisible();

    if (testInfo.project.name === 'mobile') {
      // Toque para empezar y deslizamiento para girar, como en un dedo real.
      const box = await canvas.boundingBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.touchscreen.tap(cx, cy);
    } else {
      await page.keyboard.press('Enter');
    }
    // La partida ha empezado cuando el nivel sigue en 1 y el tiempo empieza a bajar.
    await expect.poll(() => text(page, '#time-val'), { timeout: 10_000 }).not.toBe('300');

    // Pac-Man nace en un pasillo horizontal: izquierda y derecha comen puntos.
    const dirs = ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
    await expect
      .poll(
        async () => {
          await page.keyboard.press(dirs[Math.floor(Date.now() / 400) % dirs.length]);
          return Number(await text(page, '#score-val'));
        },
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('con un deslizamiento táctil el marcador sube', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'gesto táctil: solo proyecto móvil');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/pacman/');
    const canvas = page.locator('canvas#canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.touchscreen.tap(cx, cy); // empieza
    await expect.poll(() => text(page, '#time-val'), { timeout: 10_000 }).not.toBe('300');

    // Deslizar con eventos de puntero táctiles (el juego ignora los de ratón).
    const swipe = (dx, dy) =>
      canvas.evaluate(
        (el, [x, y, ddx, ddy]) => {
          const base = { pointerId: 7, pointerType: 'touch', bubbles: true, isPrimary: true };
          el.dispatchEvent(new PointerEvent('pointerdown', { ...base, clientX: x, clientY: y }));
          el.dispatchEvent(
            new PointerEvent('pointermove', { ...base, clientX: x + ddx, clientY: y + ddy }),
          );
          el.dispatchEvent(
            new PointerEvent('pointerup', { ...base, clientX: x + ddx, clientY: y + ddy }),
          );
        },
        [cx, cy, dx, dy],
      );
    await expect
      .poll(
        async () => {
          await swipe(-60, 0);
          await swipe(60, 0);
          return Number(await text(page, '#score-val'));
        },
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
  });

  test('la cruceta táctil empieza la partida y mueve', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'cruceta: solo proyecto móvil');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/pacman/');
    await expect(page.locator('.dpad')).toBeVisible();
    await page.locator('.dpad .d-left').dispatchEvent('pointerdown', { pointerType: 'touch' });
    await expect.poll(() => text(page, '#time-val'), { timeout: 10_000 }).not.toBe('300');
    await expect
      .poll(
        async () => {
          await page.locator('.dpad .d-right').dispatchEvent('pointerdown');
          await page.locator('.dpad .d-left').dispatchEvent('pointerdown');
          return Number(await text(page, '#score-val'));
        },
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
  });

  test('no redirige a passer-by.com ni sale de la página pasados 20 s', async ({ page }) => {
    const external = watchExternal(page);
    await page.clock.install();
    await page.goto('/games/pacman/');
    await page.keyboard.press('Enter');
    await page.clock.runFor(25_000);
    await page.clock.runFor(10_000);
    await expect(page).toHaveURL(/\/games\/pacman\/$/);
    expect(page.url()).not.toContain('passer-by');
    expect(external).toEqual([]);
    // Ningún enlace de la página apunta a ese dominio.
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    expect(hrefs.filter((href) => /passer-by/.test(href))).toEqual([]);
  });

  test('el pie muestra el crédito y la licencia', async ({ page }) => {
    await page.goto('/games/pacman/');
    const credit = page.locator('.credit').first();
    await expect(credit).toContainText('Haole Zheng');
    await expect(credit.getByRole('link', { name: 'MIT' })).toHaveAttribute(
      'href',
      /github\.com\/mumuy\/pacman/,
    );
    await expect(credit.getByRole('link', { name: /github\.com\/mumuy\/pacman/ })).toBeVisible();
    // La fuente lleva su propia licencia (OFL) y el enlace del pie debe resolver.
    const fontCredit = page.locator('.credit').filter({ hasText: 'Press Start 2P' });
    await expect(fontCredit.getByRole('link', { name: 'Créditos' })).toHaveAttribute(
      'href',
      'CREDITS.md',
    );
    const ofl = fontCredit.getByRole('link', { name: /OFL/ });
    const response = await page.request.get(
      new URL(await ofl.getAttribute('href'), page.url()).href,
    );
    expect(response.status(), 'el enlace a OFL.txt del pie').toBe(200);
  });
});

test.describe('Baker Woman', () => {
  // `menu.visible` ya vale true en la pantalla «Cargando...» (antes de los gráficos): el menú
  // de verdad existe cuando el motor terminó `setup()` (isSetup) y dibujó sus botones (views).
  const waitMenuReady = (page) =>
    page.waitForFunction(
      () =>
        globalThis.gInputEngine?.isSetup === true &&
        globalThis.gGameEngine?.menu?.visible === true &&
        globalThis.gGameEngine.menu.views.length > 0,
    );
  const startSingle = async (page) => {
    await page.goto('/games/baker-woman/');
    await waitMenuReady(page);
    const canvas = page.locator('canvas#canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    // Botón "1 jugador": a la izquierda del centro y a media altura del menú (canvas 545x416).
    const scale = box.width / 545;
    await page.mouse.click(box.x + (545 / 2 - 75) * scale, box.y + 245 * scale);
    await page.waitForFunction(
      () => globalThis.gGameEngine.playing && !globalThis.gGameEngine.menu.visible,
    );
  };
  const bombs = (page) => page.evaluate(() => globalThis.gGameEngine.bombs.length);

  test('carga limpia, sin red externa ni scroll horizontal', async ({ page }) => {
    const errors = collectErrors(page);
    const external = watchExternal(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/baker-woman/');
    await expect(page.locator('canvas#canvas')).toBeVisible();
    await waitMenuReady(page);
    await page.waitForLoadState('networkidle');
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('"1 jugador" arranca y Espacio deja un pastelito', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'teclado: proyecto de escritorio');
    const errors = collectErrors(page);
    await startSingle(page);
    expect(await bombs(page)).toBe(0);
    await page.keyboard.press('Space');
    await expect.poll(() => bombs(page)).toBe(1);
    // No se apila otra bomba en la misma casilla.
    await page.keyboard.press('Space');
    expect(await bombs(page)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('el botón A «PASTEL» de la consola deja un pastelito', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'botón táctil: proyecto móvil');
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await startSingle(page);
    const bomb = page.getByRole('button', { name: 'Dejar pastelito explosivo' });
    // La etiqueta visible va aparte del botón (span aria-hidden de ../gameboy.js).
    await expect(page.locator('.gb-lbl-a')).toHaveText('PASTEL');
    await expect(bomb).toBeVisible();
    const box = await bomb.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    expect(await bombs(page)).toBe(0);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => bombs(page)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('el pie muestra créditos y enlaces', async ({ page }) => {
    await page.goto('/games/baker-woman/');
    const footer = page.locator('.bg-credits');
    await expect(footer).toContainText('Matt Skala');
    await expect(footer).toContainText('licencia MIT');
    await expect(footer.getByRole('link', { name: 'HTML5 Bombergirl' })).toHaveAttribute(
      'href',
      'https://github.com/MattSkala/html5-bombergirl',
    );
    await expect(footer.getByRole('link', { name: 'CreateJS' })).toBeVisible();
    // GitHub Pages no publica los .md: el enlace va al archivo en el repositorio.
    await expect(footer.getByRole('link', { name: 'CREDITS.md' })).toHaveAttribute(
      'href',
      'https://github.com/f3r4lonso/TestGame/blob/main/games/baker-woman/CREDITS.md',
    );
  });

  // Gana al instante: los bots mueren por código (la partida real depende del azar de los bots).
  const winNow = (page) =>
    page.evaluate(() => {
      globalThis.gGameEngine.elapsedMs = 42_000;
      globalThis.gGameEngine.bots.slice().forEach((bot) => bot.die());
    });

  test('al ganar se enfoca «Jugar de nuevo», se guarda en baker-woman y Enter reinicia', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await startSingle(page);
    await winNow(page);
    const overlay = page.locator('#overlay');
    await expect(overlay).toHaveClass(/show/);
    await expect(overlay.getByRole('button', { name: 'Jugar de nuevo' })).toBeFocused();
    // 1000 - 42 s × 4 = 832
    await expect(overlay.locator('.sc-score')).toContainText('832');
    const name = overlay.getByRole('textbox', { name: 'Tu nombre' });
    await name.fill('QA');
    await name.press('Enter'); // Enter dentro del campo guarda, no reinicia
    await expect(overlay).toHaveClass(/show/);
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sma_scores_v1_baker-woman') || '[]'),
    );
    expect(saved).toEqual([expect.objectContaining({ name: 'QA', score: 832 })]);
    await overlay.getByRole('button', { name: 'Jugar de nuevo' }).focus();
    await page.keyboard.press('Enter');
    await expect(overlay).not.toHaveClass(/show/);
    await page.waitForFunction(() => !globalThis.gGameEngine.menu.visible);
    expect(errors).toEqual([]);
  });

  // BUG (gameplay-dev): InputEngine hace preventDefault del keydown de Espacio (acción «bomb»),
  // así que el botón enfocado no se activa con Espacio. Al arreglarlo, quitar `test.fail`.
  test('Espacio activa el botón enfocado «Jugar de nuevo»', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'teclado: proyecto de escritorio');
    test.fail();
    await startSingle(page);
    await winNow(page);
    const again = page.locator('#overlay').getByRole('button', { name: 'Jugar de nuevo' });
    await expect(again).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('#overlay')).not.toHaveClass(/show/, { timeout: 2000 });
  });
});

test.describe('licencias en disco y servidas', () => {
  for (const game of ['pacman', 'baker-woman']) {
    test(`${game} incluye LICENSE y CREDITS.md`, async ({ request }) => {
      for (const file of ['LICENSE', 'CREDITS.md']) {
        const path = new URL(`games/${game}/${file}`, root);
        expect(existsSync(path), `${file} falta en games/${game}`).toBe(true);
        expect(readFileSync(path, 'utf8').trim().length).toBeGreaterThan(100);
      }
      // Texto de la licencia MIT (algunos LICENSE no llevan el título "MIT License").
      expect(readFileSync(new URL(`games/${game}/LICENSE`, root), 'utf8')).toMatch(
        /Permission is hereby granted, free of charge/,
      );
      // Y el servidor las sirve junto al juego.
      for (const file of ['LICENSE', 'CREDITS.md']) {
        const response = await request.get(`/games/${game}/${file}`);
        expect(response.status(), `/games/${game}/${file}`).toBe(200);
      }
    });
  }
});

test.describe('el salón', () => {
  for (const [id, title] of [
    ['pacman', 'Pac-Man'],
    ['baker-woman', 'Baker Woman'],
  ]) {
    test(`la máquina de ${title} está en el pasillo y abre su juego`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await enterHall(page);
      const machine = page.locator(`.cabinet[data-game="${id}"]`);
      await expect(machine).toHaveCount(1);
      await expect(page.locator('.cabinet')).toHaveCount(games.length);
      await machine.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#game-overlay')).toHaveClass(/open/);
      await expect(page.locator('#overlay-title')).toHaveText(title);
      const frame = page.locator('#game-container iframe');
      await expect(frame).toHaveAttribute('src', `games/${id}/index.html`);
      await expect(page.locator('.overlay-loading')).toHaveCount(0);
      await expect(
        page.frameLocator('#game-container iframe').locator('canvas#canvas'),
      ).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});
