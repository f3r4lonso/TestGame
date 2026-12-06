import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
    if (s.pendingTraits)
      applyAction(s, { type: 'trait', id: s.pendingTraits[t % s.pendingTraits.length] });
    if (t % 150 === 0 && s.hand.length) {
      const i = (t / 150) % s.hand.length;
      const cells = validCells(s, i);
      if (cells.length) {
        const c = cells[(t / 150) % cells.length];
        applyAction(s, { type: 'place', card: i, x: c.x, y: c.y });
      }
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
  assert.ok(a.tiles.length > 5, 'se colocaron cartas');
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
  for (let i = 0; i < 100; i++) tick(s);
  const ev = drainEvents(s);
  assert.ok(Array.isArray(ev));
  assert.equal(s.events.length, 0);
  assert.deepEqual(drainEvents(s), []);
});

test('la simulación es pura: sin window, document, Date, Math.random, performance ni three', () => {
  const dir = new URL('../../games/senda3d/sim/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const code = readFileSync(new URL(f, dir), 'utf8')
      .split('\n')
      .filter((l) => !l.trim().startsWith('//'))
      .join('\n');
    assert.doesNotMatch(
      code,
      /\b(window|document|Date|performance)\b|Math\.random|from ['"]three|from ['"]\.\.\//,
      f,
    );
  }
});
