/* global PointerEvent -- dentro de evaluate */
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { hallGames } from '../games/portal/catalog.js';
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
    await expect(page.locator('canvas#canvas')).toBeVisible();
    await page.locator('#bw-start').click();
    await page.waitForFunction(
      () => globalThis.gGameEngine.playing && !globalThis.gGameEngine.menu.visible,
    );
  };
  const bombs = (page) => page.evaluate(() => globalThis.gGameEngine.bombs.length);
  // En móvil solo se juega en horizontal: las pruebas táctiles empiezan apaisadas.
  test.beforeEach(async ({ page }, testInfo) => {
    if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 844, height: 390 });
  });

  test('carga limpia, sin red externa ni scroll horizontal', async ({ page }) => {
    const errors = collectErrors(page);
    const external = watchExternal(page);
    await page.goto('/games/baker-woman/');
    await expect(page.locator('canvas#canvas')).toBeVisible();
    await waitMenuReady(page);
    await page.waitForLoadState('networkidle');
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('el menú es solo Nadine con su cartel START, sin título ni «1 jugador»', async ({ page }) => {
    await page.goto('/games/baker-woman/');
    await waitMenuReady(page);
    const texts = await page.evaluate(() =>
      globalThis.gGameEngine.menu.views.map((v) => v.text).filter(Boolean),
    );
    expect(texts).toEqual([]);
    const start = page.getByRole('button', { name: /START/ });
    await expect(start).toBeVisible();
    await expect(start).toContainText('START');
    await start.click();
    await page.waitForFunction(() => globalThis.gGameEngine.playing);
    await expect(start).toBeHidden();
  });

  test('la primera jugadora muestra un frame de 192×192 a 48×48 y el 16 al perder', async ({
    page,
  }) => {
    await startSingle(page);
    const sprite = await page.evaluate(() => {
      const { playerGirlImg, players } = globalThis.gGameEngine;
      const player = players[0];
      const { bmp } = player;
      const frame = bmp.spriteSheet.getFrame(bmp.currentFrame);
      const { width, height } = frame.rect;
      const displayed = [width * bmp.scaleX, height * bmp.scaleY];
      player.die();
      return {
        sheet: [playerGirlImg.naturalWidth, playerGirlImg.naturalHeight],
        usesGirl: frame.image === playerGirlImg,
        frame: [width, height],
        displayed,
        defeat: bmp.currentFrame,
      };
    });
    expect(sprite).toEqual({
      sheet: [768, 960],
      usesGirl: true,
      frame: [192, 192],
      displayed: [48, 48],
      defeat: 16,
    });
  });

  test('el arte de la panadería se carga a 4× y se dibuja al tamaño de cada casilla', async ({
    page,
  }) => {
    await startSingle(page);
    const art = await page.evaluate(() => {
      const g = globalThis.gGameEngine;
      const size = (img) => [img.naturalWidth, img.naturalHeight];
      const shown = (bmp) => {
        const rect =
          bmp.sourceRect ||
          (bmp.spriteSheet ? bmp.spriteSheet.getFrame(bmp.currentFrame).rect : bmp.image);
        return [rect.width * bmp.scaleX, rect.height * bmp.scaleY];
      };
      const tile = (material) => g.tiles.find((t) => t.material === material);
      const bomb = new globalThis.Bomb({ x: 1, y: 1 }, 1);
      const fire = new globalThis.Fire({ x: 1, y: 1 }, bomb);
      const out = {
        sheets: {
          grass: size(g.tilesImgs.grass),
          wall: size(g.tilesImgs.wall),
          wood: size(g.tilesImgs.wood),
          bomb: size(g.bombImg),
          fire: size(g.fireImg),
          bonuses: size(g.bonusesImg),
        },
        shown: {
          wall: shown(tile('wall').bmp),
          wood: shown(tile('wood').bmp),
          bonus: shown(g.bonuses[0].bmp),
          bomb: shown(bomb.bmp),
          fire: shown(fire.bmp),
        },
        // Variantes de pan distintas repartidas por la cocina.
        breads: new Set(
          g.tiles
            .filter((t) => t.material === 'wood')
            .map((t) => `${t.bmp.sourceRect?.x},${t.bmp.sourceRect?.y}`),
        ).size,
      };
      g.stage.removeChild(bomb.bmp, fire.bmp);
      return out;
    });
    expect(art.sheets).toEqual({
      grass: [512, 512],
      wall: [256, 256],
      wood: [256, 256],
      bomb: [560, 112],
      fire: [912, 152],
      bonuses: [384, 128],
    });
    expect(art.shown).toEqual({
      wall: [32, 32],
      wood: [32, 32],
      bonus: [32, 32],
      bomb: [28, 28],
      fire: [38, 38],
    });
    expect(art.breads).toBeGreaterThan(1);
  });

  test('los premios no asoman bajo el pan hasta que se rompe', async ({ page }) => {
    await startSingle(page);
    const seen = await page.evaluate(() => {
      const g = globalThis.gGameEngine;
      const bonus = g.bonuses[0];
      const before = g.bonuses.map((b) => b.bmp.visible);
      const bread = g.tiles.find(
        (t) => t.material === 'wood' && globalThis.Utils.comparePositions(t.position, bonus.position),
      );
      bread.remove();
      return { before, after: bonus.bmp.visible };
    });
    expect(seen.before.length).toBeGreaterThan(0);
    expect(seen.before.every((visible) => visible === false)).toBe(true);
    expect(seen.after).toBe(true);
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

  test('en horizontal la cocina llena la pantalla ya en el menú y el pastel rojo empieza', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'botón táctil: proyecto móvil');
    const errors = collectErrors(page);
    await page.goto('/games/baker-woman/');
    await waitMenuReady(page);
    const board = await page.locator('#canvas').boundingBox();
    expect(board.height).toBeGreaterThanOrEqual(390 * 0.94);
    await expect(page.locator('.gb-console')).toHaveCount(0);
    await expect(page.locator('.bg-toolbar')).toBeHidden();
    await expect(page.locator('#bw-pause')).toBeHidden();
    await expect(page.locator('#bw-stick')).toBeVisible();
    // El juego no trae su propio «Volver al salón»: lo da el marco del portal.
    await expect(page.getByRole('link', { name: /Volver al salón/ })).toHaveCount(0);
    const cake = page.getByRole('button', { name: 'Dejar pastelito explosivo' });
    const box = await cake.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForFunction(() => !globalThis.gGameEngine.menu.visible);
    // Jugando aparece la pausa.
    await expect(page.locator('#bw-pause')).toBeVisible();
    expect(await bombs(page)).toBe(0);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => bombs(page)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('en vertical pide girar el móvil y congela la partida', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'orientación: proyecto móvil');
    await startSingle(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('dialog', { name: 'Gira el móvil' })).toBeVisible();
    await expect(page.locator('#canvas')).toBeHidden();
    await expect(page.locator('.gb-console')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => globalThis.gGameEngine.paused)).toBe(true);
    // Al volver a horizontal sigue en pausa hasta que se pulse «Seguir».
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.getByRole('dialog', { name: 'Gira el móvil' })).toBeHidden();
    const resume = page.getByRole('button', { name: 'Seguir' });
    await expect(resume).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reiniciar' })).toBeVisible();
    await resume.tap();
    await expect.poll(() => page.evaluate(() => globalThis.gGameEngine.paused)).toBe(false);
  });

  test('en el ordenador la cocina crece con la ventana', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'ratón: proyecto de escritorio');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/games/baker-woman/');
    await waitMenuReady(page);
    const board = await page.locator('#canvas').boundingBox();
    // Sin botones debajo, el tablero usa casi todo el alto.
    expect(board.height).toBeGreaterThan(800 - 40);
    expect(board.y + board.height).toBeLessThanOrEqual(800);
    // Los botones y el ranking van en una columna a la derecha del tablero.
    for (const el of [
      page.getByRole('button', { name: 'Reiniciar' }),
      page.getByRole('button', { name: 'Menú' }),
      page.locator('.sc-fab'),
    ]) {
      await expect(el).toBeInViewport();
      const box = await el.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(board.x + board.width);
    }
    await expect(page.locator('.bw-rotate')).toBeHidden();
  });

  test('horizontal 844x390: tablero centrado, palanca y pastel simultáneos', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'multitáctil: proyecto móvil');
    const errors = collectErrors(page);
    // Como en el resto del juego, collectErrors no incluye el aviso de rendimiento
    // de Canvas2D getImageData que emite lib/easeljs.min.js al pulsar el menú.
    await startSingle(page);
    const board = await page.locator('#canvas').boundingBox();
    expect.soft(board.height).toBeGreaterThanOrEqual(390 * 0.94);
    expect.soft(Math.abs(board.x + board.width / 2 - 422)).toBeLessThanOrEqual(2);
    expect.soft(Math.abs(board.y + board.height / 2 - 195)).toBeLessThanOrEqual(2);

    const stick = page.locator('#bw-stick');
    const cake = page.locator('#bw-cake');
    const pad = page.locator('.gb-dpad');
    await expect(stick).toBeVisible();
    await expect(cake).toBeVisible();
    await expect(pad).toBeHidden();
    const center = async (control, id) => {
      await expect(control).toBeInViewport({ ratio: 0.99 });
      const box = await control.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      expect(y).toBeGreaterThan(390 * 0.66);
      expect(y).toBeLessThan(board.y + board.height);
      return { x, y, id };
    };
    const right = await center(stick, 1);
    const left = await center(cake, 2);
    expect(right.x).toBeGreaterThan(422);
    expect(left.x).toBeLessThan(422);

    // Dos dedos reales de Chromium: se mantiene el arrastre al pulsar el pastel.
    const session = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const player = () =>
      page.evaluate(() => {
        const p = globalThis.gGameEngine.players[0];
        return { x: p.bmp.x, y: p.bmp.y, cakes: p.bombs.length };
      });
    const initial = await player();
    expect(initial.cakes).toBe(0);
    await touch('touchStart', right);
    const drag = { ...right, x: right.x + 32 };
    await touch('touchMove', drag);
    await page.waitForFunction((x) => globalThis.gGameEngine.players[0].bmp.x > x, initial.x);
    await touch('touchStart', drag, left);
    await page.waitForFunction(() => globalThis.gGameEngine.players[0].bombs.length === 1);
    const afterCake = await player();
    await page.waitForFunction((x) => globalThis.gGameEngine.players[0].bmp.x > x, afterCake.x);
    await touch('touchEnd');
    const stopped = await player();
    // El motor debe seguir avanzando sin desplazar a la jugadora.
    const time = await page.evaluate(() => globalThis.gGameEngine.elapsedMs);
    await page.waitForFunction((t) => globalThis.gGameEngine.elapsedMs >= t + 150, time);
    expect(await player()).toEqual(stopped);
    expect(errors).toEqual([]);
  });

  test('sin ayuda ni pie: solo el juego y sus botones', async ({ page }) => {
    await page.goto('/games/baker-woman/');
    await expect(page.locator('.bg-help')).toHaveCount(0);
    await expect(page.locator('.bg-credits')).toHaveCount(0);
    await expect(page.locator('canvas#canvas')).toBeVisible();
  });

  // Gana al instante: los bots mueren por código (la partida real depende del azar de los bots).
  const winNow = (page) =>
    page.evaluate(() => {
      globalThis.gGameEngine.elapsedMs = 42_000;
      globalThis.gGameEngine.bots.slice().forEach((bot) => bot.die());
    });

  test('sin cabecera con el título', async ({ page }) => {
    await page.goto('/games/baker-woman/');
    await expect(page.locator('.bg-header')).toHaveCount(0);
  });

  test('al perder: «Verloren, besser kaufst du ihr Brot» con enlace a la panadería', async ({ page }) => {
    const errors = collectErrors(page);
    await startSingle(page);
    await page.evaluate(() => globalThis.gGameEngine.gameOver('lose'));
    const overlay = page.locator('#overlay');
    await expect(overlay).toHaveClass(/show/);
    await expect(overlay.locator('.bw-defeat')).toBeVisible();
    await expect(overlay.getByRole('heading', { name: 'Verloren, besser kaufst du ihr Brot' })).toBeVisible();
    const link = overlay.getByRole('link', { name: 'furter-aarau.ch', exact: true });
    await expect(link).toHaveAttribute('href', 'https://furter-aarau.ch/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(overlay.getByRole('button', { name: 'Jugar de nuevo' })).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('al ganar se enfoca «Jugar de nuevo», se guarda en baker-woman y Enter reinicia', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await startSingle(page);
    await winNow(page);
    const overlay = page.locator('#overlay');
    await expect(overlay).toHaveClass(/show/);
    await expect(overlay.locator('.bw-photo')).toBeVisible();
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

  // Regresión: InputEngine no debe capturar Espacio con el panel de resultado abierto.
  test('Espacio activa el botón enfocado «Jugar de nuevo»', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'teclado: proyecto de escritorio');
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

test.describe('Baker Woman en móvil apaisado', () => {
  test('modo inmersivo: sin barra y controles en los márgenes, fuera del tablero', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'solo táctil');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await enterHall(page);
    await page.locator('.cabinet[data-game="baker-woman"]').focus();
    await page.keyboard.press('Enter');
    const overlay = page.locator('#game-overlay');
    await expect(overlay).toHaveClass(/immersive/);
    await expect(page.locator('#overlay-title')).toBeHidden();
    await expect(page.locator('#btn-open-tab')).toBeHidden();
    await expect(page.locator('#btn-back')).toBeVisible();
    const game = page.frameLocator('#game-container iframe');
    await game.locator('#bw-start').click();
    await game.locator('#bw-cake').waitFor();
    const canvas = await game.locator('#canvas').boundingBox();
    const cake = await game.locator('#bw-cake').boundingBox();
    const stick = await game.locator('#bw-stick').boundingBox();
    expect(cake.x + cake.width).toBeLessThanOrEqual(canvas.x + 2);
    expect(stick.x).toBeGreaterThanOrEqual(canvas.x + canvas.width - 2);
    if (process.env.BW_SHOT) await page.screenshot({ path: process.env.BW_SHOT });
    // «Volver» sigue ahí para salir sin la barra.
    await page.locator('#btn-back').click();
    await expect(overlay).not.toHaveClass(/open/);
    await expect(overlay).not.toHaveClass(/immersive/);
  });
});

test.describe('el salón', () => {
  for (const [id, title] of [
    ['pacman', 'Pac-Man'],
    ['baker-woman', 'Baker Woman'],
  ]) {
    test(`la máquina de ${title} está en el pasillo y abre su juego`, async ({
      page,
    }, testInfo) => {
      const errors = collectErrors(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await enterHall(page);
      const machine = page.locator(`.cabinet[data-game="${id}"]`);
      await expect(machine).toHaveCount(1);
      await expect(page.locator('.cabinet')).toHaveCount(hallGames().length); // sin los de la caja
      await machine.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#game-overlay')).toHaveClass(/open/);
      await expect(page.locator('#overlay-title')).toHaveText(title);
      const frame = page.locator('#game-container iframe');
      await expect(frame).toHaveAttribute('src', `games/${id}/index.html`);
      await expect(page.locator('.overlay-loading')).toHaveCount(0);
      const game = page.frameLocator('#game-container iframe');
      if (id === 'baker-woman' && testInfo.project.name === 'mobile') {
        // Móvil en vertical: Baker Woman solo se juega en horizontal y pide girarlo.
        await expect(game.getByRole('dialog', { name: 'Gira el móvil' })).toBeVisible();
      } else {
        await expect(game.locator('canvas#canvas')).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
});
