/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
// Pruebas de juego táctil en móvil (script suelto, no spec). Servidor en PORT 4310.
// Uso: node tests/mobile-audit/play-games.mjs [juego1,juego2] [ancho]x[alto]
import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT =
  process.env.AUDIT_OUT ||
  'C:/Users/falon/AppData/Local/Temp/claude/a1e25719759ee85d/b7128db0-ed29-472d-b7da-2083f2f4230e/scratchpad/mobile-audit/games';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:4310/games/';
const only = process.argv[2] ? process.argv[2].split(',') : null;
const [VW, VH] = (process.argv[3] || '375x667').split('x').map(Number);
const tag = `${VW}x${VH}`;

const browser = await chromium.launch();
const report = {};
const log = (g, ...a) => {
  (report[g] ||= []).push(a.join(' '));
  console.log(`[${g}]`, ...a);
};

async function open(g) {
  const ctx = await browser.newContext({
    viewport: { width: VW, height: VH },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await page.goto(BASE + g + '/index.html', { waitUntil: 'networkidle' });
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
    });
  const swipe = async (x1, y1, x2, y2, steps = 8) => {
    await touch('touchStart', x1, y1);
    for (let i = 1; i <= steps; i++)
      await touch('touchMove', x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    await touch('touchEnd');
  };
  const tap = async (x, y) => {
    await touch('touchStart', x, y);
    await touch('touchEnd');
  };
  const center = async (sel) => {
    const b = await page.locator(sel).first().boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2, b];
  };
  return { ctx, page, errs, swipe, tap, center, touch };
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}-${tag}.png` });
const run = (g) => !only || only.includes(g);

// ---------- 2048 ----------
if (run('2048')) {
  const { ctx, page, errs, swipe, center } = await open('2048');
  const tiles = () => page.$$eval('#board .cell', (c) => c.map((e) => e.textContent).join(','));
  const [cx, cy] = await center('#board');
  let changed = 0;
  const dirs = [
    [0, -110],
    [110, 0],
    [0, 110],
    [-110, 0],
  ];
  for (let i = 0; i < 8; i++) {
    const before = await tiles();
    const sy = await page.evaluate(() => scrollY);
    const [dx, dy] = dirs[i % 4];
    await swipe(cx - dx / 2, cy - dy / 2, cx + dx / 2, cy + dy / 2);
    const after = await tiles();
    const sy2 = await page.evaluate(() => scrollY);
    if (before !== after) changed++;
    if (sy2 !== sy) log('2048', `swipe ${i} desplazó la página: scrollY ${sy} -> ${sy2}`);
  }
  log('2048', `swipes que cambiaron el tablero: ${changed}/8`);
  // swipe que empieza fuera del tablero (en el HUD) no debe mover
  const hud = await center('.game-hud');
  const b0 = await tiles();
  const sy0 = await page.evaluate(() => scrollY);
  await swipe(hud[0], hud[1], hud[0], hud[1] + 120);
  log('2048', `swipe abajo sobre HUD: tablero cambió=${b0 !== (await tiles())}, scrollY ${sy0}->${await page.evaluate(() => scrollY)}`);
  // Jugar hasta el final con teclado y comprobar fin y reinicio
  let n = 0;
  while (n < 3000) {
    const st = await page.locator('#status').textContent();
    if (/No quedan/.test(st)) break;
    await page.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][n % 4]);
    n++;
  }
  const st = await page.locator('#status').textContent();
  log('2048', `tras ${n} movimientos: status="${st}"`);
  const rb = await page.locator('#restart').boundingBox();
  const vis = await page.evaluate(() => {
    const s = document.querySelector('#status').getBoundingClientRect();
    return { statusTop: s.top, statusBottom: s.bottom, scrollY, vh: innerHeight };
  });
  log('2048', `fin: restart box ${JSON.stringify(rb)}; status ${JSON.stringify(vis)}`);
  await shot(page, '2048-gameover');
  await page.locator('#restart').tap();
  log('2048', `tras reiniciar: status="${await page.locator('#status').textContent()}" fichas="${await tiles()}"`);
  log('2048', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- SNAKE ----------
if (run('snake')) {
  const { ctx, page, errs, swipe, center } = await open('snake');
  const [cx, cy, cb] = await center('#board canvas');
  const sy = await page.evaluate(() => scrollY);
  await swipe(cx, cy, cx, cy - 100); // arriba: debería empezar y girar
  const status = await page.locator('#status').textContent();
  const play = await page.locator('#controls button').first().textContent();
  log('snake', `tras swipe arriba en canvas: status="${status}", botón="${play}", scrollY ${sy}->${await page.evaluate(() => scrollY)}`);
  // swipe en el borde (padding del board, fuera del canvas)
  const bb = await page.locator('#board').boundingBox();
  const sy1 = await page.evaluate(() => scrollY);
  await swipe(bb.x + bb.width / 2, bb.y + bb.height - 4, bb.x + bb.width / 2, bb.y + bb.height - 104);
  log('snake', `swipe arriba en el marco del tablero (fuera del canvas): scrollY ${sy1}->${await page.evaluate(() => scrollY)}`);
  // swipe empezando por debajo del canvas, sobre la fila de flechas
  // posición de controles respecto del viewport
  // #controls usa display:contents (sin caja propia): se mide el contenedor .dock
  const ctrl = await page.locator('.dock').first().boundingBox();
  const rs = await page.locator('#restart').boundingBox();
  log('snake', `controles y=${ctrl.y.toFixed(0)}..${(ctrl.y + ctrl.height).toFixed(0)}, restart y=${rs.y.toFixed(0)}..${(rs.y + rs.height).toFixed(0)} (vh ${VH})`);
  log('snake', `canvas ${cb.width.toFixed(0)}px css, backing 400px, dpr 2 -> ratio ${(400 / cb.width).toFixed(2)}`);
  // pausa al ocultar pestaña: simular visibilitychange sin blur
  await page.locator('#controls button').first().tap(); // pausa
  await page.locator('#controls button').first().tap(); // continuar
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  log('snake', `tras visibilitychange(hidden) sin blur: botón="${await page.locator('#controls button').first().textContent()}" status="${await page.locator('#status').textContent()}"`);
  await shot(page, 'snake-playing');
  log('snake', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- TETRIS ----------
if (run('tetris')) {
  const { ctx, page, errs, tap, swipe, center } = await open('tetris');
  const px = () => page.evaluate(() => current && { x: current.x, y: current.y, m: JSON.stringify(current.matrix || current.shape) });
  const keys = await page.evaluate(() => Object.keys(current || {}));
  log('tetris', 'campos de current:', keys.join(','));
  const p0 = await px();
  const [lx, ly] = await center('[data-act="left"]');
  await tap(lx, ly);
  const p1 = await px();
  const [ax, ay] = await center('[data-act="rotate"]');
  await tap(ax, ay);
  const p2 = await px();
  log('tetris', `izquierda: x ${p0?.x}->${p1?.x}; rotar cambió matriz=${p1?.m !== p2?.m}`);
  // gestos sobre el canvas
  const [cx, cy] = await center('#board');
  const a = await px();
  await swipe(cx, cy, cx - 80, cy);
  await swipe(cx, cy, cx, cy + 150);
  const b = await px();
  const tapA = await px();
  await tap(cx, cy);
  const tapB = await px();
  log('tetris', `swipe izq+abajo en canvas: ${JSON.stringify(a)} -> ${JSON.stringify(b)}; tap en canvas rota=${tapA?.m !== tapB?.m}`);
  // pausa
  const [pxp, pyp] = await center('[data-act="pause"]');
  await tap(pxp, pyp);
  const paused = await page.evaluate(() => paused);
  const vis = await page.evaluate(() => {
    const t = [...document.querySelectorAll('*')].filter((e) => /pausa/i.test(e.textContent) && e.children.length === 0 && e.offsetParent);
    return t.map((e) => e.tagName + ':' + e.textContent.trim()).slice(0, 5);
  });
  log('tetris', `tras tocar PAUSA: paused=${paused}; textos visibles con "pausa": ${JSON.stringify(vis)}`);
  await shot(page, 'tetris-paused');
  await tap(pxp, pyp);
  // forzar fin: caída rápida repetida
  const [dx, dy] = await center('[data-act="drop"]');
  let i = 0;
  while (!(await page.evaluate(() => gameOver)) && i < 80) {
    await tap(dx, dy);
    i++;
  }
  log('tetris', `gameOver tras ${i} caídas rápidas: ${await page.evaluate(() => gameOver)}`);
  await page.waitForTimeout(600);
  await shot(page, 'tetris-gameover');
  const ov = await page.evaluate(() => {
    const o = document.getElementById('overlay');
    const btn = document.getElementById('btn-restart').getBoundingClientRect();
    const modal = document.querySelector('.sc-modal, .sc-result, [class*="sc-"]:not(.sc-fab)');
    return {
      overlayShown: getComputedStyle(o).display,
      btn: { y: btn.top, h: btn.height, w: btn.width },
      scoresUI: modal ? modal.className + ' ' + getComputedStyle(modal).display : null,
    };
  });
  log('tetris', 'overlay fin:', JSON.stringify(ov));
  log('tetris', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- ARCANOEL ----------
if (run('arcanoel')) {
  const { ctx, page, errs, touch, center } = await open('arcanoel');
  const s0 = await page.evaluate(() => ({ score, ballY: balls[0]?.y, lives }));
  await page.waitForTimeout(1500);
  const s1 = await page.evaluate(() => ({ score, ballY: balls[0]?.y, lives }));
  log('arcanoel', `sin tocar nada: ${JSON.stringify(s0)} -> 1.5s después ${JSON.stringify(s1)} (la bola se mueve sin saque)`);
  const [, , cb] = await center('#game');
  const y = cb.y + cb.height - 10;
  const sy = await page.evaluate(() => scrollY);
  await touch('touchStart', cb.x + 20, y);
  await touch('touchMove', cb.x + cb.width / 2, y);
  await touch('touchMove', cb.x + cb.width - 20, y);
  const px1 = await page.evaluate(() => paddle.x);
  // arrastre que sale del canvas por debajo
  await touch('touchMove', cb.x + 30, cb.y + cb.height + 60);
  const px2 = await page.evaluate(() => paddle.x);
  await touch('touchEnd');
  log('arcanoel', `arrastre: pala x=${px1.toFixed(0)} (dcha), tras salir del canvas hacia la izq x=${px2.toFixed(0)}; scrollY ${sy}->${await page.evaluate(() => scrollY)}`);
  log('arcanoel', `pala en css: ${(120 * cb.width / 700).toFixed(0)}px ancho, ${(14 * cb.height / 600).toFixed(1)}px alto`);
  // visibilidad: ¿pausa?
  const hasPause = await page.evaluate(() => typeof paused !== 'undefined');
  log('arcanoel', `existe variable de pausa: ${hasPause}`);
  // forzar fin
  await page.evaluate(() => {
    lives = 1;
    paddle.x = 0;
    balls = [{ x: 650, y: 560, vx: 0, vy: 8, r: 7 }];
  });
  await page.waitForFunction(() => gameOver, null, { timeout: 5000 });
  await page.waitForTimeout(500);
  await shot(page, 'arcanoel-gameover');
  const ov = await page.evaluate(() => {
    const btn = document.getElementById('btn-restart').getBoundingClientRect();
    const tops = [...document.body.querySelectorAll('body > *')]
      .filter((e) => getComputedStyle(e).position === 'fixed' && e.offsetParent !== null)
      .map((e) => e.className || e.id);
    return { btn: { y: btn.top, h: btn.height, w: btn.width }, fixed: tops };
  });
  log('arcanoel', 'fin:', JSON.stringify(ov));
  log('arcanoel', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- GO ----------
if (run('go')) {
  const { ctx, page, errs, tap } = await open('go');
  await page.selectOption('#game-mode', 'pvp');
  const geo = await page.evaluate(() => {
    const r = canvas.getBoundingClientRect();
    const h = document.querySelector('.game-header').getBoundingClientRect();
    return { r: { x: r.x, y: r.y, w: r.width }, headerBottom: h.bottom, scale: r.width / canvas.width, tile: TILE, margin: MARGIN };
  });
  log('go', `geometría: ${JSON.stringify(geo)}; separación entre intersecciones ${(geo.tile * geo.scale).toFixed(1)}px; solape cabecera/tablero ${(geo.headerBottom - geo.r.y).toFixed(1)}px`);
  // tocar intersección (4,4) con 4px de error
  const ix = (c) => geo.r.x + (4 + (geo.margin + c * geo.tile)) * geo.scale; // borde 4px aprox.
  await tap(ix(4) + 4, ix(4) - geo.r.x + geo.r.y + 4);
  const placed = await page.evaluate(() => board[4][4]);
  log('go', `tap en (4,4): valor=${JSON.stringify(placed)}`);
  // dos pases -> fin
  await page.locator('#btn-pass').tap();
  await page.locator('#btn-pass').tap();
  await page.waitForFunction(() => gameOver, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
  await shot(page, 'go-gameover');
  const ov = await page.evaluate(() => {
    const b = document.getElementById('btn-restart').getBoundingClientRect();
    return { shown: overlay.classList.contains('show'), btn: { y: b.top, h: b.height } };
  });
  log('go', 'fin:', JSON.stringify(ov));
  log('go', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- CHECKERS ----------
if (run('checkers')) {
  const { ctx, page, errs, tap } = await open('checkers');
  await page.selectOption('#game-mode', 'pvp');
  const geo = await page.evaluate(() => {
    const r = canvas.getBoundingClientRect();
    const h = document.querySelector('.game-header').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, headerBottom: h.bottom };
  });
  const cell = (geo.w - 8) / 8;
  log('checkers', `casilla ${cell.toFixed(1)}px; solape cabecera/tablero ${(geo.headerBottom - geo.y).toFixed(1)}px`);
  // pieza oscura abajo: fila 5, col 0 -> mover a fila 4, col 1 (según orientación)
  const at = (r, c) => [geo.x + 4 + (c + 0.5) * cell, geo.y + 4 + (r + 0.5) * cell];
  const moves0 = await page.evaluate(() => curMoves.length);
  await tap(...at(5, 0));
  const sel = await page.evaluate(() => selected);
  await tap(...at(4, 1));
  const moved = await page.evaluate(() => lastMove);
  log('checkers', `tap pieza (5,0): selected=${JSON.stringify(sel)}; tras tap destino lastMove=${JSON.stringify(moved)} (jugadas posibles ${moves0})`);
  const hint = await page.evaluate(() => getComputedStyle(document.querySelector('.controls-hint')).display);
  log('checkers', `.controls-hint display=${hint}`);
  log('checkers', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- MINESWEEPER ----------
if (run('minesweeper')) {
  const { ctx, page, errs } = await open('minesweeper');
  const cells = page.locator('#board .cell');
  await cells.nth(44).tap();
  const opened = await page.locator('#board .cell.open').count();
  log('minesweeper', `primer toque abre ${opened} casillas`);
  // long-press -> contextmenu? (no se puede emular con fidelidad: registrar si hay handler alternativo)
  const markBtn = page.getByRole('button', { name: 'Marcar' });
  await markBtn.tap();
  const firstClosed = await page.locator('#board .cell:not(.open)').first();
  await firstClosed.tap();
  const flagged = await page.locator('#board .cell', { hasText: '⚑' }).count();
  log('minesweeper', `modo Marcar + toque -> banderas: ${flagged}`);
  await markBtn.tap();
  // perder: abrir casillas cerradas hasta mina
  for (let i = 0; i < 100; i++) {
    const st = await page.locator('#status').textContent();
    if (/mina|despejado/i.test(st)) break;
    const c = page.locator('#board .cell:not(.open)').filter({ hasNotText: '⚑' }).first();
    if (!(await c.count())) break;
    await c.tap();
  }
  log('minesweeper', `estado final: "${await page.locator('#status').textContent()}"`);
  const g = await page.evaluate(() => {
    const st = document.querySelector('#status').getBoundingClientRect();
    const rs = document.querySelector('#restart').getBoundingClientRect();
    return { scrollY, statusTop: st.top, restartTop: rs.top, vh: innerHeight };
  });
  log('minesweeper', 'posiciones al acabar:', JSON.stringify(g));
  await shot(page, 'minesweeper-lost');
  log('minesweeper', 'consola:', JSON.stringify(errs));
  await ctx.close();
}

// ---------- TICTACTOE / CONNECT4 / BATTLESHIP / SOLITAIRE ----------
if (run('tictactoe')) {
  const { ctx, page, errs } = await open('tictactoe');
  const c = page.locator('#board .cell');
  for (const i of [0, 3, 1, 4, 2]) await c.nth(i).tap();
  log('tictactoe', `status="${await page.locator('#status').textContent()}"`);
  await shot(page, 'tictactoe-won');
  await page.locator('#restart').tap();
  log('tictactoe', `tras reiniciar: "${await page.locator('#status').textContent()}"`);
  const ta = await page.evaluate(() => getComputedStyle(document.querySelector('#board .cell')).touchAction);
  log('tictactoe', `touch-action de las casillas: ${ta}`);
  log('tictactoe', 'consola:', JSON.stringify(errs));
  await ctx.close();
}
if (run('connect4')) {
  const { ctx, page, errs } = await open('connect4');
  const col = page.locator('#board .column');
  for (const i of [0, 1, 0, 1, 0, 1, 0]) await col.nth(i).tap();
  log('connect4', `status="${await page.locator('#status').textContent()}"`);
  await shot(page, 'connect4-won');
  log('connect4', 'consola:', JSON.stringify(errs));
  await ctx.close();
}
if (run('battleship')) {
  const { ctx, page, errs } = await open('battleship');
  await page.locator('#controls button').tap();
  const enabled = page.locator('#board .cell:not([disabled])');
  await enabled.nth(10).tap();
  const st = await page.locator('#status').textContent();
  const next = await page.locator('#controls button').boundingBox();
  const sy = await page.evaluate(() => scrollY);
  log('battleship', `tras disparar: "${st}"; botón siguiente y=${next?.y.toFixed(0)} h=${next?.height} (vh ${VH}), scrollY=${sy}`);
  await shot(page, 'battleship-after-shot');
  log('battleship', 'consola:', JSON.stringify(errs));
  await ctx.close();
}
if (run('solitaire')) {
  const { ctx, page, errs } = await open('solitaire');
  // robar 10 veces y medir
  for (let i = 0; i < 3; i++) await page.locator('.card.back').first().tap();
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll('.pile')].map((p) => {
      const cards = [...p.children];
      return cards.map((c) => {
        const r = c.getBoundingClientRect();
        const next = c.nextElementSibling?.getBoundingClientRect();
        return Math.round(next ? next.top - r.top : r.height);
      });
    }),
  );
  log('solitaire', `altura visible (tocable) por carta en cada columna: ${JSON.stringify(sizes)}`);
  log('solitaire', 'consola:', JSON.stringify(errs));
  await shot(page, 'solitaire-drawn');
  await ctx.close();
}

await browser.close();
fs.writeFileSync(`${OUT}/play-${tag}.json`, JSON.stringify(report, null, 2));
