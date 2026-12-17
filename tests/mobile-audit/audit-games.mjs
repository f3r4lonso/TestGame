/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
// Auditoría estática de UI móvil de los juegos locales (no es un spec de Playwright Test).
// Uso: node tests/mobile-audit/audit-games.mjs [juego1,juego2]  (servidor en PORT 4310)
import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT =
  process.env.AUDIT_OUT ||
  'C:/Users/falon/AppData/Local/Temp/claude/a1e25719759ee85d/b7128db0-ed29-472d-b7da-2083f2f4230e/scratchpad/mobile-audit/games';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:4310/games/';
const games = (
  process.argv[2] ||
  'go,battleship,2048,solitaire,arcanoel,connect4,snake,checkers,minesweeper,tetris,tictactoe'
).split(',');
const vps = [
  { name: '375x667', width: 375, height: 667, dpr: 2 },
  { name: '390x844', width: 390, height: 844, dpr: 3 },
  { name: '412x915', width: 412, height: 915, dpr: 2.625 },
  { name: '844x390', width: 844, height: 390, dpr: 3 },
];

const browser = await chromium.launch();
const results = [];
for (const g of games) {
  for (const vp of vps) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.dpr,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const logs = [];
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) logs.push(`${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => logs.push(`requestfailed: ${r.url()}`));
    page.on('response', (r) => {
      if (r.status() >= 400) logs.push(`http ${r.status()}: ${r.url()}`);
    });
    await page.goto(BASE + g + '/index.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts?.ready);
    const m = await page.evaluate(() => {
      const vw = innerWidth,
        vh = innerHeight;
      const de = document.documentElement;
      const r = (el) => {
        const b = el.getBoundingClientRect();
        return {
          x: +b.left.toFixed(1),
          y: +b.top.toFixed(1),
          w: +b.width.toFixed(1),
          h: +b.height.toFixed(1),
          right: +b.right.toFixed(1),
          bottom: +b.bottom.toFixed(1),
        };
      };
      const vis = (el) => {
        const cs = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        return (
          cs.display !== 'none' &&
          cs.visibility !== 'hidden' &&
          b.width > 0 &&
          b.height > 0 &&
          !el.closest('[hidden]')
        );
      };
      const desc = (el) =>
        `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : ''}[${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20)}]`;
      const canvases = [...document.querySelectorAll('canvas')].filter(vis).map((c) => ({
        id: c.id,
        attr: `${c.width}x${c.height}`,
        css: r(c),
        backingRatio: +(c.width / c.getBoundingClientRect().width).toFixed(2),
        dpr: devicePixelRatio,
        touchAction: getComputedStyle(c).touchAction,
      }));
      const inter = [
        ...document.querySelectorAll(
          'button, a[href], select, input, [role=button], [tabindex]:not([tabindex="-1"])',
        ),
      ].filter(vis);
      const all = inter.map((el) => ({ el: desc(el), ...r(el) }));
      const small = all.filter((o) => o.w < 44 || o.h < 44);
      const off = all.filter((o) => o.right > vw + 0.5 || o.x < -0.5);
      const below = all.filter((o) => o.y >= vh);
      const tiny = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode;
        if (!t.textContent.trim()) continue;
        const el = t.parentElement;
        if (!vis(el)) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 12) tiny.push(`${desc(el)} ${fs}px`);
      }
      const board = document.querySelector('#board, canvas#game, canvas');
      return {
        vw,
        vh,
        scrollW: de.scrollWidth,
        scrollH: de.scrollHeight,
        hOverflow: de.scrollWidth > vw,
        board: board ? { sel: desc(board), ...r(board) } : null,
        boardTouchAction: board ? getComputedStyle(board).touchAction : null,
        canvases,
        smallTargets: small.length,
        totalTargets: all.length,
        smallSample: small.slice(0, 8),
        smallMin: small.length
          ? { w: Math.min(...small.map((s) => s.w)), h: Math.min(...small.map((s) => s.h)) }
          : null,
        offscreenX: off.slice(0, 8),
        belowFold: below.slice(0, 12),
        tinyText: [...new Set(tiny)].slice(0, 10),
      };
    });
    await page.screenshot({ path: `${OUT}/${g}-${vp.name}.png` });
    await page.screenshot({ path: `${OUT}/${g}-${vp.name}-full.png`, fullPage: true });
    results.push({ game: g, vp: vp.name, logs, ...m });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(OUT + '/static-audit.json', JSON.stringify(results, null, 2));
for (const r of results) {
  console.log(
    `\n## ${r.game} ${r.vp} scroll=${r.scrollW}x${r.scrollH} (vp ${r.vw}x${r.vh}) hOverflow=${r.hOverflow}`,
  );
  if (r.logs.length) console.log('  LOGS:', r.logs);
  console.log('  board', JSON.stringify(r.board), 'touch', r.boardTouchAction);
  for (const c of r.canvases) console.log('  canvas', JSON.stringify(c));
  console.log(`  small targets: ${r.smallTargets}/${r.totalTargets} min ${JSON.stringify(r.smallMin)}`);
  r.smallSample.slice(0, 4).forEach((s) => console.log('    ', s.el, s.w + 'x' + s.h));
  if (r.offscreenX.length) console.log('  OFFSCREEN X', JSON.stringify(r.offscreenX));
  if (r.belowFold.length)
    console.log('  below fold:', r.belowFold.map((b) => `${b.el}@${b.y}`).join(' | '));
  if (r.tinyText.length) console.log('  tiny text:', r.tinyText.join(' | '));
}
