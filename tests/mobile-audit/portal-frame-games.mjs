/* eslint-disable no-undef -- el código de page.evaluate corre en el navegador y usa globales del juego */
// Juegos locales dentro del portal (iframe) en móvil. Servidor en PORT 4310.
import { chromium } from 'playwright';
const OUT =
  process.env.AUDIT_OUT ||
  'C:/Users/falon/AppData/Local/Temp/claude/a1e25719759ee85d/b7128db0-ed29-472d-b7da-2083f2f4230e/scratchpad/mobile-audit/games';
const games = (
  process.argv[2] ||
  'go,battleship,2048,solitaire,arcanoel,connect4,snake,checkers,minesweeper,tetris,tictactoe'
).split(',');
const browser = await chromium.launch();
for (const [w, h] of [
  [375, 667],
  [844, 390],
]) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('sma_player_name', 'QA');
    sessionStorage.setItem('sma_portal_inside', '1');
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await page.goto('http://localhost:4310/', { waitUntil: 'networkidle' });
  for (const g of games) {
    await page.locator(`.cabinet[data-game="${g}"]`).focus();
    await page.keyboard.press('Enter');
    await page.locator('#game-overlay.open').waitFor();
    const frameEl = page.locator('#game-container iframe');
    await frameEl.waitFor();
    const fb = await frameEl.boundingBox();
    const frame = await (await frameEl.elementHandle()).contentFrame();
    await frame.waitForLoadState('load');
    await page.waitForTimeout(400);
    const m = await frame.evaluate(() => {
      const de = document.documentElement;
      const b = document.querySelector('#board, canvas#game, canvas').getBoundingClientRect();
      const tc = document.querySelector('#touch-controls')?.getBoundingClientRect();
      return {
        vw: innerWidth,
        vh: innerHeight,
        sw: de.scrollWidth,
        sh: de.scrollHeight,
        board: [Math.round(b.top), Math.round(b.bottom), Math.round(b.width)],
        touch: tc ? [Math.round(tc.top), Math.round(tc.bottom)] : null,
      };
    });
    console.log(
      `[portal ${w}x${h}] ${g}: iframe ${Math.round(fb.width)}x${Math.round(fb.height)} @y${Math.round(fb.y)}; doc ${m.sw}x${m.sh} (vp ${m.vw}x${m.vh}) ${m.sh > m.vh ? 'SCROLL V +' + (m.sh - m.vh) : ''}${m.sw > m.vw ? ' SCROLL H' : ''}; board top/bottom/width ${m.board}${m.touch ? ' touch ' + m.touch : ''}`,
    );
    await page.screenshot({ path: `${OUT}/portal-${g}-${w}x${h}.png` });
    await page.keyboard.press('Escape');
    await page.locator('#game-overlay.open').waitFor({ state: 'detached' }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector('#game-overlay.open'));
  }
  console.log(`[portal ${w}x${h}] consola:`, JSON.stringify(errs));
  await ctx.close();
}
await browser.close();
