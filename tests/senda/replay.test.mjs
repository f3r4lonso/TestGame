import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../../games/senda/sim/index.js';

const base = { seed: 42, hero: 'guardiana' };

test('simulate es determinista', () => {
  const actions = [{ t: 10, type: 'skill' }].slice(1); // sin acciones: solo el paseo
  const a = simulate({ ...base, actions, maxTicks: 3000 });
  const b = simulate({ ...base, actions, maxTicks: 3000 });
  assert.ok(!a.error, a.error);
  assert.deepEqual(a.score, b.score);
  assert.deepEqual(a.state, b.state);
  assert.equal(JSON.stringify(a.state), JSON.stringify(b.state));
});

test('simulate agotando maxTicks cuenta como muerte', () => {
  const r = simulate({ ...base, actions: [], maxTicks: 10 });
  assert.equal(r.state.status, 'dead');
  assert.equal(r.state.tick, 10);
  assert.equal(r.score.score, 10 * r.state.lap);
});

test('simulate se retira con una acción y puntúa', () => {
  const r = simulate({ ...base, actions: [{ t: 3, type: 'retreat' }], maxTicks: 100 });
  assert.equal(r.state.status, 'retreated');
  assert.equal(r.state.tick, 3, 'la acción se aplica antes del tick 3');
  assert.ok(r.score);
});

test('simulate rechaza t decreciente, tipo desconocido e índice fuera de rango', () => {
  const run = (actions) => simulate({ ...base, actions, maxTicks: 100 });
  assert.equal(typeof run([{ t: 5, type: 'skill' }, { t: 2, type: 'skill' }]).error, 'string');
  assert.equal(typeof run([{ t: 1, type: 'teletransporte' }]).error, 'string');
  assert.equal(typeof run([{ t: 1, type: 'equip', item: 3 }]).error, 'string');
  assert.equal(typeof run([{ t: 1, type: 'place', card: 0, x: 1, y: 1 }]).error, 'string');
  assert.equal(typeof run([{ t: 100, type: 'retreat' }]).error, 'string', 't ≥ maxTicks');
  assert.equal(typeof run([{ t: -1, type: 'retreat' }]).error, 'string');
  assert.equal(typeof run([{ t: 1.5, type: 'retreat' }]).error, 'string');
});

test('simulate rechaza acciones tras el final', () => {
  const r = simulate({ ...base, actions: [{ t: 3, type: 'retreat' }, { t: 4, type: 'skill' }], maxTicks: 100 });
  assert.equal(typeof r.error, 'string');
  const r2 = simulate({ ...base, actions: [{ t: 3, type: 'retreat' }, { t: 3, type: 'retreat' }], maxTicks: 100 });
  assert.equal(typeof r2.error, 'string');
});

test('simulate nunca lanza con basura', () => {
  const garbage = [
    undefined,
    null,
    'x',
    42,
    [],
    {},
    { ...base, actions: null },
    { ...base, actions: 'retreat' },
    { ...base, actions: ['retreat'] },
    { ...base, actions: [null] },
    { ...base, actions: [[]] },
    { ...base, actions: [{ t: 1e12, type: 'retreat' }] },
    { ...base, actions: [{ t: 1, type: 'constructor' }] },
    { ...base, actions: [{ type: 'retreat' }] },
    { ...base, actions: [], maxTicks: 1e12 },
    { ...base, actions: [], maxTicks: 'mucho' },
    { seed: 'a', hero: 'guardiana', actions: [] },
    { seed: 1, hero: 'constructor', actions: [] },
    { seed: 1, hero: '__proto__', actions: [] },
    { seed: 1, hero: null, actions: [] },
    { ...base, actions: [{ t: 0, type: 'place', card: 'constructor', x: {}, y: [] }] },
    { ...base, actions: [{ t: 0, type: 'equip', item: {} }] },
  ];
  for (const g of garbage) {
    let r;
    assert.doesNotThrow(() => (r = simulate(g)));
    assert.equal(typeof r.error, 'string', JSON.stringify(g));
  }
});
