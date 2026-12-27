import { expect, test } from '@playwright/test';
import { enterHall } from './helpers.mjs';

test('la máquina conserva la cuadrícula y permite jugar con las barras del móvil visibles', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 595 });
  await page.route('**/board.css*', route => route.abort());
  await enterHall(page);
  await page.locator('.cabinet[data-game="laberinto-arrakis"]').click();
  const game = page.frameLocator('#game-container iframe');
  await expect(game.locator('#setup .primary')).toBeEnabled();
  await game.locator('#setup .primary').click();
  const cells = game.locator('.board-tile');
  await expect(cells).toHaveCount(49);
  for (const [width, height] of [[980, 1610], [360, 595]]) {
    await page.setViewportSize({ width, height });
    const layout = await cells.evaluateAll(tiles => {
      const { innerWidth, innerHeight } = tiles[0].ownerDocument.defaultView;
      const rects = tiles.map(tile => tile.getBoundingClientRect());
      return {
        rows: new Set(rects.map(r => Math.round(r.top))).size,
        columns: new Set(rects.map(r => Math.round(r.left))).size,
        fits: rects.every(r => r.width >= 30 && r.left >= 0 && r.right <= innerWidth &&
          r.top >= 0 && r.bottom <= innerHeight),
      };
    });
    expect(layout).toEqual({ rows: 7, columns: 7, fits: true });
  }
  await game.getByRole('button', { name: 'Desde arriba, columna 2' }).click();
  await expect(game.locator('#confirm')).toBeInViewport({ ratio: 1 });
  await game.locator('#confirm').click();
  await expect(game.locator('#stay')).toBeVisible();
});

function seedBoard(page, seed) {
  return page.addInitScript((initial) => {
    let value = initial;
    Math.random = () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 2 ** 32;
    };
  }, seed);
}

async function openGame(page) {
  const response = await page.goto('/games/laberinto-arrakis/index.html');
  expect(response.status()).toBe(200);
  await expect(page.locator('#setup .primary')).toBeEnabled();
}

test('la ilustración de la carta coincide con el símbolo de la loseta', async ({ page }) => {
  await seedBoard(page, 1);
  const missing = [];
  page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
  await openGame(page);
  await page.getByRole('button', { name: 'Cómo jugar' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#board .tile-art')).toHaveCount(49);
  await expect(page.locator('.mission-card img.card-art')).toHaveAttribute('src', /23-trampa.webp$/);
  await expect(page.locator('.card-target img')).toHaveAttribute('src', /icon-23.png$/);
  await expect(page.locator('.active-goal img')).toHaveAttribute('src', /23-trampa\.webp$/);
  await expect(page.locator('.worm-marker')).toHaveAttribute('src', /worm-head.png$/);
  await page.locator('#game img:visible').evaluateAll(images => Promise.all(images.map(i => i.decode())));
  expect(missing).toEqual([]);
  await page.getByRole('button', { name: 'Volver al menú' }).click();
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('.active-goal, #spare-tile > *')).toHaveCount(0);
});

test('si faltan las texturas se conservan las salidas del laberinto', async ({ page }) => {
  await page.route('**/board/tiles/*.png', route => route.abort());
  await openGame(page);
  await page.click('#setup .primary');
  const corner = page.locator('.board-tile').first();
  await expect(corner.locator('.passage.right')).toBeVisible();
  await expect(corner.locator('.passage.bottom')).toBeVisible();
  await expect(corner.locator('.passage')).toHaveCount(2);
});

for (const [width, height] of [[740, 360], [568, 249]]) {
  test(`el mapa y los controles caben en móvil horizontal ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openGame(page);
    await page.selectOption('#player-count', '4');
    await page.click('#setup .primary');
    for (const selector of ['#board', '#confirm', '#objective']) {
      const box = await page.locator(selector).boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });
}

test('Mesa de Arrakis: inserción, movimiento y pase privado', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await seedBoard(page, 1);
  await openGame(page);
  await page.getByLabel('Modo de juego').selectOption('local');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#objective')).toBeHidden();
  await expect(page.locator('.mission-card, .active-goal')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver mi carta' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  const firstCard = await page.locator('#objective').textContent();
  await page.getByRole('button', { name: 'Desde arriba, columna 2' }).click();
  await expect(page.getByRole('button', { name: 'Confirmar inserción' })).toBeEnabled();
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await page.getByRole('button', { name: 'Quedarse aquí' }).click();
  await expect(page.locator('#objective')).toBeHidden();
  await expect(page.locator('#objective')).toBeEmpty();
  await expect(page.locator('.mission-card, .active-goal, #board .worm-route')).toHaveCount(0);
  await expect(page.locator('#turn')).toHaveText('Turno de Chani');
  await page.getByRole('button', { name: 'Ver mi carta' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).not.toHaveText(firstCard);
  expect(await page.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('avisa de la captura y dibuja solo el trayecto que sigue el gusano', async ({ page }) => {
  await seedBoard(page, 80);
  await openGame(page);
  await page.getByLabel('Modo de juego').selectOption('local');
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  const reveal = page.getByRole('button', { name: 'Ver mi carta' });
  const confirm = page.getByRole('button', { name: 'Confirmar inserción' });
  const rotate = page.getByRole('button', { name: 'Girar loseta' });
  await reveal.click();
  await page.getByRole('button', { name: 'Desde abajo, columna 4' }).click();
  await confirm.click();
  await page.getByRole('button', { name: /^Fila 2, columna 1\./ }).click();
  await reveal.click();
  await rotate.click();
  await rotate.click();
  await page.getByRole('button', { name: 'Desde la izquierda, fila 2' }).click();
  await expect(page.locator('#forecast')).toContainText('alcanzaría a Paul Atreides');
  await expect(page.locator('#board .worm-route:not(.route-center)')).toHaveCount(6);
  await expect(page.locator('#players')).toContainText('Paul Atreides: 3 vidas');
  await confirm.click();
  await expect(page.locator('#players')).toContainText('Paul Atreides: 2 vidas');
  await expect(page.locator('#event')).toContainText('vuelve a su base');
});

test('en solitario la carta aparece al empezar y el bot juega automáticamente', async ({ page }) => {
  await seedBoard(page, 1);
  await openGame(page);
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('Carta activa');
  await expect(page.locator('#objective')).toContainText('Trampa de viento');
  await expect(page.locator('.active-goal')).toHaveCount(1);
  await expect(page.locator('#players')).toContainText('Bot');
  await expect(page.locator('#worm-position')).toHaveText(/Gusano.*fila 4.*columna 4/i);
  await expect(page.locator('#board .worm-marker')).toBeVisible();
  await page.getByRole('button', { name: 'Desde arriba, columna 2' }).click();
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await page.getByRole('button', { name: /^Fila 2, columna 1\..*Trampa de viento/ }).click();
  await expect(page.getByRole('button', { name: 'Ver mi carta' })).toBeHidden();
  await expect(page.locator('#bot-move')).toContainText('Chani');
  await expect(page.locator('#turn')).toHaveText('Tu turno: Paul Atreides');
  await expect(page.locator('#objective')).toBeVisible();
  await expect(page.locator('#objective')).not.toContainText('Trampa de viento');
  await expect(page.locator('#players')).toContainText(/Paul Atreides.*1\/12/);
});

test('la carta indica dónde buscar el objetivo si la loseta sale del tablero', async ({ page }) => {
  await seedBoard(page, 1);
  await openGame(page);
  await page.getByRole('button', { name: 'Empezar partida' }).click();
  await expect(page.locator('#board .active-goal')).toHaveCount(1);
  await page.getByRole('button', { name: 'Desde la derecha, fila 2' }).click();
  await expect(page.locator('#board .active-goal')).toHaveCount(0);
  await expect(page.locator('#objective')).toContainText('Saldrá con esta inserción');
  await page.getByRole('button', { name: 'Confirmar inserción' }).click();
  await expect(page.locator('#objective')).toContainText('Está en la loseta sobrante');
});

test('la carta localiza la meta ampliando el tablero y zoom restaura su tamaño', async ({ page }) => {
  await seedBoard(page, 1);
  await openGame(page);
  await page.click('#setup .primary');
  const width = () => page.locator('#board').evaluate(board => board.getBoundingClientRect().width);
  const initial = await width();
  const card = page.locator('.mission-card');
  await expect(card).toHaveRole('button');
  await card.click();
  await expect.poll(width).toBeGreaterThan(initial);
  await expect(page.locator('#board .active-goal')).toBeInViewport({ ratio: 0.99 });
  await page.click('#zoom');
  await expect.poll(width).toBeCloseTo(initial, 0);
});

async function prepareWorm(page, reducedMotion) {
  await page.emulateMedia({ reducedMotion });
  await seedBoard(page, 1);
  await openGame(page);
  await page.click('#setup .primary');
  await page.getByRole('button', { name: 'Desde arriba, columna 6' }).click();
  await expect(page.locator('#confirm')).toBeEnabled();
}

test('el gusano se desplaza de forma continua y salir al menú cancela el recorrido', async ({ page }) => {
  await prepareWorm(page, 'no-preference');
  const moving = await page.locator('#board').evaluate(board => {
    board.ownerDocument.querySelector('#confirm').click();
    if (!board.ownerDocument.querySelector('#zoom').disabled) return false;
    const target = board.querySelectorAll('.board-tile')[31].getBoundingClientRect();
    const animations = board.querySelector('.worm-marker').getAnimations();
    // Avanza todos los efectos juntos: la escala del aviso afecta a la traslación.
    for (const animation of animations) {
      const marker = animation.effect.target;
      if (!marker.matches('.worm-marker') || animation.playState !== 'running') continue;
      const duration = animation.effect.getComputedTiming().activeDuration;
      if (!Number.isFinite(duration)) continue;
      const positions = new Set();
      for (let step = 1; step <= 12; step++) {
        const time = animation.effect.getTiming().delay + duration * step / 12;
        for (const effect of animations) effect.currentTime = time;
        const { x, y, width, height } = marker.getBoundingClientRect();
        positions.add(`${Math.round(x + width / 2)},${Math.round(y + height / 2)}`);
      }
      const end = marker.getBoundingClientRect();
      for (const effect of animations) effect.currentTime = 0;
      if (positions.size > 4 && Math.abs(end.y + end.height / 2 - target.y - target.height / 2) < 1 &&
        Math.abs(end.x + end.width / 2 - target.x - target.width / 2) < 1) return true;
    }
    return false;
  });
  expect.soft(moving, 'Se esperan posiciones intermedias, no saltos entre tres casillas').toBe(true);
  await page.click('#menu');
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('.worm-marker, .active-goal, .mission-card')).toHaveCount(0);
});

test('con movimiento reducido la inserción termina sin esperar al gusano', async ({ page }) => {
  await prepareWorm(page, 'reduce');
  const result = await page.locator('#confirm').evaluate(async button => {
    const document = button.ownerDocument;
    button.click();
    await Promise.resolve();
    const stay = document.querySelector('#stay');
    return {
      ready: !!stay.getClientRects().length && !stay.disabled,
      animations: document.querySelector('#board').getAnimations({ subtree: true })
        .filter(a => a.effect.target.matches('.worm-marker')).length,
    };
  });
  expect(result).toEqual({ ready: true, animations: 0 });
  await expect(page.locator('#worm-position')).toHaveText(/fila 5.*columna 4/i);
});
