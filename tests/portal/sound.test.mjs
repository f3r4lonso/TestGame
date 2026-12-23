import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createSound } from '../../games/portal/sound.js';

const NAMES = ['bell', 'pop', 'squish', 'coin', 'enter', 'grumble'];

let built; // contextos creados
let started; // osciladores que han sonado
let gestures; // quien espera el primer gesto
let instances; // los contextos creados, en orden

class FakeContext {
  currentTime = 0;
  state = 'running';
  destination = {};
  played = 0; // osciladores que han sonado en este contexto
  constructor() {
    built++;
    instances.push(this);
  }
  resume() {
    return Promise.resolve();
  }
  createGain() {
    return { gain: param(), connect: (next) => next };
  }
  createOscillator() {
    return {
      frequency: param(),
      connect: (next) => next,
      start: () => {
        started++;
        this.played++;
      },
      stop() {},
    };
  }
}
const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });

beforeEach(() => {
  built = 0;
  started = 0;
  instances = [];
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

test('solo suena una música a la vez: quien empieza para a la anterior', () => {
  const sound = createSound();
  const stopped = [];
  const a = () => stopped.push('a');
  const b = () => stopped.push('b');
  sound.claimMusic(a);
  sound.claimMusic(a); // seguir uno mismo no se para
  assert.deepEqual(stopped, []);
  sound.claimMusic(b);
  assert.deepEqual(stopped, ['a']);
  sound.claimMusic(a);
  assert.deepEqual(stopped, ['a', 'b']);
});

test('empieza apagado y no crea nada', () => {
  const sound = createSound();
  gestures.dispatchEvent(new Event('click'));
  for (const name of NAMES) sound.play(name);
  assert.equal(sound.isOn(), false);
  assert.equal(built, 0);
});

test('al activarlo suenan los seis efectos con un solo contexto', () => {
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

// Sonido compartido con el walkman (caja de objetos perdidos).

test('setOn(true) con el sonido apagado lo guarda, crea un solo contexto y avisa', () => {
  const sound = createSound();
  const heard = [];
  sound.onChange((on) => heard.push(on));
  assert.equal(sound.setOn(true), true);
  assert.equal(sound.isOn(), true);
  assert.equal(localStorage.getItem('sma_portal_sound'), '1');
  assert.equal(built, 1);
  assert.deepEqual(heard, [true]);
  sound.setOn(true);
  sound.play('bell');
  assert.equal(built, 1, 'creó otro contexto');
});

test('setOn(false) lo guarda, avisa y deja de sonar', () => {
  const sound = createSound();
  sound.setOn(true);
  const heard = [];
  sound.onChange((on) => heard.push(on));
  assert.equal(sound.setOn(false), false);
  assert.equal(sound.isOn(), false);
  assert.equal(localStorage.getItem('sma_portal_sound'), '0');
  assert.deepEqual(heard, [false]);
  const before = started;
  sound.play('bell');
  assert.equal(started, before);
});

test('toggle también avisa a los oyentes', () => {
  const sound = createSound();
  const heard = [];
  sound.onChange((on) => heard.push(on));
  sound.toggle();
  sound.toggle();
  assert.deepEqual(heard, [true, false]);
});

test('darse de baja de onChange deja de avisar, sin afectar a los demás', () => {
  const sound = createSound();
  const first = [];
  const second = [];
  const off = sound.onChange((on) => first.push(on));
  sound.onChange((on) => second.push(on));
  assert.equal(typeof off, 'function');
  sound.toggle();
  off();
  sound.toggle();
  sound.setOn(true);
  assert.deepEqual(first, [true]);
  assert.deepEqual(second, [true, false, true]);
});

test('context() devuelve el mismo contexto que usa play', () => {
  const sound = createSound();
  assert.equal(sound.context(), null, 'apagado no hay contexto');
  assert.equal(built, 0);
  sound.setOn(true);
  const shared = sound.context();
  assert.ok(shared instanceof FakeContext);
  sound.play('coin');
  assert.equal(built, 1);
  assert.strictEqual(shared, instances[0]);
  assert.ok(shared.played > 0, 'play sonó en otro contexto');
  assert.strictEqual(sound.context(), shared);
});

test('context() no crea nada antes del primer gesto aunque la preferencia esté encendida', () => {
  localStorage.setItem('sma_portal_sound', '1');
  const sound = createSound();
  assert.equal(sound.context(), null);
  assert.equal(built, 0);
  gestures.dispatchEvent(new Event('click'));
  const shared = sound.context();
  assert.ok(shared instanceof FakeContext, 'tras el gesto debía crearlo');
  sound.play('pop');
  assert.equal(built, 1);
});
