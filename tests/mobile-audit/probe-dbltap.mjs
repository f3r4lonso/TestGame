/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
import { chromium } from 'playwright';
const b = await chromium.launch();
const out = [];
for (const [g, sel] of [['tictactoe', '#board .cell >> nth=4'], ['minesweeper', '#controls button'], ['2048', '.arrow >> nth=0'], ['tetris', '[data-act="left"]'], ['go', '#btn-pass'], ['solitaire', '#board .card.back >> nth=0']]) {
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4310/games/${g}/index.html`, { waitUntil: 'networkidle' });
  const cdp = await ctx.newCDPSession(p);
  const box = await p.locator(sel).boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  for (let i = 0; i < 2; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await p.waitForTimeout(700);
  const ta = await p.locator(sel).evaluate((e) => getComputedStyle(e).touchAction);
  out.push(`${g}: tras doble toque visualViewport.scale=${await p.evaluate(() => visualViewport.scale)} touch-action=${ta}`);
  await ctx.close();
}
console.log(out.join('\n'));
await b.close();
