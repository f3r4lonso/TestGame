import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tick, drainEvents, CREATURES } from '../../games/senda3d/sim/index.js';
import { spawnCreature } from '../../games/senda3d/sim/combat.js';
import { clean, bigHp, run, addCreature, mkItem } from './helpers.mjs';

const hitsOn = (ev, to) => ev.filter((e) => e.type === 'hit' && e.to === to);

test('tabla de las 7 criaturas', () => {
  const T = {
    arana: [12, 3, 1.4, 0, 3],
    esqueleto: [24, 5, 0.8, 1, 5],
    lobo: [16, 4, 1.2, 0, 4],
    sapo: [20, 3, 0.7, 0, 4],
    bandido: [22, 5, 1.0, 1, 6],
    arquero: [14, 6, 0.7, 0, 5],
    cultista: [18, 3, 0.8, 0, 6],
  };
  assert.deepEqual(Object.keys(CREATURES).sort(), Object.keys(T).sort());
  const s = clean(1);
  for (const [id, [hp, damage, aps, armor, xp]] of Object.entries(T)) {
    const d = CREATURES[id];
    assert.deepEqual([d.hp, d.damage, d.aps, d.armor, d.xp], [hp, damage, aps, armor, xp], id);
    const c = spawnCreature(s, id, 20 + Object.keys(T).indexOf(id));
    assert.deepEqual([c.maxHp, c.damage, c.aps, c.armor], [hp, damage, aps, armor], id);
  }
});

test('Lobo: manada +10 % daño por cada otro lobo vivo en la pelea', () => {
  const s = clean(2);
  bigHp(s);
  s.hero.pathPos = 5;
  const wolves = [0, 1, 2].map(() =>
    addCreature(s, 'lobo', 5, { cd: 0.01, hp: 1000, maxHp: 1000 }),
  );
  const lone = addCreature(s, 'lobo', 9, { cd: 0.01 }); // en otro bloque: no cuenta
  tick(s);
  const ev = drainEvents(s);
  for (const w of wolves) {
    const h = hitsOn(ev, 'hero').find((e) => e.from === w.id);
    assert.ok(Math.abs(h.amount - 4.8) < 1e-9, `${h.amount}`);
  }
  assert.ok(!hitsOn(ev, 'hero').some((e) => e.from === lone.id));
  const s2 = clean(2);
  bigHp(s2);
  s2.hero.pathPos = 5;
  const one = addCreature(s2, 'lobo', 5, { cd: 0.01, hp: 1000, maxHp: 1000 });
  addCreature(s2, 'lobo', 9);
  tick(s2);
  assert.equal(hitsOn(drainEvents(s2), 'hero').find((e) => e.from === one.id).amount, 4);
});

test('Sapo: envenena 1 daño/s durante 4 s, se refresca y sigue fuera de pelea', () => {
  const s = clean(3);
  bigHp(s);
  s.hero.pathPos = 5;
  addCreature(s, 'sapo', 5, { cd: 0.01, hp: 1000, maxHp: 1000 });
  tick(s);
  assert.deepEqual(s.hero.poison, { ticksLeft: 80 });
  assert.ok(drainEvents(s).some((e) => e.type === 'poison' && e.ticksLeft === 80));
  const hp1 = s.hero.hp;
  s.creatures = []; // fuera de pelea el veneno sigue
  run(s, 79);
  assert.equal(s.hero.hp, hp1 - 3);
  run(s, 1);
  assert.equal(s.hero.hp, hp1 - 4);
  assert.equal(s.hero.poison, null);
  run(s, 100);
  assert.equal(s.hero.hp, hp1 - 4, 'termina y no acumula');
  // refresco: no se acumula
  const s2 = clean(3);
  bigHp(s2);
  s2.hero.pathPos = 5;
  s2.hero.poison = { ticksLeft: 30 };
  addCreature(s2, 'sapo', 5, { cd: 0.01, hp: 1000, maxHp: 1000 });
  tick(s2);
  assert.deepEqual(s2.hero.poison, { ticksLeft: 80 });
});

test('el veneno puede matar al héroe', () => {
  const s = clean(3);
  s.hero.hp = 1;
  s.hero.poison = { ticksLeft: 20 };
  run(s, 19);
  assert.equal(s.status, 'running');
  run(s, 1);
  assert.equal(s.status, 'dead');
  assert.ok(drainEvents(s).some((e) => e.type === 'heroDeath'));
});

function banditScenario(rng) {
  const s = clean(3);
  bigHp(s);
  s.rng = rng;
  s.backpack = [mkItem(1), mkItem(2), mkItem(3)];
  s.hero.pathPos = 5;
  const b = addCreature(s, 'bandido', 5, { cd: 0.01, hp: 1000, maxHp: 1000 });
  tick(s);
  return { s, b };
}

test('Bandido: 20 % de robar el ítem más nuevo; al morir lo devuelve', () => {
  let steals = 0;
  const N = 400;
  let sample = null;
  for (let r = 1; r <= N; r++) {
    const { s, b } = banditScenario(r * 7919);
    if (b.loot) {
      steals++;
      sample ??= { s, b };
    }
  }
  assert.ok(Math.abs(steals / N - 0.2) < 0.06, `${steals / N}`);
  const { s, b } = sample;
  assert.equal(b.loot.id, 3);
  assert.deepEqual(
    s.backpack.map((i) => i.id),
    [1, 2],
  );
  const ev = drainEvents(s);
  assert.ok(ev.some((e) => e.type === 'steal' && e.item.id === 3));
  b.hp = 1;
  run(s, 25);
  assert.ok(!s.creatures.includes(b));
  assert.deepEqual(
    s.backpack.map((i) => i.id),
    [1, 2, 3],
  );
  assert.ok(drainEvents(s).some((e) => e.type === 'recover' && e.item.id === 3));
});

test('Bandido: al recuperar respeta el límite de 16', () => {
  let found = null;
  for (let r = 1; r < 400 && !found; r++) {
    const sc = banditScenario(r * 104729);
    if (sc.b.loot) found = sc;
  }
  const { s, b } = found;
  for (let i = 10; i < 24; i++) s.backpack.push(mkItem(i)); // 2 + 14 = 16
  const oldest = s.backpack[0];
  b.hp = 1;
  run(s, 25);
  assert.equal(s.backpack.length, 16);
  assert.ok(
    s.backpack.some((i) => i.id === 3),
    'recuperado',
  );
  assert.ok(!s.backpack.includes(oldest), 'se descartó el más viejo');
});

test('Bandido: sin mochila no roba', () => {
  const s = clean(3);
  bigHp(s);
  s.hero.pathPos = 5;
  s.backpack = [];
  const b = addCreature(s, 'bandido', 5, { cd: 0.01, hp: 1000, maxHp: 1000 });
  run(s, 400);
  assert.equal(b.loot, null);
  assert.ok(!drainEvents(s).some((e) => e.type === 'steal'));
});

test('Arquero: se une a peleas en bloques adyacentes del camino y no se mueve', () => {
  const s = clean(4);
  bigHp(s);
  s.hero.pathPos = 5;
  addCreature(s, 'arana', 5, { hp: 1e6, maxHp: 1e6, cd: 100 });
  const ahead = addCreature(s, 'arquero', 6, { cd: 0.01 });
  const behind = addCreature(s, 'arquero', 4, { cd: 0.01 });
  const far = addCreature(s, 'arquero', 7, { cd: 0.01 });
  tick(s);
  const hits = hitsOn(drainEvents(s), 'hero').map((e) => e.from);
  assert.ok(hits.includes(ahead.id) && hits.includes(behind.id));
  assert.ok(!hits.includes(far.id));
  assert.equal(ahead.pathIndex, 6);
  assert.equal(s.hero.pathPos, 5);
});

test('Arquero: no dispara si no hay pelea en el bloque del héroe', () => {
  const s = clean(4);
  bigHp(s);
  s.hero.pathPos = 5;
  const a = addCreature(s, 'arquero', 6, { cd: 0.01 });
  run(s, 10);
  assert.ok(!hitsOn(drainEvents(s), 'hero').length);
  assert.ok(s.hero.pathPos > 5);
  assert.ok(a.hp > 0);
});

test('Arquero: el tope de 5 solo cuenta criaturas del bloque', () => {
  const s = clean(4);
  addCreature(s, 'arquero', 6);
  for (let i = 0; i < 5; i++) addCreature(s, 'arana', 5);
  assert.equal(s.creatures.filter((c) => c.pathIndex === 5).length, 5);
});

test('Cultista: cada 3 s cura 4 a la criatura más herida de su pelea', () => {
  const s = clean(5);
  bigHp(s);
  s.hero.pathPos = 5;
  const cult = addCreature(s, 'cultista', 5, { hp: 1000, maxHp: 1000, cd: 100 });
  const hurt = addCreature(s, 'esqueleto', 5, { hp: 500, maxHp: 1000, cd: 100 });
  const less = addCreature(s, 'esqueleto', 5, { hp: 900, maxHp: 1000, cd: 100 });
  run(s, 59);
  assert.ok(!drainEvents(s).some((e) => e.type === 'heal' && e.source === 'cultista'));
  tick(s);
  const ev = drainEvents(s).filter((e) => e.type === 'heal' && e.source === 'cultista');
  assert.equal(ev.length, 1);
  assert.equal(ev[0].to, hurt.id);
  assert.equal(ev[0].amount, 4);
  assert.equal(less.hp, 900);
  assert.ok(cult.hp === 1000);
});
