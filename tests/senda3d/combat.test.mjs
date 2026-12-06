import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun,
  tick,
  applyAction,
  drainEvents,
  heroWorldPos,
} from '../../games/senda3d/sim/index.js';
import { clean, tank, run, addCreature, cellAt } from './helpers.mjs';

test('estado inicial', () => {
  const s = createRun({ seed: 3 });
  assert.equal(s.status, 'running');
  assert.equal(s.lap, 1);
  assert.equal(s.hero.hp, 100);
  assert.deepEqual(s.hand, ['nido', 'cementerio', 'montana', 'pradera']);
  assert.equal(s.creatures.length, 3);
  for (const c of s.creatures) {
    assert.equal(c.kind, 'arana');
    assert.ok(c.pathIndex >= 3, 'nunca en las 3 primeras');
  }
});

test('velocidad: 20 ticks avanzan 2,5 casillas', () => {
  const s = clean(2);
  run(s, 20);
  assert.ok(Math.abs(s.hero.pathPos - 2.5) < 1e-9);
  const p = heroWorldPos(s);
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  assert.equal(Math.abs(p.dirX) + Math.abs(p.dirY), 1);
});

test('heroWorldPos: centro de casilla en entero + 0,5 e interpolación', () => {
  const s = clean(2);
  const c0 = cellAt(s, 0);
  assert.deepEqual(
    { x: heroWorldPos(s).x, y: heroWorldPos(s).y },
    { x: c0.x + 0.5, y: c0.y + 0.5 },
  );
  s.hero.pathPos = 0.5;
  const c1 = cellAt(s, 1);
  const p = heroWorldPos(s);
  assert.ok(Math.abs(p.x - (c0.x + c1.x + 1) / 2) < 1e-9);
  assert.ok(Math.abs(p.y - (c0.y + c1.y + 1) / 2) < 1e-9);
});

test('se detiene en el centro de una casilla con criaturas y reanuda al limpiarla', () => {
  const s = clean(4);
  tank(s);
  const cr = addCreature(s, 'esqueleto', 5);
  run(s, 60);
  assert.equal(s.hero.pathPos, 5);
  assert.ok(cr.hp < 24, 'peleando');
  // sigue peleando hasta matarlo
  run(s, 60);
  assert.equal(s.creatures.length, 0);
  assert.equal(s.stats.kills, 1);
  run(s, 40);
  assert.ok(s.hero.pathPos > 5.5, 'reanuda la marcha');
});

test('el héroe golpea al de menos vida; daño = max(1, daño - armadura)', () => {
  const s = clean(5);
  tank(s);
  s.hero.pathPos = 5;
  const a = addCreature(s, 'esqueleto', 5);
  const b = addCreature(s, 'arana', 5, { hp: 5, maxHp: 5 });
  const c = addCreature(s, 'arana', 5);
  tick(s);
  // golpe del héroe: 8 al de menos vida (b, 5 hp) -> muere
  assert.ok(!s.creatures.includes(b));
  assert.equal(a.hp, 24);
  assert.equal(c.hp, 12);
  const ev = drainEvents(s).filter((e) => e.type === 'hit' && e.from === 'hero');
  assert.equal(ev[0].to, b.id);
  assert.equal(ev[0].amount, 8);
  // contra esqueleto (armadura 1) el daño es 7
  const s2 = clean(5);
  tank(s2);
  s2.hero.pathPos = 5;
  const sk = addCreature(s2, 'esqueleto', 5);
  tick(s2);
  assert.equal(sk.hp, 24 - 7);
});

test('las criaturas dañan al héroe con max(1, daño - armadura)', () => {
  const s = clean(6);
  s.hero.pathPos = 5;
  s.hero.hp = 100;
  addCreature(s, 'esqueleto', 5, { hp: 1e6, maxHp: 1e6, cd: 0.01 });
  tick(s);
  assert.equal(s.hero.hp, 95);
  // con armadura 3 el esqueleto (5) hace 2; con armadura alta, 1
  const s2 = clean(6);
  s2.hero.pathPos = 5;
  s2.equipment.escudo = { id: 1, slot: 'escudo', props: [{ stat: 'armor', value: 50 }] };
  addCreature(s2, 'esqueleto', 5, { hp: 1e6, maxHp: 1e6, cd: 0.01 });
  tick(s2);
  assert.equal(s2.hero.hp, 99);
});

test('muerte del héroe: estado dead, evento y acciones rechazadas', () => {
  const s = clean(7);
  s.hero.pathPos = 5;
  s.hero.hp = 1;
  addCreature(s, 'esqueleto', 5, { hp: 1e6, maxHp: 1e6, cd: 0.01 });
  tick(s);
  assert.equal(s.status, 'dead');
  assert.ok(s.hero.hp <= 0);
  assert.ok(drainEvents(s).some((e) => e.type === 'heroDeath'));
  const before = JSON.stringify(s);
  tick(s);
  assert.equal(JSON.stringify(s), before, 'tick no hace nada');
  const r = applyAction(s, { type: 'place', card: 0, x: 0, y: 0 });
  assert.equal(r.ok, false);
  assert.ok(r.error);
});

test('escalado por vuelta: vida y daño ×(1 + 0,1 (vuelta-1))', () => {
  const s = createRun({ seed: 8 });
  s.lap = 4; // ×1,3
  s.creatures = [];
  s.tiles.push({ card: 'nido', x: cellAt(s, 6).x, y: cellAt(s, 6).y, pathIndex: 6, placedDay: 0 });
  s.rng = 1; // da igual: forzamos el spawn en spawnCreature
  return import('../../games/senda3d/sim/combat.js').then(({ spawnCreature }) => {
    const sp = spawnCreature(s, 'arana', 6);
    assert.equal(sp.maxHp, Math.round(12 * 1.3));
    assert.equal(sp.damage, Math.round(3 * 1.3));
    const sk = spawnCreature(s, 'esqueleto', 7);
    assert.equal(sk.maxHp, Math.round(24 * 1.3));
    assert.equal(sk.armor, 1);
  });
});

test('máximo 4 criaturas por casilla', async () => {
  const s = clean(9);
  const { spawnCreature } = await import('../../games/senda3d/sim/combat.js');
  for (let i = 0; i < 6; i++) spawnCreature(s, 'arana', 10);
  assert.equal(s.creatures.filter((c) => c.pathIndex === 10).length, 4);
});

test('vuelta: pasar por la hoguera cura el 20 % y cuenta', () => {
  const s = clean(10);
  const n = s.map.path.length;
  s.hero.pathPos = n - 0.125;
  s.hero.hp = 50;
  drainEvents(s);
  tick(s);
  assert.equal(s.lap, 2);
  assert.equal(s.stats.laps, 1);
  assert.equal(s.hero.pathPos, 0);
  assert.equal(s.hero.hp, 70);
  assert.ok(drainEvents(s).some((e) => e.type === 'lap'));
});

test('una vuelta completa dura n × 8 ticks sin peleas', () => {
  const s = clean(11);
  const n = s.map.path.length;
  for (let i = 0; i < n * 8 - 1; i++) {
    s.creatures = []; // sin salvajes del día
    tick(s);
  }
  assert.equal(s.lap, 1);
  tick(s);
  assert.equal(s.lap, 2);
});

test('pradera regenera solo sin pelea; no cura más allá del máximo', () => {
  const s = clean(12);
  s.tiles.push({ card: 'pradera', x: 0, y: 0, pathIndex: null, placedDay: 1 });
  s.hero.hp = 50;
  run(s, 20); // 1 s
  assert.ok(Math.abs(s.hero.hp - 50.5) < 1e-6);
  // peleando no regenera
  const s2 = clean(12);
  s2.tiles.push({ card: 'pradera', x: 0, y: 0, pathIndex: null, placedDay: 1 });
  s2.hero.pathPos = 5;
  s2.hero.hp = 50;
  addCreature(s2, 'esqueleto', 5, { hp: 1e6, maxHp: 1e6, cd: 100 });
  run(s2, 20);
  assert.equal(s2.hero.hp, 50);
  s.hero.hp = 99.9;
  run(s, 20);
  assert.equal(s.hero.hp, 100);
});
