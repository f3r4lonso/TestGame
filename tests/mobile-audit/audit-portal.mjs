/* global document, getComputedStyle, innerHeight, innerWidth -- dentro de evaluate */
// Auditoría manual de la UI móvil del salón (no es un test de la suite: no termina en .spec.mjs).
// Uso: arranca el servidor (PORT=4300) y ejecuta `node tests/mobile-audit/audit-portal.mjs [salida]`.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'test-results/mobile-audit';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.AUDIT_URL || 'http://localhost:4300';
const VPS = [
  ['se', 375, 667],
  ['ip14', 390, 844],
  ['pixel7', 412, 915],
  ['land', 844, 390],
  ['tablet', 768, 1024],
];

// Métricas genéricas de lo que está a la vista
const METRICS = () => {
  const vis = (e) => {
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    if (e.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = (e) =>
    (e.getAttribute('aria-label') || e.textContent || e.id || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40);
  const sel = (e) =>
    e.tagName.toLowerCase() +
    (e.id ? '#' + e.id : '') +
    (typeof e.className === 'string' && e.className.trim()
      ? '.' + e.className.trim().split(/\s+/).join('.')
      : '');
  const W = innerWidth;
  const H = innerHeight;
  const small = [];
  const off = [];
  const clipped = [];
  const smallInputs = [];
  const smallText = [];
  const targets =
    'button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
  for (const e of document.querySelectorAll(targets)) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect();
    const id = `${sel(e)} "${name(e)}"`;
    if (r.width < 44 || r.height < 44) small.push(`${id} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (r.right > W + 1 || r.left < -1 || r.top < -1 || r.bottom > H + 1)
      off.push(`${id} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]`);
  }
  for (const e of document.querySelectorAll('input, textarea, select')) {
    if (!vis(e)) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs < 16) smallInputs.push(`${sel(e)} font ${fs}px`);
  }
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || e.children.length || !e.textContent.trim()) continue;
    const s = getComputedStyle(e);
    if (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible')
      clipped.push(`${sel(e)} "${name(e)}" sw${e.scrollWidth}>cw${e.clientWidth}`);
    const fs = parseFloat(s.fontSize);
    if (fs < 12) smallText.push(`${sel(e)} "${name(e)}" ${fs}px`);
  }
  const se = document.scrollingElement;
  return {
    W,
    H,
    scrollW: se.scrollWidth,
    scrollH: se.scrollHeight,
    scrollTop: se.scrollTop,
    small: [...new Set(small)],
    off: [...new Set(off)],
    clipped,
    smallInputs,
    smallText: [...new Set(smallText)].slice(0, 20),
    focus: document.activeElement && sel(document.activeElement),
  };
};

const inView = (locator) =>
  locator
    .evaluate((e) => {
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), H: innerHeight };
    })
    .catch((e) => e.message.split('\n')[0]);

const report = {};
const browser = await chromium.launch();
for (const [tag, w, h] of VPS) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    locale: 'es-ES',
  });
  await ctx.route(
    /^https:\/\/(?:f3r4lonso\.github\.io|element-td-production-fccbddc2\.up\.railway\.app|pokeapi\.co|raw\.githubusercontent\.com)\//,
    (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Externo</title>' }),
  );
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) logs.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => logs.push('requestfailed: ' + r.url()));
  const R = (report[tag] = { logs });
  const shot = (n) => page.screenshot({ path: `${OUT}/${tag}-${n}.png` });
  const step = async (n, fn) => {
    try {
      await fn();
      R[n] = await page.evaluate(METRICS);
      await shot(n);
    } catch (e) {
      R[n] = { error: e.message.split('\n')[0] };
      await shot(n + '-err').catch(() => {});
    }
  };

  await page.goto(BASE + '/');
  await page.evaluate(() => document.fonts.ready);
  await step('01-entrance', async () => {});
  await step('02-bell', async () => {
    const bell = page.getByRole('button', { name: 'Tocar el timbre' });
    await bell.tap();
    await bell.tap();
    await page.getByLabel('Tu nombre').waitFor();
  });
  // Teclado virtual: el alto visible baja al ~55 %
  await step('03-keyboard', async () => {
    await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    await page.getByLabel('Tu nombre').fill('Ana María Fern');
  });
  R.kbFieldInView = await inView(page.getByLabel('Tu nombre'));
  R.kbGiveInView = await inView(page.getByRole('button', { name: 'Dar nombre' }));
  await page.setViewportSize({ width: w, height: h });
  await step('04-named', async () => {
    await page.getByRole('button', { name: 'Dar nombre' }).tap();
    await page.getByRole('button', { name: 'Entrar al salón' }).waitFor();
  });
  await step('05-hall', async () => {
    await page.getByRole('button', { name: 'Entrar al salón' }).tap();
    await page.locator('#entrance').waitFor({ state: 'hidden' });
    await page.waitForTimeout(800);
  });
  // Deslizar con el dedo (eventos táctiles reales de CDP)
  const cdp = await ctx.newCDPSession(page);
  const drag = async (x0, y0, dx, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 10; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x0 + (dx * i) / 10, y: y0 + (dy * i) / 10 }],
      });
    // Dedo quieto antes de soltar: sin inercia. Con inercia, la emulación de Chromium se traga el
    // siguiente toque también en una página mínima (comprobado con debug-control.mjs).
    await page.waitForTimeout(300);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  {
    const hall = page.locator('#hallway');
    const box = await hall.boundingBox();
    const y = box.y + box.height / 2;
    const before = await hall.evaluate((e) => e.scrollLeft);
    await drag(w * 0.8, y, -250, 0);
    await page.waitForTimeout(1200);
    const after = await hall.evaluate((e) => e.scrollLeft);
    const opened = await page.locator('#game-overlay').getAttribute('class');
    await drag(w / 2, y + 40, 0, -250);
    await page.waitForTimeout(600);
    R.swipe = {
      before,
      after,
      opened,
      pageScrollTopAfterVertical: await page.evaluate(() => document.scrollingElement.scrollTop),
      hallBox: [box.x, box.y, box.width, box.height].map(Math.round),
    };
  }
  await step('06-swiped', async () => {});
  await step('07-plan', async () => {
    await page.getByRole('button', { name: 'Plano', exact: true }).tap();
    await page.locator('#floor-plan').waitFor();
    await page.waitForTimeout(400);
  });
  R.plan = await page.evaluate(() => {
    const d = document.querySelector('#floor-plan');
    const out = [];
    for (const e of [d, ...d.querySelectorAll('*')])
      if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))
        out.push(`${e.className || e.tagName} ${e.clientHeight}/${e.scrollHeight}`);
    const r = d.getBoundingClientRect();
    return { rect: [r.left, r.top, r.right, r.bottom].map(Math.round), scrollers: out };
  });
  await step('08-plan-search-kb', async () => {
    await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    await page.locator('.search-input').tap();
    await page.locator('.search-input').fill('a');
  });
  R.searchInView = await inView(page.locator('.search-input'));
  R.firstRowInView = await inView(page.locator('.plan-game').first());
  await page.setViewportSize({ width: w, height: h });
  await page.locator('.search-input').fill('');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await step('09-game', async () => {
    const cab = page.locator('.cabinet[data-game="snake"]');
    await cab.focus();
    await page.waitForTimeout(700);
    await cab.tap();
    await page.locator('#game-overlay.open').waitFor();
    await page.frameLocator('#game-container iframe').locator('body').waitFor();
    await page.waitForTimeout(1000);
  });
  R.gameFrame = await page.evaluate(() => {
    const f = document.querySelector('#game-container iframe');
    if (!f) return null;
    const r = f.getBoundingClientRect();
    const se = f.contentDocument?.scrollingElement;
    return {
      rect: [r.left, r.top, r.width, r.height].map(Math.round),
      innerScrollW: se?.scrollWidth,
      innerW: f.contentWindow.innerWidth,
      innerScrollH: se?.scrollHeight,
      innerH: f.contentWindow.innerHeight,
    };
  });
  await step('10-back', async () => {
    await page.locator('#btn-back').tap();
    await page.waitForTimeout(800);
  });
  R.afterBack = await page.evaluate(() => ({
    open: document.querySelector('#game-overlay').classList.contains('open'),
    focus: document.activeElement?.dataset?.game,
  }));
  // La Pokédex dejó el bolsillo del jefe: se mide la caja de objetos perdidos (tamaño de cada objeto).
  await step('11-lost-box', async () => {
    await page.locator('#btn-lost').tap();
    await page.locator('#lost-box .lost-object').first().waitFor({ state: 'visible' });
  });
  R.lostObjects = await page.locator('#lost-box .lost-object').evaluateAll((all) =>
    all.map((e) => {
      const r = e.getBoundingClientRect();
      return `${e.dataset.object} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.left)},${Math.round(r.top)} "${e.getAttribute('aria-label') || ''}"`;
    }),
  );
  await page.close();
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
