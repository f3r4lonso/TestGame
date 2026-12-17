/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador */
// Sonda: solape 2D entre cabecera/controles y el tablero de Go y Damas, objetivos < 44 px y desbordes.
// Uso: servidor en AUDIT_URL (por defecto http://localhost:4300) y `node tests/mobile-audit/probe-overlap.mjs`.
import { chromium } from 'playwright';
const BASE = process.env.AUDIT_URL || 'http://localhost:4300';
const OUT = process.env.AUDIT_OUT || 'test-results/mobile-audit';
const browser = await chromium.launch();
for (const g of ['go', 'checkers']) {
  for (const [w, h] of [
    [844, 390],
    [740, 360],
    [375, 667],
    [390, 844],
    [1280, 800],
  ]) {
    const touch = w < 1000;
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      isMobile: touch,
      hasTouch: touch,
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`${BASE}/games/${g}/index.html`, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => {
      const board = document.querySelector('#board');
      const b = board.getBoundingClientRect();
      const hits = [];
      for (const el of document.querySelectorAll('header *, button, select, h1, p, .sc-fab')) {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') continue;
        if (el.contains(board) || board.contains(el) || el.closest('#overlay, .overlay')) continue;
        const e = el.getBoundingClientRect();
        if (!e.width || !e.height) continue;
        const ox = Math.min(e.right, b.right) - Math.max(e.left, b.left);
        const oy = Math.min(e.bottom, b.bottom) - Math.max(e.top, b.top);
        if (ox > 1 && oy > 1) hits.push(`${el.tagName}#${el.id}.${el.className} ${Math.round(ox)}x${Math.round(oy)}`);
      }
      const small = [...document.querySelectorAll('button, select')]
        .filter((e) => {
          const q = e.getBoundingClientRect();
          return q.width && getComputedStyle(e).display !== 'none' && !e.closest('.overlay:not(.show)') && (q.height < 44 || q.width < 44);
        })
        .map((e) => {
          const q = e.getBoundingClientRect();
          return `${e.id || e.className}:${Math.round(q.width)}x${Math.round(q.height)}`;
        });
      return {
        board: [b.left, b.top, b.right, b.bottom].map(Math.round),
        boardInView: b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1,
        overflowX: document.documentElement.scrollWidth > innerWidth,
        hits,
        small,
        newGame: [...document.querySelectorAll('button')].some((x) => /nueva partida/i.test(x.textContent)),
      };
    });
    console.log(`${g} ${w}x${h} ${JSON.stringify(r)} consola=${JSON.stringify(errs)}`);
    await page.screenshot({ path: `${OUT}/overlap-${g}-${w}x${h}.png` });
    await ctx.close();
  }
}
await browser.close();
