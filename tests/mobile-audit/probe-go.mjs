/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true })).newPage();
p.on('console', (m) => console.log('console', m.type(), m.text()));
await p.goto('http://localhost:4310/games/go/index.html', { waitUntil: 'networkidle' });
await p.selectOption('#game-mode', 'pvp');
console.log(await p.evaluate(() => ({ hist: history.length, last: JSON.stringify(history.at(-1)).slice(0, 60) })));
const r = await p.evaluate(async () => {
  const t = performance.now();
  const st = { size: SIZE, board: history[history.length - 1], toPlay: 1, sims: 50 };
  let res, err;
  try { res = GoEngine.estimateDead(st, 50); } catch (e) { err = String(e); }
  return { ms: performance.now() - t, res, err };
});
console.log('main-thread estimateDead 50 sims empty board:', JSON.stringify(r));
const r2 = await p.evaluate(async () => {
  board[4][4] = 'b'; board[2][2] = 'w';
  history.push(flatBoard());
  const t = performance.now();
  const st = { size: SIZE, board: history[history.length - 1], toPlay: 1 };
  let res, err;
  try { res = GoEngine.estimateDead(st, 50); } catch (e) { err = String(e); }
  return { ms: performance.now() - t, res, err };
});
console.log('main-thread estimateDead 50 sims 2 stones:', JSON.stringify(r2));
await b.close();
