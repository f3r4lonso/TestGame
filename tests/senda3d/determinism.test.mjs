import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun,
  tick,
  applyAction,
  validCells,
  drainEvents,
} from '../../games/senda3d/sim/index.js';
import { tank } from './helpers.mjs';

function play(seed) {
  const s = createRun({ seed });
  tank(s);
  for (let t = 0; t < 5000; t++) {
    if (t % 200 === 0 && s.hand.length) {
      const cells = validCells(s, 0);
      const c = cells[(t / 200) % cells.length];
      applyAction(s, { type: 'place', card: 0, x: c.x, y: c.y });
    }
    if (t % 500 === 0 && s.backpack.length) applyAction(s, { type: 'equip', item: 0 });
    tick(s);
    if (t % 100 === 0) drainEvents(s);
  }
  return s;
}

test('determinismo: misma semilla y acciones → estado idéntico tras 5000 ticks', () => {
  const a = play(42);
  const b = play(42);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, play(43));
  assert.ok(a.stats.kills > 0, 'la partida hizo algo');
});

test('el estado es JSON plano', () => {
  const s = play(7);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('semillas de texto', () => {
  assert.deepEqual(createRun({ seed: 'hola' }), createRun({ seed: 'hola' }));
});

test('drainEvents vacía la cola y devuelve los eventos', () => {
  const s = createRun({ seed: 1 });
  s.hero.pathPos = 0;
  for (let i = 0; i < 100; i++) tick(s);
  const ev = drainEvents(s);
  assert.ok(Array.isArray(ev));
  assert.equal(s.events.length, 0);
  assert.deepEqual(drainEvents(s), []);
});
