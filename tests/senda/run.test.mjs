import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, applyAction, makeEnemy } from '../../games/senda/sim/index.js';

function avanzar(s, n) {
  for (let i = 0; i < n; i++) tick(s);
}

test('avanza una casilla cada 5 ticks', () => {
  const s = createRun({ seed: 7, hero: 'guardiana' });
  avanzar(s, 4);
  assert.equal(s.pos, 0);
  avanzar(s, 1);
  assert.equal(s.pos, 1);
});

test('pasar por la hoguera cura 20 % y suma vuelta', () => {
  const s = createRun({ seed: 7, hero: 'guardiana' });
  s.enemies = {};
  s.hero.hp = 50;
  s.hero.maxHp = 120;
  avanzar(s, s.map.path.length * 5);
  assert.equal(s.lap, 2);
  assert.equal(s.pos, 0);
  assert.equal(s.hero.hp, 74);
});

test('un día cada 24 casillas', () => {
  const s = createRun({ seed: 7, hero: 'invocador' });
  s.enemies = {};
  assert.equal(s.day, 1);
  avanzar(s, 24 * 5);
  assert.equal(s.day, 2);
});

test('RunState es JSON puro', () => {
  const s = createRun({ seed: 99, hero: 'invocador' });
  avanzar(s, 300);
  assert.deepEqual(structuredClone(JSON.parse(JSON.stringify(s))), s);
});

test('determinismo', () => {
  const a = createRun({ seed: 1234, hero: 'guardiana' });
  const b = createRun({ seed: 1234, hero: 'guardiana' });
  avanzar(a, 3000);
  avanzar(b, 3000);
  assert.deepEqual(a, b);
});

test('no avanza si hay pelea o la partida terminó', () => {
  const s = createRun({ seed: 7, hero: 'guardiana' });
  const jefe = makeEnemy(s, 'cosechador');
  s.fight = { enemies: [jefe], allies: [], timers: { hero: 1e9, [jefe.uid]: 1e9 } };
  avanzar(s, 10);
  assert.equal(s.pos, 0);
  s.fight = null;
  s.status = 'dead';
  avanzar(s, 10);
  assert.equal(s.pos, 0);
});

test('acción desconocida devuelve error', () => {
  const s = createRun({ seed: 7, hero: 'guardiana' });
  assert.deepEqual(applyAction(s, { type: 'x' }), { ok: false, error: 'acción desconocida' });
});
