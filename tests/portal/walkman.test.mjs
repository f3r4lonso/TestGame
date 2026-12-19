// Cinta y secuenciador del walkman, con un AudioContext falso y temporizadores simulados.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { createDeck, TAPE } from '../../games/portal/lost/walkman-music.js';

// Parámetro de audio que acepta cualquier método (setValueAtTime, linearRampToValueAtTime...).
function param() {
  return new Proxy(
    { value: 0 },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  );
}

// Contexto falso: cuenta los osciladores que se programan. Cualquier otro `createX` devuelve un
// nodo genérico, para no atar el test a cómo se construye el sonido.
function fakeContext() {
  const ctx = { currentTime: 0, state: 'running', sampleRate: 44100, started: 0 };
  const node = (extra = {}) =>
    new Proxy(
      { connect: (next) => next, disconnect() {}, start() {}, stop() {}, ...extra },
      {
        get(target, key) {
          if (key in target) return target[key];
          if (typeof key === 'symbol' || key === 'then') return undefined;
          return (target[key] = param());
        },
      },
    );
  const base = {
    destination: node(),
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve(),
    createOscillator: () => node({ type: 'sine', start: () => ctx.started++ }),
    createBuffer: (channels, length) => ({
      getChannelData: () => new Float32Array(length),
      length,
      numberOfChannels: channels,
    }),
    createPeriodicWave: () => ({}),
  };
  return new Proxy(Object.assign(ctx, base), {
    get(target, key) {
      if (key in target) return target[key];
      if (typeof key === 'string' && key.startsWith('create')) return () => node();
      return undefined;
    },
  });
}

let ctx;

// Avanza el reloj del audio y los temporizadores a la vez, a saltos de 50 ms.
function advance(ms) {
  for (let t = 0; t < ms; t += 50) {
    ctx.currentTime += 0.05;
    mock.timers.tick(50);
  }
}

beforeEach(() => {
  ctx = fakeContext();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
});
afterEach(() => {
  mock.timers.reset();
});

const newDeck = () => createDeck({ getContext: () => ctx });

test('la cinta tiene 2 temas por cara, con títulos distintos y tempo', () => {
  assert.equal(TAPE.A.length, 2);
  assert.equal(TAPE.B.length, 2);
  const tracks = [...TAPE.A, ...TAPE.B];
  const titles = tracks.map((track) => track.title);
  assert.equal(new Set(titles).size, 4, 'títulos repetidos');
  for (const track of tracks) {
    assert.equal(typeof track.title, 'string');
    assert.ok(track.title.trim().length > 0, 'título vacío');
    assert.ok(Number.isFinite(track.bpm) && track.bpm > 0, `${track.title}: bpm ${track.bpm}`);
  }
});

test('empieza en la cara A, tema 0, parada', () => {
  assert.deepEqual(newDeck().state(), { side: 'A', track: 0, playing: false, suspended: false });
});

test('play programa osciladores y pause deja de programar', () => {
  const deck = newDeck();
  deck.play();
  assert.equal(deck.state().playing, true);
  advance(1000);
  assert.ok(ctx.started > 0, 'play no programó ninguna nota');
  const before = ctx.started;
  advance(1000);
  assert.ok(ctx.started > before, 'dejó de sonar sin pausar');

  deck.pause();
  assert.equal(deck.state().playing, false);
  const paused = ctx.started;
  advance(3000);
  assert.equal(ctx.started, paused, 'sigue programando notas en pausa');
});

test('suspend pausa y restore reanuda', () => {
  const deck = newDeck();
  deck.play();
  advance(500);
  deck.suspend();
  assert.deepEqual(
    { playing: deck.state().playing, suspended: deck.state().suspended },
    { playing: false, suspended: true },
  );
  const suspended = ctx.started;
  advance(2000);
  assert.equal(ctx.started, suspended, 'suspendida sigue sonando');

  deck.restore();
  assert.equal(deck.state().playing, true);
  assert.equal(deck.state().suspended, false);
  advance(1000);
  assert.ok(ctx.started > suspended, 'restore no volvió a programar notas');
});

test('pausada a mano, suspend + restore la deja pausada', () => {
  const deck = newDeck();
  deck.play();
  advance(500);
  deck.pause();
  deck.suspend();
  deck.restore();
  assert.equal(deck.state().playing, false);
  const before = ctx.started;
  advance(2000);
  assert.equal(ctx.started, before, 'restore reanudó una pausa manual');
});

test('restore sin suspend previo no arranca nada', () => {
  const deck = newDeck();
  deck.restore();
  assert.equal(deck.state().playing, false);
  advance(1000);
  assert.equal(ctx.started, 0);
});

test('flip cambia de cara, vuelve al tema 0 y conserva si sonaba', () => {
  const deck = newDeck();
  deck.skip(1);
  assert.equal(deck.state().track, 1);
  deck.flip();
  assert.deepEqual(deck.state(), { side: 'B', track: 0, playing: false, suspended: false });
  deck.play();
  deck.skip(1);
  deck.flip();
  assert.equal(deck.state().side, 'A');
  assert.equal(deck.state().track, 0);
  assert.equal(deck.state().playing, true);
  const before = ctx.started;
  advance(1000);
  assert.ok(ctx.started > before, 'tras dar la vuelta no suena');
});

test('skip(1) en el último tema de la cara vuelve al 0, sin cambiar de cara', () => {
  const deck = newDeck();
  deck.skip(1);
  assert.equal(deck.state().track, 1);
  deck.skip(1);
  assert.equal(deck.state().track, 0);
  assert.equal(deck.state().side, 'A');
});

test('onChange avisa al cambiar de estado', () => {
  const deck = newDeck();
  let calls = 0;
  deck.onChange(() => calls++);
  deck.play();
  assert.ok(calls > 0, 'play no avisó');
  const afterPlay = calls;
  deck.flip();
  assert.ok(calls > afterPlay, 'flip no avisó');
});

test('sin contexto de audio, play no lanza ni programa nada', () => {
  const deck = createDeck({ getContext: () => null });
  assert.doesNotThrow(() => deck.play());
  assert.doesNotThrow(() => advance(1000));
  assert.doesNotThrow(() => deck.pause());
  assert.equal(ctx.started, 0);
});
