/* global window, document, innerWidth, HTMLCanvasElement, getComputedStyle */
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

test('Senda 3D: tocar un bloque no válido avisa y no gasta la carta', async ({ page }) => {
  const errors = await open(page);
  // La Montaña va en un bloque libre fuera del camino: el propio camino no vale
  await page.locator('.card[data-card="montana"]').click();
  const pt = await page.evaluate(() => {
    const S = window.Senda3D;
    const bar = document.getElementById('topbar').getBoundingClientRect().bottom;
    const hand = document.getElementById('handbar').getBoundingClientRect().top;
    const path = S.state.map.path;
    // Un bloque del camino lejos de la hoguera y visible
    for (const c of path.slice(5)) {
      const p = S.cellToScreen(c.x, c.y);
      if (p.y > bar + 10 && p.y < hand - 10 && p.x > 10 && p.x < innerWidth - 10) return p;
    }
    return null;
  });
  expect(pt).not.toBeNull();
  await page.mouse.click(pt.x, pt.y);
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await expect(page.locator('#toast')).toContainText('fuera del camino');
  await expect(page.locator('#hand .card')).toHaveCount(4);
  expect(errors).toEqual([]);
});

// Toca (con el ratón o el dedo) un bloque válido visible de la carta elegida en la mano
async function tapCard(page, card) {
  await page.locator(`.card[data-card="${card}"]`).first().click();
  const pt = await page.evaluate((id) => {
    const S = window.Senda3D;
    const i = S.state.hand.indexOf(id);
    const bar = document.getElementById('topbar').getBoundingClientRect().bottom;
    const hand = document.getElementById('handbar').getBoundingClientRect().top;
    const cx = innerWidth / 2;
    const cy = (bar + hand) / 2;
    let best = null;
    for (const c of S.validCells(i)) {
      const p = S.cellToScreen(c.x, c.y);
      if (p.y < bar + 12 || p.y > hand - 12 || p.x < 12 || p.x > innerWidth - 12) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (!best || d < best.d) best = { d, x: p.x, y: p.y, cell: c };
    }
    return best;
  }, card);
  expect(pt, `bloque válido visible para ${card}`).not.toBeNull();
  await page.mouse.click(pt.x, pt.y);
  return pt.cell;
}

test('Senda 3D: una carta de cada tipo (camino, junto al camino, paisaje, especial) por toque', async ({
  page,
}) => {
  const errors = await open(page);
  await page.evaluate(() =>
    window.Senda3D.setHand(['nido', 'torre', 'montana', 'hoguera2', 'tormenta']),
  );
  const placed = [];
  for (const card of ['nido', 'torre', 'montana', 'hoguera2']) {
    const cell = await tapCard(page, card);
    placed.push({ card, ...cell });
    await expect
      .poll(() => page.evaluate((c) => window.Senda3D.state.tiles.some((t) => t.card === c), card))
      .toBe(true);
  }
  const info = await page.evaluate(() => {
    const S = window.Senda3D;
    const path = S.state.map.path;
    return S.state.tiles.map((t) => ({
      card: t.card,
      x: t.x,
      y: t.y,
      onPath: path.some((c) => c.x === t.x && c.y === t.y),
    }));
  });
  expect(info).toHaveLength(4);
  // camino y especial (Hoguera del viajero) sobre el camino; junto y paisaje fuera de él
  expect(Object.fromEntries(info.map((t) => [t.card, t.onPath]))).toEqual({
    nido: true,
    torre: false,
    montana: false,
    hoguera2: true,
  });
  for (const p of placed) {
    const t = info.find((q) => q.card === p.card);
    expect({ x: t.x, y: t.y }).toEqual({ x: p.x, y: p.y });
  }
  // La Tormenta (especial) destruye una carta colocada
  await tapCard(page, 'tormenta');
  await expect
    .poll(() => page.evaluate(() => window.Senda3D.state.tiles.length), { timeout: 5000 })
    .toBe(3);
  await expect
    .poll(() => page.evaluate(() => window.Senda3D.seen.tileDestroyed || 0))
    .toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Senda 3D: combos (cordillera, vergel, bosque podrido, necrópolis) se dibujan sin errores', async ({
  page,
}) => {
  const errors = await open(page);
  await page.evaluate(() => {
    const S = window.Senda3D;
    const s = S.state;
    const put = (card, pick) => {
      S.setHand([card]);
      S.selectCard(0);
      const c = pick(S.validCells(0));
      S.placeAt(c.x, c.y);
      return c;
    };
    const adj = (a) => (list) =>
      list.find((c) => Math.abs(c.x - a.x) + Math.abs(c.y - a.y) === 1) ?? list[0];
    const m1 = put('montana', (l) => l[0]);
    const m2 = put('montana', adj(m1));
    put('montana', (l) => l.find((c) => Math.abs(c.x - m2.x) + Math.abs(c.y - m2.y) === 1) ?? l[0]);
    const p = put('pradera', (l) => l[l.length - 1]);
    put('lago', adj(p));
    put('pantano', (l) => l[2]);
    put('bosque', (l) => l[1]);
    // Cementerio y Altar en bloques de camino contiguos
    const path = s.map.path;
    const free = path.findIndex(
      (c, i) => i > 8 && !s.tiles.some((t) => t.x === c.x && t.y === c.y),
    );
    put('cementerio', (l) => l.find((c) => c.x === path[free].x && c.y === path[free].y) ?? l[0]);
    put(
      'altar',
      (l) => l.find((c) => c.x === path[free + 1].x && c.y === path[free + 1].y) ?? l[0],
    );
  });
  await page.waitForTimeout(1200);
  const n = await page.evaluate(() => window.Senda3D.state.tiles.length);
  expect(n).toBeGreaterThanOrEqual(8);
  const calls = await page.evaluate(() => window.Senda3D.info().calls);
  expect(calls).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('Senda 3D: al elegir una carta se ve su texto de efecto (las 19 cartas)', async ({ page }) => {
  const errors = await open(page);
  const cards = await page.evaluate(async () => {
    const m = await import('/games/senda3d/sim/index.js');
    return m.CARD_IDS.map((id) => ({ id, name: m.CARDS[id].name, text: m.CARDS[id].text }));
  });
  expect(cards).toHaveLength(19);
  // En pausa: la simulación recorta la mano a 8 al soltar cartas nuevas
  await page.locator('#pauseBtn').click();
  await page.evaluate(
    (ids) => window.Senda3D.setHand(ids),
    cards.map((c) => c.id),
  );
  await expect(page.locator('#hand .card')).toHaveCount(19);
  for (const c of cards) {
    await page.locator(`.card[data-card="${c.id}"]`).click();
    await expect(page.locator('#effect')).toContainText(c.name);
    await expect(page.locator('#effect')).toContainText(c.text);
  }
  expect(errors).toEqual([]);
});

test('Senda 3D: la mano de 8 cartas se desplaza en horizontal y las cartas se tocan bien', async ({
  page,
}, info) => {
  const errors = await open(page);
  const ids = ['nido', 'torre', 'montana', 'pradera', 'lago', 'faro', 'ruinas', 'hoguera2'];
  await page.locator('#pauseBtn').click();
  await page.evaluate((l) => window.Senda3D.setHand(l), ids);
  await expect(page.locator('#hand .card')).toHaveCount(8);
  const m = await page.evaluate(() => {
    const h = document.getElementById('hand');
    const cs = [...h.querySelectorAll('.card')].map((c) => c.getBoundingClientRect());
    return {
      overflow: getComputedStyle(h).overflowX,
      scrolls: h.scrollWidth > h.clientWidth + 1,
      minW: Math.min(...cs.map((r) => r.width)),
      minH: Math.min(...cs.map((r) => r.height)),
      wraps: new Set(cs.map((r) => Math.round(r.top))).size > 1,
    };
  });
  expect(m.minW).toBeGreaterThanOrEqual(44);
  expect(m.minH).toBeGreaterThanOrEqual(44);
  expect(m.wraps).toBe(false); // una sola fila
  if (info.project.name === 'mobile') {
    expect(m.overflow).toBe('auto');
    expect(m.scrolls).toBe(true);
    // la última carta se alcanza desplazando y se puede elegir
    await page.locator('.card[data-card="hoguera2"]').click();
    await expect(page.locator('.card[data-card="hoguera2"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await page.evaluate(() => document.getElementById('hand').scrollLeft)).toBeGreaterThan(
      0,
    );
  }
  expect(errors).toEqual([]);
});

test('Senda 3D: subir de nivel abre la elección de rasgo, pausa y se cierra al elegir', async ({
  page,
}) => {
  const errors = await open(page);
  const xp0 = await page.evaluate(() => window.Senda3D.state.hero.level);
  expect(xp0).toBe(1);
  await page.evaluate(() => window.Senda3D.grantXp(25));
  await expect(page.locator('#traitPanel')).toBeVisible();
  await expect(page.locator('#lvl')).toHaveText('Nv 2');
  const cards = page.locator('#traitChoices .trait-card');
  await expect(cards).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const box = await cards.nth(i).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    await expect(cards.nth(i).locator('.tn')).not.toBeEmpty();
    await expect(cards.nth(i).locator('.tt')).not.toBeEmpty();
  }
  expect(await page.evaluate(() => window.Senda3D.paused)).toBe(true);
  const offered = await page.evaluate(() => window.Senda3D.state.pendingTraits);
  expect(offered).toHaveLength(3);
  const t1 = await page.evaluate(() => window.Senda3D.state.tick);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.Senda3D.state.tick)).toBe(t1);
  const pick = await cards.first().getAttribute('data-trait');
  expect(offered).toContain(pick);
  await cards.first().click();
  await expect(page.locator('#traitPanel')).toBeHidden();
  const st = await page.evaluate(() => ({
    traits: window.Senda3D.state.hero.traits,
    pending: window.Senda3D.state.pendingTraits,
    paused: window.Senda3D.paused,
  }));
  expect(st.traits).toEqual([pick]);
  expect(st.pending).toBeNull();
  expect(st.paused).toBe(false);
  // El rasgo aparece en el panel de botín
  await page.locator('#lootBtn').click();
  await expect(page.locator('#traitList li')).toHaveCount(1);
  await page.locator('#lootClose').click();
  expect(errors).toEqual([]);
});

test('Senda 3D: una Torre dispara una flecha y la criatura pierde vida', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => {
    const S = window.Senda3D;
    const s = S.state;
    s.creatures.length = 0;
    // El héroe, lejos: la criatura queda sola frente a la torre
    s.hero.pathPos = 0;
    const idx = 14 % s.map.path.length;
    const c = S.spawn('esqueleto', idx);
    c.hp = c.maxHp = 400; // aguanta varios disparos
    S.setHand(['torre']);
    S.selectCard(0);
    const p = s.map.path[idx];
    const cells = S.validCells(0).sort(
      (a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y),
    );
    S.placeAt(cells[0].x, cells[0].y);
    window.__target = c.id;
  });
  await expect
    .poll(() => page.evaluate(() => window.Senda3D.seen.shot || 0), { timeout: 8000 })
    .toBeGreaterThan(0);
  const hp = await page.evaluate(() => {
    const c = window.Senda3D.state.creatures.find((q) => q.id === window.__target);
    return c ? { hp: c.hp, max: c.maxHp } : null;
  });
  expect(hp).not.toBeNull();
  expect(hp.hp).toBeLessThan(hp.max);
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
