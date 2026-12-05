import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick } from '../../games/senda/sim/index.js';
import { spawnDaily } from '../../games/senda/sim/cards.js';
import { STARTING_HAND, WILD_SPAWN_CHANCE, STEPS_PER_DAY, TICKS_PER_STEP } from '../../games/senda/sim/data.js';

const polillas = (s) =>
  Object.entries(s.enemies).flatMap(([i, l]) => l.filter((e) => e.kind === 'polilla').map(() => Number(i)));

test('la partida empieza con la mano inicial', () => {
  const s = createRun({ seed: 3, hero: 'guardiana' });
  assert.deepEqual(STARTING_HAND, ['nido', 'charca', 'osario', 'huerto']);
  assert.deepEqual(s.hand, ['nido', 'charca', 'osario', 'huerto']);
});

test('al empezar hay 2 Polillas en el camino, nunca en path[0] ni path[1]', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const s = createRun({ seed, hero: 'invocador' });
    const idx = polillas(s);
    assert.equal(idx.length, 2, 'semilla ' + seed);
    for (const i of idx) assert.ok(i >= 2 && i < s.map.path.length, 'semilla ' + seed + ' casilla ' + i);
    for (const l of Object.values(s.enemies)) assert.ok(l.length <= 3);
  }
});

test('cada día puede aparecer una Polilla salvaje', () => {
  const s = createRun({ seed: 11, hero: 'guardiana' });
  s.enemies = {};
  let dias = 0;
  let con = 0;
  for (let d = 0; d < 200; d++) {
    s.enemies = {};
    s.pos = d % s.map.path.length;
    s.day++;
    spawnDaily(s);
    const idx = polillas(s);
    dias++;
    if (idx.length) con++;
    assert.ok(idx.length <= 1);
    for (const i of idx) assert.ok(i !== 0 && i !== s.pos, 'casilla prohibida ' + i);
  }
  assert.equal(WILD_SPAWN_CHANCE, 0.6);
  assert.ok(con / dias >= 0.5 && con / dias <= 0.7, 'frecuencia ' + con / dias);
});

test('una Polilla salvaje no entra en una casilla llena', () => {
  const s = createRun({ seed: 2, hero: 'guardiana' });
  const n = s.map.path.length;
  s.enemies = {};
  for (let i = 1; i < n; i++) s.enemies[i] = [1, 2, 3].map(() => ({ kind: 'sapo' }));
  s.pos = 1;
  for (let d = 0; d < 20; d++) spawnDaily(s);
  for (const l of Object.values(s.enemies)) assert.equal(l.length, 3);
});

test('una partida sin acciones termina o muestra flujo de cartas', () => {
  const s = createRun({ seed: 21, hero: 'guardiana' });
  s.hand = []; // sin la mano inicial: solo las cartas obtenidas peleando cuentan
  let flujo = false;
  for (let i = 0; i < 60000 && s.status === 'running'; i++) {
    tick(s);
    if (s.hand.length > 0) flujo = true;
  }
  assert.ok(s.status === 'dead' || (s.lap > 1 && flujo), 'estado ' + s.status + ' vuelta ' + s.lap);
  assert.ok(flujo, 'el héroe pelea y recibe cartas');
});

test('el día cambia cada 24 casillas (sanidad del reloj)', () => {
  assert.equal(STEPS_PER_DAY * TICKS_PER_STEP, 120);
});
