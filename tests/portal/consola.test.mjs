// La consola de DJ sin navegador: plato, pulso, ritmos y grabadora.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBand } from '../../games/consola/band.js';
import { createClock, foldFor, phaseError } from '../../games/consola/clock.js';
import { DeckCore } from '../../games/consola/deck-core.js';
import { chordAt, INSTRUMENTS, padNames } from '../../games/consola/instruments.js';
import { FAILED, FREE, LESSONS, NO_AUDIO } from '../../games/consola/lines.js';
import { readRhythm, RHYTHMS, STEPS } from '../../games/consola/rhythms.js';
import { tracks } from '../../games/consola/tracks.js';
import { TRACKS } from '../../games/portal/dj-music.js';

const RATE = 48000;
const near = (actual, expected, margin) =>
  assert.ok(Math.abs(actual - expected) <= margin, `${actual} no está cerca de ${expected}`);

function loaded(seconds = 4) {
  const core = new DeckCore(RATE);
  const wave = Float32Array.from({ length: RATE * seconds }, (_, i) => Math.sin(i / 40));
  core.handle({ type: 'load', data: [wave], start: 1000 });
  return core;
}
function run(core, seconds) {
  const out = [new Float32Array(Math.round(RATE * seconds))];
  core.process(out);
  return out[0];
}
const peak = (samples) => samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0);

test('plato: parado no suena; con motor va a la velocidad pedida', () => {
  const core = loaded();
  assert.equal(peak(run(core, 0.1)), 0);
  core.handle({ type: 'speed', value: 1.2 });
  core.handle({ type: 'motor', on: true });
  run(core, 0.3);
  const from = core.pos;
  assert.ok(peak(run(core, 0.5)) > 0.9);
  near((core.pos - from) / RATE, 0.6, 0.001);
});

test('plato: la mano manda, hacia atrás también, y sujeto calla', () => {
  const core = loaded();
  core.handle({ type: 'motor', on: true });
  run(core, 1);
  core.handle({ type: 'grab' });
  const from = core.pos;
  core.handle({ type: 'move', by: -9000 });
  run(core, 0.3);
  near(core.pos, from - 9000, 30);
  assert.ok(peak(run(core, 0.1)) < 0.02);
  core.handle({ type: 'drop' });
  run(core, 0.3);
  near(core.v, 1, 0.001);
});

test('plato: el loop repite y al acabar el tema vuelve al principio', () => {
  const core = loaded();
  core.handle({ type: 'motor', on: true });
  core.handle({ type: 'loop', from: 10000, length: 12000 });
  for (let i = 0; i < 40; i++) {
    run(core, 0.1);
    assert.ok(core.pos < 22001);
  }
  core.handle({ type: 'loop', length: 0 });
  core.handle({ type: 'jump', to: RATE * 4 - 500 });
  run(core, 0.1);
  assert.ok(core.pos < 7000);
});

test('plato: saltar de sitio no chasquea', () => {
  const core = loaded();
  core.handle({ type: 'motor', on: true });
  run(core, 0.5);
  core.handle({ type: 'jump', to: 90123 });
  const out = run(core, 0.05);
  let step = 0;
  for (let i = 1; i < out.length; i++) step = Math.max(step, Math.abs(out[i] - out[i - 1]));
  assert.ok(step < 0.06, `escalón de ${step}`);
});

test('pulso: cambiar el tempo no mueve el pulso en ese instante', () => {
  const clock = createClock(120);
  near(clock.beatAt(2), 4, 1e-9);
  clock.setBpm(90, 2);
  near(clock.beatAt(2), 4, 1e-9);
  near(clock.timeOf(clock.beatAt(7.3)), 7.3, 1e-9);
  near(phaseError(4.1, 7.9), 0.2, 1e-9);
});

test('pulso: ningún par de temas del salón se estira más de un 12 %', () => {
  for (const master of tracks) {
    for (const track of tracks) {
      const stretch = master.bpm / (track.bpm * foldFor(track.bpm, master.bpm));
      assert.ok(Math.abs(stretch - 1) < 0.12, `${track.id} con ${master.id}: ${stretch}`);
    }
  }
});

test('la consola conoce todos los temas del salón', () => {
  assert.deepEqual(
    tracks.map(({ id }) => id),
    TRACKS.map(({ id }) => id),
  );
});

test('ritmos: dos compases justos y solo pads que existen', () => {
  for (const rhythm of RHYTHMS) {
    for (const line of Object.values(rhythm.drums)) assert.equal(STEPS % line.length, 0, rhythm.id);
    assert.equal(rhythm.bass.length, STEPS, `bajo de ${rhythm.id}`);
    assert.equal(rhythm.keys.length, STEPS, `teclas de ${rhythm.id}`);
    for (const { step, pad, length } of Object.values(readRhythm(rhythm)).flat()) {
      assert.ok(step >= 0 && step < STEPS && pad >= 0 && pad < 8 && length >= 1);
    }
  }
});

test('instrumentos: ocho pads con nombre, y acordes de la escala', () => {
  for (const instrument of INSTRUMENTS) {
    for (let key = 0; key < 12; key++) {
      const names = padNames(instrument, key);
      assert.equal(new Set(names).size, 8, `${instrument.id} en ${key}`);
    }
  }
  assert.deepEqual(chordAt(0), [0, 3, 7]);
  assert.deepEqual(chordAt(5), [8, 12, 15]);
  assert.equal(padNames(INSTRUMENTS[2], 9)[5], 'Fa mayor');
});

function rehearsal() {
  let time = 0;
  const played = [];
  const clock = createClock(120);
  const band = createBand({
    clock,
    now: () => time,
    play(id, pad, at) {
      played.push({ id, pad, at });
      return () => {};
    },
  });
  return {
    band,
    clock,
    played,
    advance(seconds) {
      const end = time + seconds;
      while (time < end - 1e-9) {
        time = Math.min(end, time + 0.025);
        band.schedule();
      }
    },
  };
}

test('grabadora: guarda en la semicorchea más cercana y repite cada dos compases, sin doblar', () => {
  const { band, played, advance } = rehearsal();
  band.setRecording(true);
  advance(1.02); // la semicorchea 8 cae en 1,0 s
  const release = band.press('drums', 2);
  release();
  assert.equal(played.length, 1);
  advance(3.5);
  assert.equal(played.length, 1); // en esa vuelta ya sonó
  advance(1);
  assert.equal(played.length, 2);
  near(played[1].at, 5, 1e-6);
});

test('grabadora: silenciada no suena; un ritmo sin platos pone su tempo', () => {
  const { band, clock, played, advance } = rehearsal();
  band.setRhythm(RHYTHMS[0], { free: true });
  assert.equal(clock.bpm, RHYTHMS[0].bpm);
  for (const id of ['drums', 'bass', 'keys']) band.toggleMute(id);
  advance(1);
  assert.equal(played.length, 0);
  band.toggleMute('drums');
  advance(1);
  assert.ok(played.length > 0 && played.every(({ id }) => id === 'drums'));
});

test('grabadora: con un tema lento sonando, el house va al doble', () => {
  const { band, clock, played, advance } = rehearsal();
  clock.setBpm(75, 0);
  band.setRhythm(RHYTHMS[0], { free: false });
  assert.equal(clock.bpm, 75);
  advance(3.2); // cuatro pulsos del tema, ocho bombos
  near(played.filter(({ id, pad }) => id === 'drums' && pad === 0).length, 8, 1);
});

test('DJ Gengis: frases cortas y sin repetir', () => {
  const lines = [...LESSONS.map(({ line }) => line), ...FREE, FAILED, NO_AUDIO];
  assert.equal(new Set(lines).size, lines.length);
  for (const line of lines) assert.ok(line.length <= 80, line);
});
