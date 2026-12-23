import { test, expect } from '@playwright/test';
import { LESSONS } from '../games/consola/lines.js';
import { tracks } from '../games/consola/tracks.js';
import { collectErrors, enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

const deck = (page, i) => page.locator(`.deck[data-deck="${i}"]`);
const button = (page, i, name) => deck(page, i).locator(`[data-do="${name}"]`);
const bubble = (page) => page.locator('.bubble');
const row = (page, id) => page.locator(`.track-row[data-instrument="${id}"]`);

// En pantallas pequeñas se ve una parte cada vez.
async function show(page, view) {
  const tab = page.locator(`.views [data-view="${view}"]`);
  if (await tab.isVisible()) await tab.click();
}

async function powerOn(page) {
  await page.goto('/games/consola/');
  await page.getByRole('button', { name: 'Encender la consola' }).click();
  await expect(page.locator('.power')).toHaveCount(0);
  await expect(page.locator('.deck.loading')).toHaveCount(0);
}

test('se enciende, suena y DJ Gengis enseña paso a paso', async ({ page }) => {
  const errors = collectErrors(page);
  await powerOn(page);
  await expect(bubble(page)).toHaveText(LESSONS[0].line);
  await button(page, 0, 'play').click();
  await expect(button(page, 0, 'play')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#bpm')).toHaveText(String(Math.round(tracks[0].bpm)));
  await expect(bubble(page)).toHaveText(LESSONS[1].line);
  await button(page, 1, 'play').click();
  await expect(bubble(page)).toHaveText(LESSONS[2].line);
  await show(page, 'mixer');
  for (const i of [0, 1]) {
    const level = () =>
      page
        .locator('.meter')
        .nth(i)
        .evaluate((meter) => Number(meter.style.getPropertyValue('--level')));
    await expect.poll(level, { message: `canal ${i}` }).toBeGreaterThan(0.05);
  }
  expect(errors).toEqual([]);
});

test('el disco se deja arrastrar hacia atrás y vuelve a su velocidad', async ({ page }) => {
  await powerOn(page);
  await button(page, 0, 'play').click();
  const platter = deck(page, 0).locator('.platter');
  const angle = () =>
    platter
      .locator('svg')
      .evaluate((disc) => Number(/rotate\((-?[\d.]+)/.exec(disc.style.transform)[1]));
  const box = await platter.boundingBox();
  const at = (turn) =>
    page.mouse.move(
      box.x + box.width / 2 + box.width * 0.36 * Math.cos(turn),
      box.y + box.height / 2 + box.width * 0.36 * Math.sin(turn),
    );
  await page.waitForTimeout(1200);
  await at(0);
  await page.mouse.down();
  await page.waitForTimeout(150);
  const before = await angle();
  await page.waitForTimeout(200);
  expect(Math.abs((await angle()) - before)).toBeLessThan(2); // sujeto, no gira
  for (let i = 1; i <= 10; i++) await at(-i * 0.05);
  await page.waitForTimeout(150);
  const back = (((((await angle()) - before) % 360) + 540) % 360) - 180;
  expect(back).toBeGreaterThan(-40);
  expect(back).toBeLessThan(-20); // medio radián, 28,6°
  await page.mouse.up();
  const free = await angle();
  await expect.poll(async () => Math.abs((await angle()) - free)).toBeGreaterThan(20);
});

test('un ritmo llena la banda; silenciar, borrar y parar', async ({ page }) => {
  await powerOn(page);
  await show(page, 'band');
  await page.getByRole('button', { name: 'Cumbia' }).click();
  await expect(page.locator('#bpm')).toHaveText('94');
  for (const id of ['drums', 'bass', 'keys']) {
    expect(await row(page, id).locator('.cells .on').count(), id).toBeGreaterThan(8);
  }
  await expect(page.locator('.cells .now')).toHaveCount(4);
  await page.getByRole('button', { name: 'Silenciar Batería' }).click();
  await expect(row(page, 'drums')).toHaveClass(/muted/);
  await page.getByRole('button', { name: 'Borrar lo grabado en Bajo' }).click();
  await expect(row(page, 'bass').locator('.cells .on')).toHaveCount(0);
  await page.getByRole('button', { name: 'Parar', exact: true }).click();
  await expect(page.locator('.cells .now')).toHaveCount(0);
});

test('Grabar guarda lo que se toca en su instrumento', async ({ page }) => {
  await powerOn(page);
  await show(page, 'band');
  await page.getByRole('button', { name: 'Grabar' }).click();
  await page.locator('.pad').nth(0).click();
  await expect.poll(() => row(page, 'drums').locator('.cells .on').count()).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Teclas', exact: true }).click();
  await expect(page.locator('.pad-name').first()).toHaveText('La menor'); // sin música, en La menor
  await page.keyboard.press('q');
  await expect.poll(() => row(page, 'keys').locator('.cells .on').count()).toBeGreaterThan(0);
  await expect(row(page, 'bass').locator('.cells .on')).toHaveCount(0);
});

test('los pads cambian de notas con el tema que suena', async ({ page }) => {
  await powerOn(page);
  await button(page, 1, 'play').click(); // Tick-tock in the Dark, en Mi menor
  await show(page, 'band');
  await page.getByRole('button', { name: 'Bajo', exact: true }).click();
  await expect(page.locator('.pad-name').first()).toHaveText('Mi');
});

test('un tema que no carga avisa y se puede elegir otro', async ({ page }) => {
  await page.route(`**/${tracks[0].id}.mp3`, (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/games/consola/');
  await page.getByRole('button', { name: 'Encender la consola' }).click();
  await expect(deck(page, 0)).toContainText('No carga');
  await deck(page, 0).getByRole('button', { name: 'Tema siguiente' }).click();
  await expect(deck(page, 0)).toContainText('111 BPM');
  await button(page, 0, 'play').click();
  await expect(button(page, 0, 'play')).toHaveAttribute('aria-pressed', 'true');
});

test('ruedas y reguladores se manejan con el teclado', async ({ page }) => {
  await powerOn(page);
  await show(page, 'mixer');
  const knob = page.getByRole('slider', { name: 'Graves del plato rojo' });
  await knob.focus();
  await page.keyboard.press('ArrowDown');
  await expect(knob).toHaveAttribute('aria-valuenow', '-0.1');
  await page.keyboard.press('Delete');
  await expect(knob).toHaveAttribute('aria-valuenow', '0');
  const cross = page.getByRole('slider', { name: 'Crossfader' });
  await cross.focus();
  await page.keyboard.press('End');
  await expect(cross).toHaveAttribute('aria-valuetext', '0 % rojo, 100 % verde');
});

for (const size of [
  { width: 360, height: 684 },
  { width: 740, height: 304 },
  { width: 1366, height: 700 },
]) {
  test(`cabe entera en ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await powerOn(page);
    for (const view of ['decks', 'mixer', 'band']) {
      await show(page, view);
      await expectNoHorizontalOverflow(page);
      const hidden = await page.evaluate(() =>
        [...globalThis.document.querySelectorAll('main button:not(.chip), .platter, .knob, .fader')]
          .filter((element) => element.offsetWidth)
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return (
              box.left < -1 ||
              box.top < -1 ||
              box.right > globalThis.innerWidth + 1 ||
              box.bottom > globalThis.innerHeight + 1
            );
          })
          .map((element) => element.className),
      );
      expect(hidden, view).toEqual([]);
    }
  });
}

// Lo que no se ve: con los módulos de verdad, dos platos de tempos distintos acaban en el mismo pulso.
test('los platos se cuadran solos, también después de un scratch', async ({ page }) => {
  await page.goto('/games/consola/');
  const errors = await page.evaluate(async () => {
    const [{ createDeck }, { createClock, phaseError }, { tracks }] = await Promise.all(
      ['deck', 'clock', 'tracks'].map((name) => import(`/games/consola/${name}.js`)),
    );
    const ctx = new globalThis.AudioContext();
    await ctx.audioWorklet.addModule('/games/consola/deck-worklet.js');
    await ctx.resume();
    const clock = createClock();
    const decks = [0, 1].map(() => createDeck({ ctx, clock, output: ctx.destination }));
    await Promise.all(decks.map((deck, i) => deck.load(tracks[i])));
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    const timer = setInterval(() => decks.forEach((deck) => deck.tick()), 25);
    const gaps = () =>
      decks.map((deck) => Math.abs(phaseError(clock.beatAt(ctx.currentTime), deck.beat())));
    decks[0].play({ lead: true });
    await wait(400);
    decks[1].play({ lead: false });
    await wait(1500);
    const start = gaps();
    decks[1].grab();
    decks[1].move(-0.13);
    await wait(300);
    decks[1].drop();
    await wait(6000);
    const after = gaps();
    clock.setBpm(84, ctx.currentTime);
    await wait(1500);
    const faster = gaps();
    clearInterval(timer);
    await ctx.close();
    return { start, after, faster };
  });
  // En pulsos: 0,03 son unos 24 ms a 76 BPM.
  for (const [moment, gaps] of Object.entries(errors)) {
    for (const gap of gaps) expect(gap, moment).toBeLessThan(0.03);
  }
});

test('todos los pads suenan, sin saturar, y el bajo da la nota que dice', async ({ page }) => {
  await page.goto('/games/consola/');
  const { peaks, pitch } = await page.evaluate(async () => {
    const { createInstruments, INSTRUMENTS } = await import('/games/consola/instruments.js');
    const render = async (id, pad, tune = 1) => {
      const ctx = new globalThis.OfflineAudioContext(1, 48000 * 1.5, 48000);
      const play = createInstruments(ctx, ctx.destination);
      play(id, pad, 0, { key: 9, tune, beat: 0.5 })?.(1);
      return (await ctx.startRendering()).getChannelData(0);
    };
    const peaks = {};
    for (const { id } of INSTRUMENTS) {
      for (let pad = 0; pad < 8; pad++) {
        peaks[`${id} ${pad}`] = (await render(id, pad)).reduce(
          (a, x) => Math.max(a, Math.abs(x)),
          0,
        );
      }
    }
    // Autocorrelación entre 40 y 100 Hz.
    const x = await render('bass', 0);
    let best = [0, 0];
    for (let lag = 480; lag < 1200; lag++) {
      let sum = 0;
      for (let i = 12000; i < 24000; i++) sum += x[i] * x[i + lag];
      if (sum > best[0]) best = [sum, 48000 / lag];
    }
    return { peaks, pitch: best[1] };
  });
  for (const [pad, peak] of Object.entries(peaks)) {
    expect(peak, pad).toBeGreaterThan(0.04);
    expect(peak, pad).toBeLessThan(1.3); // el limitador de la mesa se ocupa del resto
  }
  expect(pitch).toBeGreaterThan(54.5); // La, 55 Hz
  expect(pitch).toBeLessThan(55.5);
});

test('en el salón: el botón de DJ Gengis la abre, para su música y se cierra', async ({ page }) => {
  const errors = collectErrors(page);
  await enterHall(page);
  await page.getByRole('button', { name: 'Música de DJ Gengis' }).click();
  await expect(page.locator('.hall-dj')).toHaveClass(/playing/);
  await expect(page.locator('.hall-dj .dj-bubble')).toHaveClass(/show/);
  await page.getByRole('button', { name: 'Tocar la consola' }).click();
  await expect(page.locator('#overlay-title')).toHaveText('La consola de DJ Gengis');
  await expect(page.locator('.hall-dj')).not.toHaveClass(/playing/);
  const game = page.frameLocator('#game-container iframe');
  await game.getByRole('button', { name: 'Encender la consola' }).click();
  await expect(game.locator('.deck.loading')).toHaveCount(0);
  await game.locator('.deck[data-deck="0"] [data-do="play"]').click();
  await expect(game.locator('.deck[data-deck="0"]')).toHaveClass(/playing/);
  await page.locator('#btn-back').click();
  await expect(page.getByRole('button', { name: 'Tocar la consola' })).toBeFocused();
  await expect(page.locator('.hall-dj')).not.toHaveClass(/playing/);
  expect(errors).toEqual([]);
});
