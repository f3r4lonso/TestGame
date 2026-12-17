/* global document, getComputedStyle, innerWidth -- dentro de evaluate */
// Auditoría manual, segunda parte: Pokédex en móvil, entrada con teclado en Android estrecho y foco tras
// volver con el dedo. Uso: `node tests/mobile-audit/audit-extra.mjs [salida]` con el servidor en 4300.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2] || 'test-results/mobile-audit';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.AUDIT_URL || 'http://localhost:4300';
const browser = await chromium.launch();

async function context(width, height, inside = true) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    locale: 'es-ES',
  });
  // Pokédex: sin red. Imágenes y PokéAPI devuelven vacío.
  await ctx.route(/^https:\/\/(?!localhost)/, (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
  );
  if (inside)
    await ctx.addInitScript(() => {
      localStorage.setItem('sma_player_name', 'Lola');
      sessionStorage.setItem('sma_portal_inside', '1');
    });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) logs.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  return { ctx, page, logs };
}

const boxOf = (loc) =>
  loc.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return [r.left, r.top, r.width, r.height].map(Math.round);
  });

// 1) Entrada con teclado en Android de 360 px (alto visible 340 < ancho)
for (const [w, h] of [
  [360, 340],
  [375, 367],
  [390, 380],
]) {
  const { ctx, page, logs } = await context(w, h + 300, false);
  await page.goto(BASE + '/');
  const bell = page.getByRole('button', { name: 'Tocar el timbre' });
  await bell.tap();
  await bell.tap();
  await page.setViewportSize({ width: w, height: h });
  await page.getByLabel('Tu nombre').fill('Lola');
  const input = await boxOf(page.getByLabel('Tu nombre'));
  const give = await boxOf(page.getByRole('button', { name: 'Dar nombre' }));
  const label = await boxOf(page.locator('.name-form label'));
  const overlap = input[0] + input[2] - give[0];
  console.log(`entrada ${w}x${h}`, { input, give, label, overlapPx: overlap, logs });
  await page.screenshot({ path: `${OUT}/kb-entrance-${w}x${h}.png` });
  await ctx.close();
}

// 2) Pokédex: sacarla del bolsillo del jefe de la butaca
for (const [tag, w, h] of [
  ['se', 375, 667],
  ['pixel7', 412, 915],
  ['land', 844, 390],
  ['tablet', 768, 1024],
]) {
  const { ctx, page, logs } = await context(w, h);
  await page.goto(BASE + '/');
  const pocket = page.locator('.hall-boss .dex-pocket');
  await pocket.waitFor({ state: 'attached', timeout: 10000 });
  await page.locator('#hallway').evaluate((hall) => {
    const boss = hall.querySelector('.hall-boss');
    hall.scrollLeft = boss.offsetLeft - hall.clientWidth / 2 + boss.offsetWidth / 2;
  });
  await page.waitForTimeout(800);
  const pocketBox = await boxOf(pocket);
  await page.screenshot({ path: `${OUT}/${tag}-dex-0-pocket.png` });
  await pocket.tap();
  const dialog = page.locator('dialog[open]');
  await dialog.waitFor({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${tag}-dex-1-open.png` });
  const metrics = await page.evaluate(() => {
    const d = document.querySelector('dialog[open]');
    if (!d) return { open: false };
    const r = d.getBoundingClientRect();
    const small = [];
    const off = [];
    for (const e of d.querySelectorAll('button, input, a[href], [tabindex="0"]')) {
      const b = e.getBoundingClientRect();
      if (!b.width || e.closest('[hidden]')) continue;
      const name = (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30);
      if (b.width < 44 || b.height < 44) small.push(`${e.className} "${name}" ${Math.round(b.width)}x${Math.round(b.height)}`);
      if (b.right > innerWidth + 1 || b.left < -1) off.push(`${e.className} "${name}"`);
    }
    const inputs = [...d.querySelectorAll('input')].map(
      (i) => `${i.className} ${getComputedStyle(i).fontSize}`,
    );
    return {
      open: true,
      id: d.id,
      rect: [r.left, r.top, r.right, r.bottom].map(Math.round),
      overflowX: d.scrollWidth > d.clientWidth,
      small: [...new Set(small)].slice(0, 12),
      off: off.slice(0, 8),
      inputs,
      focus: document.activeElement?.className,
      pageScrollW: document.scrollingElement.scrollWidth,
    };
  });
  console.log(`pokédex ${tag}`, { pocketBox, ...metrics, logs });
  // Teclado sobre el buscador de la Pokédex
  const dexInput = page.locator('dialog[open] input').first();
  if (await dexInput.count()) {
    await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    await dexInput.tap();
    await dexInput.fill('pika');
    await page.waitForTimeout(400);
    const inp = await boxOf(dexInput);
    console.log(`pokédex ${tag} con teclado`, { input: inp, H: Math.round(h * 0.55) });
    await page.screenshot({ path: `${OUT}/${tag}-dex-2-keyboard.png` });
  }
  await ctx.close();
}

// 3) Anillo de foco al volver de un juego con el dedo
{
  const { ctx, page } = await context(375, 667);
  await page.goto(BASE + '/');
  await page.waitForTimeout(600);
  const cab = page.locator('.cabinet').first();
  await cab.tap();
  await page.locator('#game-overlay.open').waitFor();
  const backRing = await page.locator('#btn-back').evaluate((e) => e.matches(':focus-visible'));
  await page.locator('#btn-back').tap();
  await page.waitForTimeout(800);
  const ring = await page.evaluate(() => {
    const a = document.activeElement;
    return { id: a?.dataset?.game, focusVisible: a?.matches(':focus-visible'), outline: getComputedStyle(a).outlineStyle };
  });
  console.log('foco al volver con el dedo', { backFocusVisibleOnOpen: backRing, ...ring });
  await page.screenshot({ path: `${OUT}/se-focus-after-back.png` });
  // Tras entrar con el dedo desde el mostrador
  await ctx.close();
}
{
  const { ctx, page } = await context(375, 667, false);
  await ctx.addInitScript(() => localStorage.setItem('sma_player_name', 'Lola'));
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Entrar al salón' }).tap();
  await page.waitForTimeout(1200);
  const ring = await page.evaluate(() => {
    const a = document.activeElement;
    return { id: a?.dataset?.game, focusVisible: a?.matches(':focus-visible') };
  });
  console.log('foco al entrar con el dedo', ring);
  await page.screenshot({ path: `${OUT}/se-focus-after-enter.png` });
  await ctx.close();
}
await browser.close();
