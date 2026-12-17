/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
// Sondas puntuales (Go fin de partida, pala de Rompeladrillos, landscape). Servidor en PORT 4310.
import { chromium } from 'playwright';
const OUT =
  process.env.AUDIT_OUT ||
  'C:/Users/falon/AppData/Local/Temp/claude/a1e25719759ee85d/b7128db0-ed29-472d-b7da-2083f2f4230e/scratchpad/mobile-audit/games';
const which = process.argv[2] || 'go,arcanoel,overlap,scores';
const browser = await chromium.launch();
const mk = async (w = 375, h = 667) => {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => errs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  return { ctx, page, errs };
};
const raf = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));

if (which.includes('go')) {
  for (const m of ['pvp', 'pve']) {
    const { ctx, page, errs } = await mk();
    await page.goto('http://localhost:4310/games/go/index.html', { waitUntil: 'networkidle' });
    await page.selectOption('#game-mode', m);
    const t0 = Date.now();
    await page.locator('#btn-pass').tap();
    if (m === 'pvp') await page.locator('#btn-pass').tap();
    else await page.waitForFunction(() => passes >= 2 || gameOver || board.flat().some(Boolean), null, { timeout: 20000 }).catch(() => {});
    const ok = await page
      .waitForFunction(() => overlay.classList.contains('show'), null, { timeout: 45000 })
      .then(() => true)
      .catch(() => false);
    console.log(`[go ${m}] overlay=${ok} tras ${Date.now() - t0}ms; gameOver=${await page.evaluate(() => gameOver)} turn="${await page.locator('#turn-text').textContent()}" workerFailed=${await page.evaluate(() => workerFailed)}`);
    console.log(`[go ${m}] consola:`, JSON.stringify(errs.filter((e) => !e.startsWith('log'))));
    if (ok) {
      await page.screenshot({ path: `${OUT}/go-gameover-overlay-375x667.png` });
      const b = await page.locator('#btn-restart').boundingBox();
      console.log(`[go ${m}] botón reinicio`, JSON.stringify(b));
    }
    await ctx.close();
  }
}

if (which.includes('arcanoel')) {
  const { ctx, page } = await mk();
  await page.goto('http://localhost:4310/games/arcanoel/index.html', { waitUntil: 'networkidle' });
  const t0 = await page.evaluate(() => performance.now());
  await page.waitForFunction(() => lives < 3, null, { timeout: 15000 }).catch(() => {});
  const t1 = await page.evaluate(() => performance.now());
  console.log(`[arcanoel] sin tocar, primera vida perdida a los ${((t1 - t0) / 1000).toFixed(1)}s desde networkidle (lives=${await page.evaluate(() => lives)})`);
  const cdp = await ctx.newCDPSession(page);
  const cb = await page.locator('#game').boundingBox();
  const T = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const y = cb.y + cb.height - 10;
  await T('touchStart', cb.x + 20, y);
  await raf(page);
  await T('touchMove', cb.x + cb.width - 10, y);
  await raf(page);
  await raf(page);
  const a = await page.evaluate(() => paddle.x);
  await T('touchMove', cb.x + 40, cb.y + cb.height + 80); // fuera del canvas, por debajo
  await raf(page);
  await raf(page);
  const b = await page.evaluate(() => paddle.x);
  await T('touchEnd');
  console.log(`[arcanoel] pala tras arrastrar a la dcha: x=${a.toFixed(0)} (máx 580); tras arrastrar fuera del canvas a la izq: x=${b.toFixed(0)}`);
  await ctx.close();
}

if (which.includes('overlap')) {
  for (const [w, h] of [
    [360, 640],
    [375, 667],
    [390, 844],
    [844, 390],
    [740, 360],
  ]) {
    for (const g of ['go', 'checkers']) {
      const { ctx, page } = await mk(w, h);
      await page.goto(`http://localhost:4310/games/${g}/index.html`, { waitUntil: 'networkidle' });
      const o = await page.evaluate(() => {
        const c = document.querySelector('canvas').getBoundingClientRect();
        const hd = document.querySelector('.game-header').getBoundingClientRect();
        const p = document.querySelector('.control-panel').getBoundingClientRect();
        // el panel está encima del canvas en el centro horizontal?
        const overlapX = Math.min(c.right, p.right) - Math.max(c.left, p.left);
        return { headerBottom: hd.bottom, panelBottom: p.bottom, canvasTop: c.top, canvasH: c.height, overlapX };
      });
      const ov = o.panelBottom - o.canvasTop;
      console.log(`[overlap ${g} ${w}x${h}] panel bottom ${o.panelBottom.toFixed(0)} vs canvas top ${o.canvasTop.toFixed(0)} -> solape vertical ${ov.toFixed(0)}px (${((ov / o.canvasH) * 100).toFixed(0)}% del tablero), solape horiz ${o.overlapX.toFixed(0)}px`);
      if (w === 740 || w === 360) await page.screenshot({ path: `${OUT}/${g}-${w}x${h}.png` });
      // ¿tocar una pieza bajo el panel llega al canvas?
      if (ov > 10 && o.overlapX > 0) {
        const hit = await page.evaluate(({ y }) => {
          const c = document.querySelector('canvas').getBoundingClientRect();
          const el = document.elementFromPoint(c.left + c.width / 2, y);
          return el?.tagName + '.' + (el?.className || '');
        }, { y: o.canvasTop + 10 });
        console.log(`   elemento en la parte alta del tablero: ${hit}`);
      }
      await ctx.close();
    }
  }
}

if (which.includes('scores')) {
  const { ctx, page } = await mk();
  await page.goto('http://localhost:4310/games/tetris/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => endGame());
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => ({
    msg: document.getElementById('overlay-msg').outerHTML,
    fs: document.getElementById('final-score')?.outerHTML,
    fsDisplay: document.getElementById('final-score') && getComputedStyle(document.getElementById('final-score')).display,
  }));
  console.log('[scores tetris]', JSON.stringify(info));
  // Teclado virtual: foco en el input de nombre
  const inp = page.locator('input').first();
  const ib = await inp.boundingBox();
  console.log('[scores tetris] input nombre', JSON.stringify(ib), 'font-size', await inp.evaluate((e) => getComputedStyle(e).fontSize));
  // FAB ranking
  await page.locator('#btn-restart').tap();
  await page.locator('.sc-fab').tap();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/tetris-ranking-open-375x667.png` });
  const modal = await page.evaluate(() => {
    const els = [...document.querySelectorAll('[class^="sc-"]')].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      return `${e.className} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    });
  });
  console.log('[scores ranking abierto]', JSON.stringify(modal));
  console.log('[tetris] ¿sigue cayendo la pieza con el ranking abierto?', await page.evaluate(() => paused), 'gameOver', await page.evaluate(() => gameOver));
  const y0 = await page.evaluate(() => current.y);
  await page.waitForTimeout(1800);
  console.log('[tetris] y pieza', y0, '->', await page.evaluate(() => current.y));
  await ctx.close();
}
await browser.close();
