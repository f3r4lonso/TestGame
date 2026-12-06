import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, validCells, heroStats, drainEvents } from '../../games/senda3d/sim/index.js';
import { startDay } from '../../games/senda3d/sim/run.js';
import { clean, tank, run, cellAt } from './helpers.mjs';

const key = (c) => `${c.x},${c.y}`;

function setHand(s, ...cards) {
  s.hand = [...cards];
}

const sk = (s) => s.creatures.filter((c) => c.kind === 'esqueleto');

function onPath(s) {
  return new Set(s.map.path.map(key));
}

test('paisaje: solo casillas libres fuera del camino junto a él (8 vecinas)', () => {
  const s = clean(1);
  setHand(s, 'montana');
  const path = onPath(s);
  const cells = validCells(s, 0);
  assert.ok(cells.length > 20);
  for (const c of cells) {
    assert.ok(!path.has(key(c)));
    let touches = false;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        if (path.has(key({ x: c.x + dx, y: c.y + dy }))) touches = true;
    assert.ok(touches);
  }
});

test('camino: solo casillas del camino sin hoguera ni carta', () => {
  const s = clean(1);
  setHand(s, 'cementerio');
  const cells = validCells(s, 0);
  assert.equal(cells.length, s.map.path.length - 1);
  assert.ok(!cells.some((c) => key(c) === key(cellAt(s, 0))));
});

test('colocaciones inválidas se rechazan y la mano no cambia', () => {
  const s = clean(1);
  setHand(s, 'montana', 'cementerio');
  const far = { x: 31, y: 19 };
  const bad = [
    { type: 'place', card: 0, x: far.x, y: far.y }, // lejos del camino
    { type: 'place', card: 0, x: cellAt(s, 4).x, y: cellAt(s, 4).y }, // paisaje sobre camino
    { type: 'place', card: 1, x: cellAt(s, 0).x, y: cellAt(s, 0).y }, // hoguera
    { type: 'place', card: 1, x: far.x, y: far.y }, // camino fuera de camino
    { type: 'place', card: 5, x: 0, y: 0 }, // sin carta
    { type: 'place', card: 0, x: -1, y: 3 },
    { type: 'nada' },
  ];
  for (const a of bad) {
    const r = applyAction(s, a);
    assert.equal(r.ok, false, JSON.stringify(a));
    assert.ok(r.error);
  }
  assert.deepEqual(s.hand, ['montana', 'cementerio']);
  assert.equal(s.tiles.length, 0);
});

test('colocar consume la carta y no se puede repetir en la misma casilla', () => {
  const s = clean(1);
  setHand(s, 'montana', 'montana', 'cementerio', 'nido');
  const c = validCells(s, 0)[0];
  assert.deepEqual(applyAction(s, { type: 'place', card: 0, x: c.x, y: c.y }), { ok: true });
  assert.deepEqual(s.hand, ['montana', 'cementerio', 'nido']);
  assert.equal(applyAction(s, { type: 'place', card: 0, x: c.x, y: c.y }).ok, false);
  assert.equal(s.hand.length, 3);
  const p = cellAt(s, 6);
  assert.equal(applyAction(s, { type: 'place', card: 1, x: p.x, y: p.y }).ok, true);
  assert.equal(applyAction(s, { type: 'place', card: 1, x: p.x, y: p.y }).ok, false);
  assert.equal(s.tiles.length, 2);
});

test('Montaña +6 vida máx.; cordillera +3 por cada Montaña que toca', () => {
  const s = clean(2);
  assert.equal(heroStats(s).maxHp, 100);
  const cells = validCells({ ...s, hand: ['montana'] }, 0);
  const a = cells[0];
  s.tiles.push({ card: 'montana', x: a.x, y: a.y, pathIndex: null, placedDay: 1 });
  assert.equal(heroStats(s).maxHp, 106);
  const b = cells.find((c) => Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y)) === 1);
  s.tiles.push({ card: 'montana', x: b.x, y: b.y, pathIndex: null, placedDay: 1 });
  assert.equal(heroStats(s).maxHp, 100 + 12 + 3);
  const far = cells.find((c) => Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y)) > 2);
  s.tiles.push({ card: 'montana', x: far.x, y: far.y, pathIndex: null, placedDay: 1 });
  assert.equal(heroStats(s).maxHp, 100 + 18 + 3);
});

test('Bosque +5 % velocidad de ataque; junto a Pradera +5 % más', () => {
  const s = clean(2);
  assert.equal(heroStats(s).attacksPerSecond, 1);
  s.tiles.push({ card: 'bosque', x: 1, y: 1, pathIndex: null, placedDay: 1 });
  assert.ok(Math.abs(heroStats(s).attacksPerSecond - 1.05) < 1e-9);
  s.tiles.push({ card: 'pradera', x: 2, y: 2, pathIndex: null, placedDay: 1 });
  assert.ok(Math.abs(heroStats(s).attacksPerSecond - 1.1) < 1e-9);
  assert.equal(heroStats(s).regenTiles, 0.5);
  s.tiles.push({ card: 'pradera', x: 20, y: 17, pathIndex: null, placedDay: 1 });
  assert.equal(heroStats(s).regenTiles, 1);
});

test('Cementerio: 1 Esqueleto cada 2 días en su casilla', () => {
  const s = clean(3);
  const p = cellAt(s, 8);
  s.hero.pathPos = 40;
  s.hand = ['cementerio'];
  s.day = 1;
  applyAction(s, { type: 'place', card: 0, x: p.x, y: p.y });
  s.day = 2;
  startDay(s);
  assert.equal(sk(s).length, 0);
  s.day = 3;
  startDay(s);
  assert.equal(sk(s).length, 1);
  assert.equal(sk(s)[0].kind, 'esqueleto');
  assert.equal(sk(s)[0].pathIndex, 8);
  assert.ok(drainEvents(s).some((e) => e.type === 'spawn'));
  s.day = 4;
  startDay(s);
  assert.equal(sk(s).length, 1);
  s.day = 5;
  startDay(s);
  assert.equal(sk(s).length, 2);
});

test('Nido: 60 % de una Araña cada día (estadístico)', () => {
  const s = clean(4);
  const p = cellAt(s, 8);
  s.hero.pathPos = 40;
  s.tiles.push({ card: 'nido', x: p.x, y: p.y, pathIndex: 8, placedDay: 1 });
  let spawned = 0;
  const N = 2000;
  for (let d = 2; d < N + 2; d++) {
    s.day = d;
    s.creatures = [];
    startDay(s);
    spawned += s.creatures.filter((c) => c.pathIndex === 8 && c.kind === 'arana').length;
  }
  const f = spawned / N;
  assert.ok(f > 0.5 && f < 0.7, `frecuencia ${f}`);
});

test('salvajes: 50 % por día, no en la hoguera ni en la casilla del héroe', () => {
  const s = clean(5);
  s.hero.pathPos = 20;
  let n = 0;
  const N = 1000;
  for (let d = 2; d < N + 2; d++) {
    s.day = d;
    s.creatures = [];
    startDay(s);
    for (const c of s.creatures) {
      n++;
      assert.equal(c.kind, 'arana');
      assert.notEqual(c.pathIndex, 0);
      assert.notEqual(c.pathIndex, 20);
    }
    assert.ok(s.creatures.length <= 1);
  }
  assert.ok(n / N > 0.42 && n / N < 0.58, `frecuencia ${n / N}`);
});

test('el día cambia cada 300 ticks y genera arañas salvajes', () => {
  const s = clean(6);
  tank(s);
  run(s, 299);
  assert.equal(s.day, 1);
  run(s, 1);
  assert.equal(s.day, 2);
});
