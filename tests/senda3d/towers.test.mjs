import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tick, drainEvents } from '../../games/senda3d/sim/index.js';
import { clean, bigHp, run, addCreature, cellAt, adjacentFree, put, isFree } from './helpers.mjs';

const BIG = { hp: 1e6, maxHp: 1e6, cd: 1e6 };

// Aparta al héroe peleando lejos de la torre para que no interfiera
function parkHero(s, far) {
  bigHp(s);
  s.hero.pathPos = far;
  addCreature(s, 'esqueleto', far, BIG);
}

const shots = (ev) => ev.filter((e) => e.type === 'shot');

function setup(seed = 2) {
  const s = clean(seed);
  const n = s.map.path.length;
  const spot = adjacentFree(s, 10);
  const tower = put(s, 'torre', spot.x, spot.y);
  parkHero(s, (10 + Math.floor(n / 2)) % n);
  return { s, tower, n };
}

test('Torre: dispara a la criatura más cercana en radio 2 (empate → id menor)', () => {
  const { s, tower, n } = setup();
  const ids = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) continue;
    if (Math.abs(i - ((10 + Math.floor(n / 2)) % n)) < 1) continue;
    ids.push(addCreature(s, 'arana', i, BIG));
  }
  tick(s);
  const ev = drainEvents(s);
  const dist = (c) => Math.hypot(c.x - tower.x, c.y - tower.y);
  const inRange = s.creatures.filter((c) => c.kind === 'arana' && dist(c) <= 2);
  inRange.sort((a, b) => dist(a) - dist(b) || a.id - b.id);
  const sh = shots(ev);
  assert.equal(sh.length, 1);
  assert.equal(sh[0].to, inRange[0].id);
  assert.deepEqual(sh[0].from, { x: tower.x, y: tower.y });
  assert.equal(sh[0].amount, 7); // 6 + 1 × vuelta 1
  assert.ok(ev.some((e) => e.type === 'hit' && e.from === 'torre' && e.to === sh[0].to));
  const target = s.creatures.find((c) => c.id === sh[0].to);
  assert.equal(target.hp, 1e6 - 7);
  assert.ok(ids.length > 0);
});

test('Torre: el daño sube con la vuelta y respeta la armadura', () => {
  const { s, tower } = setup();
  s.lap = 5;
  const c = addCreature(s, 'esqueleto', 10, BIG); // armadura 1
  assert.ok(Math.hypot(cellAt(s, 10).x - tower.x, cellAt(s, 10).y - tower.y) <= 2);
  tick(s);
  const sh = shots(drainEvents(s));
  assert.equal(sh[0].to, c.id);
  assert.equal(sh[0].amount, 10); // 6 + 5 − 1
});

test('Torre: cadencia exacta de 30 ticks y sin objetivo no dispara', () => {
  const { s } = setup();
  run(s, 10);
  assert.equal(shots(drainEvents(s)).length, 0);
  addCreature(s, 'arana', 10, BIG);
  const at = [];
  for (let t = 1; t <= 100; t++) {
    tick(s);
    if (shots(drainEvents(s)).length) at.push(t);
  }
  assert.deepEqual(at, [1, 31, 61, 91]);
});

test('Torre: radio 2, o 3 si toca una Montaña', () => {
  const s = clean(2);
  const n = s.map.path.length;
  const spot = adjacentFree(s, 10);
  const tower = put(s, 'torre', spot.x, spot.y);
  parkHero(s, (10 + Math.floor(n / 2)) % n);
  const d = (i) => Math.hypot(cellAt(s, i).x - tower.x, cellAt(s, i).y - tower.y);
  // un bloque del camino a distancia en (2, 3]
  let k = -1;
  for (let i = 1; i < n; i++) {
    if (d(i) > 2 && d(i) <= 3 && Math.abs(i - ((10 + Math.floor(n / 2)) % n)) > 0) {
      k = i;
      break;
    }
  }
  assert.ok(k > 0, 'hay un bloque a distancia entre 2 y 3');
  const c = addCreature(s, 'arana', k, BIG);
  run(s, 5);
  assert.equal(shots(drainEvents(s)).length, 0, 'fuera de radio 2');
  // Montaña tocando la torre
  let m = null;
  for (let dy = -1; dy <= 1 && !m; dy++)
    for (let dx = -1; dx <= 1 && !m; dx++)
      if (isFree(s, tower.x + dx, tower.y + dy)) m = { x: tower.x + dx, y: tower.y + dy };
  put(s, 'montana', m.x, m.y);
  tick(s);
  const sh = shots(drainEvents(s));
  assert.equal(sh.length, 1);
  assert.equal(sh[0].to, c.id);
});

test('Torre: dispara aunque no haya pelea y matar da botín, XP y cuenta', () => {
  const { s } = setup();
  s.hand = [];
  const c = addCreature(s, 'arana', 10, { hp: 1, maxHp: 1, cd: 1e6 });
  tick(s);
  const ev = drainEvents(s);
  assert.ok(ev.some((e) => e.type === 'death' && e.id === c.id));
  assert.ok(!s.creatures.includes(c));
  assert.equal(s.stats.kills, 1);
  assert.equal(s.hero.xp, 3);
});

test('Torre: dos torres disparan independientes', () => {
  const { s } = setup();
  const spot2 = adjacentFree(s, 10);
  put(s, 'torre', spot2.x, spot2.y);
  addCreature(s, 'arana', 10, BIG);
  tick(s);
  assert.equal(shots(drainEvents(s)).length, 2);
});
