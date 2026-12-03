import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createSound } from '../../games/portal/sound.js';

const NAMES = ['bell', 'pop', 'squish', 'can', 'coin', 'enter', 'grumble'];

let built; // contextos creados
let started; // osciladores que han sonado
let gestures; // quien espera el primer gesto

class FakeContext {
  currentTime = 0;
  state = 'running';
  destination = {};
  constructor() {
    built++;
  }
  createGain() {
    return { gain: param(), connect: (next) => next };
  }
  createOscillator() {
    return { frequency: param(), connect: (next) => next, start: () => started++, stop() {} };
  }
}
const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });

beforeEach(() => {
  built = 0;
  started = 0;
  gestures = new EventTarget();
  const saved = new Map();
  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  globalThis.addEventListener = gestures.addEventListener.bind(gestures);
  globalThis.removeEventListener = gestures.removeEventListener.bind(gestures);
  globalThis.AudioContext = FakeContext;
});
afterEach(() => {
  for (const name of ['localStorage', 'addEventListener', 'removeEventListener', 'AudioContext'])
    delete globalThis[name];
});

test('empieza apagado y no crea nada', () => {
  const sound = createSound();
  gestures.dispatchEvent(new Event('click'));
  for (const name of NAMES) sound.play(name);
  assert.equal(sound.isOn(), false);
  assert.equal(built, 0);
});

test('al activarlo suenan los siete efectos con un solo contexto', () => {
  const sound = createSound();
  assert.equal(sound.toggle(), true);
  for (const name of NAMES) {
    const before = started;
    sound.play(name);
    assert.ok(started > before, name);
  }
  assert.equal(built, 1);
  assert.equal(sound.toggle(), false);
  const before = started;
  sound.play('bell');
  assert.equal(started, before);
});

test('con la preferencia activada espera al primer gesto', () => {
  localStorage.setItem('sma_portal_sound', '1');
  const sound = createSound();
  assert.equal(sound.isOn(), true);
  sound.play('bell');
  assert.equal(built, 0);
  gestures.dispatchEvent(new Event('keydown'));
  gestures.dispatchEvent(new Event('click'));
  assert.equal(built, 0); // el contexto nace al sonar, dentro del mismo gesto
  sound.play('bell');
  assert.equal(built, 1);
  assert.ok(started > 0);
});

test('si el primer gesto es el clic que lo apaga, no se crea ningún contexto', () => {
  localStorage.setItem('sma_portal_sound', '1');
  const sound = createSound();
  // El gesto llega en captura, antes de que el botón cambie el estado.
  gestures.dispatchEvent(new Event('click'));
  assert.equal(sound.toggle(), false);
  sound.play('pop');
  assert.equal(built, 0);
});

test('sin Web Audio, o si falla, no se rompe nada', () => {
  const broken = class {
    constructor() {
      throw new Error('sin audio');
    }
  };
  for (const context of [undefined, broken]) {
    globalThis.AudioContext = context;
    const sound = createSound();
    assert.equal(sound.toggle(), !sound.toggle());
    if (!sound.isOn()) sound.toggle();
    sound.play('coin');
  }
});
