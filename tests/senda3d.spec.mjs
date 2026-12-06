/* global window, document, innerWidth, HTMLCanvasElement */
import { test, expect } from '@playwright/test';

// Chromium sin GPU (CI, contenedores) renderiza WebGL con SwiftShader
test.use({
  launchOptions: {
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  },
});

async function open(page) {
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/games/senda3d/?seed=7');
  await page.waitForFunction(() => window.Senda3D?.state?.tick >= 0);
  return errors;
}

test('Senda 3D: carga sin errores y el canvas WebGL existe', async ({ page }) => {
  const errors = await open(page);
  const gl = await page.evaluate(() => {
    const c = document.getElementById('view');
    return { ok: c instanceof HTMLCanvasElement, w: c.width, h: c.height };
  });
  expect(gl.ok).toBe(true);
  expect(gl.w).toBeGreaterThan(100);
  await expect(page.locator('#hand .card')).toHaveCount(4);
  await expect(page.locator('#lap')).toHaveText('1');
  expect(errors).toEqual([]);
});

test('Senda 3D: el héroe avanza por el camino', async ({ page }) => {
  const errors = await open(page);
  const a = await page.evaluate(() => window.Senda3D.state.hero.pathPos);
  await expect
    .poll(() => page.evaluate(() => window.Senda3D.state.hero.pathPos), { timeout: 8000 })
    .toBeGreaterThan(a + 0.5);
  expect(errors).toEqual([]);
});

test('Senda 3D: colocar Montaña tocando una casilla resaltada', async ({ page }) => {
  const errors = await open(page);
  await page.locator('.card[data-card="montana"]').click();
  await expect(page.locator('#effect')).toContainText('+6 vida máx.');
  const pt = await page.evaluate(() => {
    const S = window.Senda3D;
    const i = S.state.hand.indexOf('montana');
    const bar = document.getElementById('topbar').getBoundingClientRect().bottom;
    const hand = document.getElementById('handbar').getBoundingClientRect().top;
    const cx = innerWidth / 2;
    const cy = (bar + hand) / 2;
    let best = null;
    for (const c of S.validCells(i)) {
      const p = S.cellToScreen(c.x, c.y);
      if (p.y < bar + 10 || p.y > hand - 10 || p.x < 10 || p.x > innerWidth - 10) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (!best || d < best.d) best = { d, x: p.x, y: p.y, cell: c };
    }
    return best;
  });
  expect(pt).not.toBeNull();
  await page.mouse.click(pt.x, pt.y);
  await expect(page.locator('#hand .card')).toHaveCount(3);
  const tiles = await page.evaluate(() => window.Senda3D.state.tiles);
  expect(tiles).toHaveLength(1);
  expect(tiles[0].card).toBe('montana');
  expect({ x: tiles[0].x, y: tiles[0].y }).toEqual(pt.cell);
  expect(errors).toEqual([]);
});

test('Senda 3D: tocar una casilla no válida avisa y no gasta la carta', async ({ page }) => {
  const errors = await open(page);
  await page.locator('.card[data-card="montana"]').click();
  const pt = await page.evaluate(() => {
    const S = window.Senda3D;
    const valid = new Set(
      S.validCells(S.state.hand.indexOf('montana')).map((c) => c.x + ',' + c.y),
    );
    const bar = document.getElementById('topbar').getBoundingClientRect().bottom;
    const hand = document.getElementById('handbar').getBoundingClientRect().top;
    // casilla lejos de cualquier válida (al menos 3 casillas)
    for (let y = 2; y < 18; y++) {
      for (let x = 2; x < 30; x++) {
        let far = true;
        for (const k of valid) {
          const [vx, vy] = k.split(',').map(Number);
          if (Math.abs(vx - x) < 3 && Math.abs(vy - y) < 3) far = false;
        }
        if (!far) continue;
        const p = S.cellToScreen(x, y);
        if (p.y > bar + 10 && p.y < hand - 10) return p;
      }
    }
    return null;
  });
  expect(pt).not.toBeNull();
  await page.mouse.click(pt.x, pt.y);
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await expect(page.locator('#hand .card')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('Senda 3D: el Botín abre un panel que pausa y al cerrar se reanuda', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#lootBtn').click();
  await expect(page.locator('#lootPanel')).toBeVisible();
  await expect(page.locator('#equipGrid .slot')).toHaveCount(8);
  await expect(page.locator('#packGrid .slot')).toHaveCount(16);
  expect(await page.evaluate(() => window.Senda3D.paused)).toBe(true);
  const p1 = await page.evaluate(() => window.Senda3D.state.hero.pathPos);
  await page.waitForTimeout(700);
  const p2 = await page.evaluate(() => window.Senda3D.state.hero.pathPos);
  expect(p2).toBe(p1);
  await page.locator('#lootClose').click();
  await expect(page.locator('#lootPanel')).toBeHidden();
  expect(await page.evaluate(() => window.Senda3D.paused)).toBe(false);
  await expect
    .poll(() => page.evaluate(() => window.Senda3D.state.hero.pathPos), { timeout: 8000 })
    .toBeGreaterThan(p2 + 0.3);
  expect(errors).toEqual([]);
});

test('Senda 3D: la barra espaciadora pausa y reanuda', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Space');
  await expect(page.locator('#pausedTag')).toBeVisible();
  expect(await page.evaluate(() => window.Senda3D.paused)).toBe(true);
  await page.keyboard.press('Space');
  await expect(page.locator('#pausedTag')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Senda 3D: Espacio con un botón enfocado lo activa y no pausa', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#lootBtn').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#lootPanel')).toBeVisible();
  await page.locator('#lootClose').click();
  await expect(page.locator('#lootPanel')).toBeHidden();
  // La pausa de usuario no se ha activado
  await expect(page.locator('#pausedTag')).toBeHidden();
  expect(await page.evaluate(() => window.Senda3D.paused)).toBe(false);
  expect(errors).toEqual([]);
});

test('Senda 3D: equipar un ítem desde la mochila cambia las estadísticas y el botón es visible', async ({
  page,
}) => {
  const errors = await open(page);
  await page.evaluate(() => {
    window.Senda3D.state.backpack.push({
      id: 9001,
      slot: 'arma',
      rarity: 'rara',
      level: 2,
      name: 'Espada de prueba',
      props: [{ stat: 'damage', value: 5 }],
    });
  });
  await page.locator('#lootBtn').click();
  await expect(page.locator('#lootPanel')).toBeVisible();
  const dmg = page.locator('#heroStats div', { hasText: 'Daño' }).locator('dd');
  await expect(dmg).toHaveText('8');
  await page.locator('#packGrid .slot[data-pack="0"]').click();
  const equip = page.locator('#detail button', { hasText: 'Equipar' });
  await expect(equip).toBeVisible();
  // El botón queda dentro de la pantalla (en móvil vertical estaba bajo el pliegue)
  const box = await equip.boundingBox();
  const vp = page.viewportSize();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  await equip.click();
  await expect(dmg).toHaveText('13');
  const eq = await page.evaluate(() => ({
    arma: window.Senda3D.state.equipment.arma?.name,
    pack: window.Senda3D.state.backpack.length,
  }));
  expect(eq).toEqual({ arma: 'Espada de prueba', pack: 0 });
  expect(errors).toEqual([]);
});

test('Senda 3D: al morir sale la pantalla final y "Otra vez" reinicia', async ({ page }) => {
  const errors = await open(page);
  // Fuerza la muerte del héroe mutando el estado de prueba: la simulación aplica sus reglas
  await page.evaluate(() => {
    const s = window.Senda3D.state;
    s.hero.hp = 0.001;
    const p = s.map.path[Math.floor(s.hero.pathPos) % s.map.path.length];
    s.creatures.push({
      id: 999,
      kind: 'esqueleto',
      pathIndex: Math.ceil(s.hero.pathPos) % s.map.path.length,
      x: p.x,
      y: p.y,
      hp: 500,
      maxHp: 500,
      damage: 50,
      aps: 5,
      armor: 0,
      cd: 0,
    });
  });
  await expect(page.locator('#endScreen')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#endKills')).toHaveText('0');
  await page.locator('#againBtn').click();
  await expect(page.locator('#endScreen')).toBeHidden();
  // La partida se ha reconstruido: estado nuevo, mano inicial y sin criaturas de la anterior
  const fresh = await page.evaluate(() => {
    const s = window.Senda3D.state;
    return {
      status: s.status,
      tick: s.tick,
      hand: s.hand,
      lap: s.lap,
      kills: s.stats.kills,
      hasOld: s.creatures.some((c) => c.id === 999),
    };
  });
  expect(fresh.status).toBe('running');
  expect(fresh.tick).toBeLessThan(40);
  expect(fresh.hand).toEqual(['nido', 'cementerio', 'montana', 'pradera']);
  expect(fresh.lap).toBe(1);
  expect(fresh.kills).toBe(0);
  expect(fresh.hasOld).toBe(false);
  await expect(page.locator('#hand .card')).toHaveCount(4);
  await expect(page.locator('#lap')).toHaveText('1');
  expect(errors).toEqual([]);
});
