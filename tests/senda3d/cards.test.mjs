import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  validCells,
  heroStats,
  drainEvents,
  tick,
  CARDS,
  CARD_IDS,
} from '../../games/senda3d/sim/index.js';
import { startDay } from '../../games/senda3d/sim/run.js';
import { spawnCreature } from '../../games/senda3d/sim/combat.js';
import {
  clean,
  run,
  cellAt,
  addCreature,
  adjacentFree,
  findShape,
  put,
  isFree,
  touches8,
} from './helpers.mjs';

const key = (c) => `${c.x},${c.y}`;
const CAMINO = ['nido', 'cementerio', 'guarida', 'pantano', 'campamento', 'cripta', 'altar'];
const JUNTO = ['torre', 'posada', 'santuario', 'faro'];
const PAISAJE = ['montana', 'pradera', 'bosque', 'lago', 'desierto', 'ruinas'];

const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function setHand(s, ...cards) {
  s.hand = [...cards];
}

function tryPlace(s, card, x, y) {
  setHand(s, card, 'montana');
  const before = JSON.stringify(s.tiles);
  const r = applyAction(s, { type: 'place', card: 0, x, y });
  if (!r.ok) {
    assert.ok(r.error);
    assert.deepEqual(s.hand, [card, 'montana'], 'la mano no cambia');
    assert.equal(JSON.stringify(s.tiles), before);
  }
  return r.ok;
}

test('hay 19 cartas con tipo y texto', () => {
  assert.equal(CARD_IDS.length, 19);
  for (const id of [...CAMINO, ...JUNTO, ...PAISAJE, 'tormenta', 'hoguera2']) {
    assert.ok(CARDS[id], id);
    assert.ok(CARDS[id].name && CARDS[id].text && CARDS[id].type, id);
  }
  assert.deepEqual([...new Set(CARD_IDS.map((id) => CARDS[id].type))].sort(), [
    'camino',
    'especial',
    'junto',
    'paisaje',
  ]);
});

test('camino (7): bloque de camino libre, no la hoguera', () => {
  for (const card of CAMINO) {
    const s = clean(1);
    setHand(s, card);
    const cells = validCells(s, 0);
    assert.equal(cells.length, s.map.path.length - 1, card);
    assert.ok(!cells.some((c) => key(c) === key(cellAt(s, 0))), card);
    assert.equal(tryPlace(s, card, cellAt(s, 0).x, cellAt(s, 0).y), false, `${card} en hoguera`);
    const far = findShape(s, [[0, 0]])[0];
    assert.equal(tryPlace(s, card, far.x, far.y), false, `${card} fuera del camino`);
    assert.equal(tryPlace(s, card, -1, 3), false);
    assert.equal(tryPlace(s, card, cellAt(s, 6).x, cellAt(s, 6).y), true, card);
    assert.equal(tryPlace(s, card, cellAt(s, 6).x, cellAt(s, 6).y), false, `${card} ocupado`);
  }
});

test('junto al camino (4): bloque libre no-camino que toca el camino (8 vecinos)', () => {
  for (const card of JUNTO) {
    const s = clean(2);
    setHand(s, card);
    const path = new Set(s.map.path.map(key));
    const cells = validCells(s, 0);
    assert.ok(cells.length > 20, card);
    for (const c of cells) {
      assert.ok(!path.has(key(c)));
      assert.ok(s.map.path.some((p) => touches8(p, c)));
    }
    // inválidos: sobre el camino, lejos del camino, ocupado
    assert.equal(tryPlace(s, card, cellAt(s, 4).x, cellAt(s, 4).y), false, `${card} sobre camino`);
    const farCell = farFromPath(s);
    assert.equal(tryPlace(s, card, farCell.x, farCell.y), false, `${card} lejos`);
    const ok = adjacentFree(s, 7);
    assert.equal(tryPlace(s, card, ok.x, ok.y), true, card);
    assert.equal(tryPlace(s, card, ok.x, ok.y), false, `${card} ocupado`);
  }
});

function farFromPath(s) {
  for (let y = 0; y < s.map.height; y++)
    for (let x = 0; x < s.map.width; x++)
      if (isFree(s, x, y) && !s.map.path.some((p) => touches8(p, { x, y }))) return { x, y };
  throw new Error('no hay bloque lejano');
}

test('paisaje (6): cualquier bloque libre que no sea camino', () => {
  for (const card of PAISAJE) {
    const s = clean(3);
    setHand(s, card);
    const cells = validCells(s, 0);
    const total = s.map.width * s.map.height - s.map.path.length;
    assert.equal(cells.length, total, card);
    assert.equal(tryPlace(s, card, cellAt(s, 4).x, cellAt(s, 4).y), false, `${card} sobre camino`);
    assert.equal(tryPlace(s, card, 99, 3), false);
    const far = farFromPath(s);
    assert.equal(tryPlace(s, card, far.x, far.y), true, `${card} lejos del camino`);
    assert.equal(tryPlace(s, card, far.x, far.y), false, `${card} ocupado`);
  }
});

test('Tormenta: solo sobre una carta colocada; la destruye con sus criaturas', () => {
  const s = clean(4);
  const free = farFromPath(s);
  assert.equal(tryPlace(s, 'tormenta', free.x, free.y), false, 'sobre bloque vacío');
  assert.equal(tryPlace(s, 'tormenta', cellAt(s, 6).x, cellAt(s, 6).y), false);
  const p = cellAt(s, 6);
  put(s, 'guarida', p.x, p.y);
  addCreature(s, 'lobo', 6);
  addCreature(s, 'lobo', 6);
  const keep = addCreature(s, 'lobo', 9);
  setHand(s, 'tormenta', 'pradera');
  assert.ok(validCells(s, 0).some((c) => key(c) === key(p)));
  assert.equal(validCells(s, 0).length, 1);
  assert.deepEqual(applyAction(s, { type: 'place', card: 0, x: p.x, y: p.y }), { ok: true });
  assert.deepEqual(s.hand, ['pradera']);
  assert.equal(s.tiles.length, 0);
  assert.deepEqual(s.creatures, [keep]);
  const ev = drainEvents(s);
  assert.ok(ev.some((e) => e.type === 'tileDestroyed' && e.card === 'guarida' && e.x === p.x));
  assert.equal(ev.filter((e) => e.type === 'death').length, 2);
  // sobre paisaje también, y quita su efecto
  put(s, 'montana', free.x, free.y);
  assert.equal(heroStats(s).maxHp, 106);
  setHand(s, 'tormenta');
  applyAction(s, { type: 'place', card: 0, x: free.x, y: free.y });
  assert.equal(heroStats(s).maxHp, 100);
});

test('Hoguera del viajero: camino libre a ≥ 6 bloques de la hoguera; cura 10 % sin contar vuelta', () => {
  // En bucles pequeños (24–34 bloques) algunos mapas no tienen ningún bloque a ≥ 6: la carta
  // simplemente no se puede jugar ahí (el spec mantiene la regla).
  let playable = 0;
  let good = null;
  for (let seed = 1; seed <= 100; seed++) {
    const s = clean(seed);
    setHand(s, 'hoguera2');
    const valid = validCells(s, 0);
    if (valid.length > 0) {
      playable++;
      good ??= seed;
    }
    for (const c of valid) {
      assert.ok(cheb(c, cellAt(s, 0)) >= 6);
      assert.ok(s.map.path.some((p) => p.x === c.x && p.y === c.y));
    }
  }
  assert.ok(playable >= 75, `jugable en ${playable}/100 mapas`);
  const s = clean(good);
  const near = s.map.path.findIndex((p, i) => i > 0 && cheb(p, cellAt(s, 0)) < 6);
  assert.equal(tryPlace(s, 'hoguera2', cellAt(s, near).x, cellAt(s, near).y), false, 'cerca');
  assert.equal(tryPlace(s, 'hoguera2', cellAt(s, 0).x, cellAt(s, 0).y), false);
  setHand(s, 'hoguera2');
  const k = s.map.path.findIndex((p) => cheb(p, cellAt(s, 0)) >= 6);
  const c = cellAt(s, k);
  put(s, 'hoguera2', c.x, c.y);
  s.hero.hp = 50;
  s.hero.pathPos = k - 0.0625;
  tick(s);
  assert.equal(s.hero.hp, 60);
  assert.equal(s.lap, 1);
  assert.ok(drainEvents(s).some((e) => e.type === 'heal' && e.source === 'hoguera2'));
});

// --- Efectos periódicos ---

const count = (s, kind, idx) =>
  s.creatures.filter((c) => c.kind === kind && c.pathIndex === idx).length;

function dayRun(s, card, kind, idx) {
  const c = cellAt(s, idx);
  s.hero.pathPos = Math.floor(s.map.path.length / 2);
  put(s, card, c.x, c.y);
  const out = [];
  for (let d = 2; d <= 7; d++) {
    s.day = d;
    s.creatures = s.creatures.filter((cr) => cr.kind !== kind);
    startDay(s);
    out.push(count(s, kind, idx));
  }
  return out; // días 2..7 (placedDay = 1)
}

test('Cementerio: 1 Esqueleto cada 2 días', () => {
  const s = clean(3);
  assert.deepEqual(dayRun(s, 'cementerio', 'esqueleto', 8), [0, 1, 0, 1, 0, 1]);
  assert.ok(drainEvents(s).some((e) => e.type === 'spawn' && e.kind === 'esqueleto'));
});

test('Guarida: 2 Lobos cada 2 días', () => {
  assert.deepEqual(dayRun(clean(3), 'guarida', 'lobo', 8), [0, 2, 0, 2, 0, 2]);
});

test('Campamento bandido: 1 Bandido cada 3 días', () => {
  assert.deepEqual(dayRun(clean(3), 'campamento', 'bandido', 8), [0, 0, 1, 0, 0, 1]);
});

test('Cripta: 1 Esqueleto arquero cada 2 días', () => {
  assert.deepEqual(dayRun(clean(3), 'cripta', 'arquero', 8), [0, 1, 0, 1, 0, 1]);
});

test('Altar oscuro: 1 Cultista cada 3 días', () => {
  assert.deepEqual(dayRun(clean(3), 'altar', 'cultista', 8), [0, 0, 1, 0, 0, 1]);
});

function chance(card, kind, expected) {
  const s = clean(4);
  const c = cellAt(s, 8);
  s.hero.pathPos = 20;
  put(s, card, c.x, c.y);
  let n = 0;
  const N = 2000;
  for (let d = 2; d < N + 2; d++) {
    s.day = d;
    s.creatures = [];
    startDay(s);
    n += count(s, kind, 8);
  }
  assert.ok(Math.abs(n / N - expected) < 0.05, `${card}: ${n / N}`);
}

test('Nido: 60 % de 1 Araña cada día', () => chance('nido', 'arana', 0.6));
test('Pantano tóxico: 50 % de 1 Sapo cada día', () => chance('pantano', 'sapo', 0.5));

test('salvajes: 50 % por día, no en la hoguera ni en el bloque del héroe', () => {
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

test('el día cambia cada 300 ticks', () => {
  const s = clean(6);
  s.hero.hp = 1e6;
  s.equipment.escudo = { id: 1, slot: 'escudo', props: [{ stat: 'maxHp', value: 1e6 }] };
  run(s, 299);
  assert.equal(s.day, 1);
  run(s, 1);
  assert.equal(s.day, 2);
});

test('Ruinas: cada 3 días un ítem de nivel = vuelta en la mochila', () => {
  const s = clean(3);
  s.lap = 4;
  const c = findShape(s, [[0, 0]])[0];
  put(s, 'ruinas', c.x, c.y);
  const sizes = [];
  for (let d = 2; d <= 7; d++) {
    s.day = d;
    startDay(s);
    sizes.push(s.backpack.length);
  }
  assert.deepEqual(sizes, [0, 0, 1, 1, 1, 2]);
  assert.ok(s.backpack.every((i) => i.level === 4));
  assert.ok(drainEvents(s).some((e) => e.type === 'loot'));
});

// --- Efectos pasivos ---

test('Montaña +6 vida máx.', () => {
  const s = clean(2);
  assert.equal(heroStats(s).maxHp, 100);
  const c = findShape(s, [[0, 0]])[0];
  put(s, 'montana', c.x, c.y);
  assert.equal(heroStats(s).maxHp, 106);
});

test('Pradera +0,5 vida/s y Lago +0,3 vida/s fuera de pelea', () => {
  const s = clean(2);
  const [a, b] = findShape(s, [
    [0, 0],
    [4, 0],
  ]);
  put(s, 'pradera', a.x, a.y);
  assert.equal(heroStats(s).regenTiles, 0.5);
  put(s, 'lago', b.x, b.y);
  assert.ok(Math.abs(heroStats(s).regenTiles - 0.8) < 1e-9);
  s.hero.hp = 50;
  run(s, 20);
  assert.ok(Math.abs(s.hero.hp - 50.8) < 1e-6);
});

test('Bosque +5 % velocidad de ataque; +5 % más si toca una Pradera', () => {
  const s = clean(2);
  const [a, b, c] = findShape(s, [
    [0, 0],
    [1, 0],
    [5, 0],
  ]);
  put(s, 'bosque', a.x, a.y);
  assert.ok(Math.abs(heroStats(s).attacksPerSecond - 1.05) < 1e-9);
  put(s, 'pradera', b.x, b.y);
  assert.ok(Math.abs(heroStats(s).attacksPerSecond - 1.1) < 1e-9);
  put(s, 'bosque', c.x, c.y);
  assert.ok(Math.abs(heroStats(s).attacksPerSecond - 1.15) < 1e-9);
});

test('Desierto: criaturas a distancia ≤ 1 pierden 10 % de vida máx.; el héroe −0,2 vida/s (mín. 0)', () => {
  const s = clean(2);
  const near = addCreature(s, 'arana', 8);
  const far = addCreature(s, 'arana', 20);
  const d = adjacentFree(s, 8);
  put(s, 'desierto', d.x, d.y);
  assert.ok(Math.abs(near.maxHp - 10.8) < 1e-9, `${near.maxHp}`);
  assert.ok(Math.abs(near.hp - 10.8) < 1e-9);
  const farCell = cellAt(s, 20);
  assert.ok(Math.abs(far.maxHp - (cheb(farCell, d) <= 1 ? 10.8 : 12)) < 1e-9);
  // regeneración: nunca por debajo de 0
  assert.equal(heroStats(s).regen, 0);
  s.hero.hp = 50;
  s.creatures = [];
  run(s, 20);
  assert.equal(s.hero.hp, 50, 'no drena');
  const s2 = clean(2);
  const [p, q] = findShape(s2, [
    [0, 0],
    [4, 0],
  ]);
  put(s2, 'pradera', p.x, p.y);
  put(s2, 'desierto', q.x, q.y);
  assert.ok(Math.abs(heroStats(s2).regen - 0.3) < 1e-9);
});

test('Faro: criaturas a distancia ≤ 1 hacen −15 % daño', () => {
  const s = clean(2);
  const near = addCreature(s, 'arana', 8);
  const f = adjacentFree(s, 8);
  put(s, 'faro', f.x, f.y);
  assert.ok(Math.abs(near.damage - 2.55) < 1e-9, `${near.damage}`);
  // una criatura nueva también
  const n2 = spawnCreature(s, 'esqueleto', 8);
  assert.ok(Math.abs(n2.damage - 4.25) < 1e-9);
  const hit = clean(2);
  hit.hero.pathPos = 8;
  const c = addCreature(hit, 'arana', 8, { cd: 0.01, hp: 1e6, maxHp: 1e6 });
  const ff = adjacentFree(hit, 8);
  put(hit, 'faro', ff.x, ff.y);
  tick(hit);
  assert.ok(Math.abs(hit.hero.hp - (100 - 2.55)) < 1e-9);
  assert.ok(c.hp > 0);
});

test('Altar: criaturas en bloques de camino adyacentes +10 % vida', () => {
  const s = clean(2);
  const c = cellAt(s, 10);
  const alt = put(s, 'altar', c.x, c.y);
  const adj = spawnCreature(s, 'arana', 11);
  assert.ok(Math.abs(adj.maxHp - 13.2) < 1e-9, `${adj.maxHp}`);
  const idxFar = s.map.path.findIndex(
    (p, i) => i !== 10 && !touches8(p, c) && Math.abs(i - 10) > 2,
  );
  assert.equal(spawnCreature(s, 'arana', idxFar).maxHp, 12);
  // las ya existentes se actualizan al colocar
  const s2 = clean(2);
  const pre = addCreature(s2, 'arana', 11);
  put(s2, 'altar', c.x, c.y);
  assert.ok(Math.abs(pre.maxHp - 13.2) < 1e-9);
  assert.ok(alt);
});

test('Posada: cura 8 % al pasar junto a ella, 1 vez por vuelta', () => {
  const s = clean(2);
  const spot = adjacentFree(s, 12);
  const posada = put(s, 'posada', spot.x, spot.y);
  const touching = s.map.path
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => touches8(p, posada))
    .map(({ i }) => i);
  assert.ok(touching.length >= 1);
  s.hero.hp = 50;
  s.hero.pathPos = touching[0] - 0.0625;
  tick(s);
  assert.equal(s.hero.hp, 58);
  assert.ok(drainEvents(s).some((e) => e.type === 'heal' && e.source === 'posada'));
  s.hero.pathPos = touching[touching.length - 1] - 0.0625;
  tick(s);
  assert.equal(s.hero.hp, 58, 'ya curó en esta vuelta');
  s.lap = 2;
  s.hero.pathPos = touching[0] - 0.0625;
  tick(s);
  assert.equal(s.hero.hp, 66);
});

test('Santuario: +20 % daño durante 1 día al pasar a su lado (se refresca)', () => {
  const s = clean(2);
  const spot = adjacentFree(s, 12);
  put(s, 'santuario', spot.x, spot.y);
  const k = s.map.path.findIndex((p) => touches8(p, spot));
  s.hero.pathPos = k - 0.0625;
  tick(s);
  assert.equal(s.hero.buffTicks, 300);
  assert.ok(drainEvents(s).some((e) => e.type === 'buff' && e.source === 'santuario'));
  s.hero.pathPos = k;
  s.equipment.escudo = { id: 1, slot: 'escudo', props: [{ stat: 'maxHp', value: 1e6 }] };
  s.hero.hp = 1e6;
  const t = addCreature(s, 'arana', k, { hp: 1000, maxHp: 1000, cd: 100 });
  tick(s);
  const hit = drainEvents(s).find((e) => e.type === 'hit' && e.from === 'hero');
  assert.ok(Math.abs(hit.amount - 9.6) < 1e-9);
  assert.ok(t.hp < 1000);
  s.creatures = [];
  s.hero.buffTicks = 5;
  run(s, 3);
  assert.equal(s.hero.buffTicks, 2);
  run(s, 3);
  assert.equal(s.hero.buffTicks, 0);
});

test('mano máxima de 8: se descarta la más vieja', async () => {
  const { giveCard } = await import('../../games/senda3d/sim/loot.js');
  const s = clean(5);
  s.hand = ['nido', 'nido', 'nido', 'nido', 'nido', 'nido', 'nido', 'montana'];
  giveCard(s, 'bosque');
  assert.equal(s.hand.length, 8);
  assert.equal(s.hand[7], 'bosque');
  assert.equal(s.hand[6], 'montana');
  assert.ok(drainEvents(s).some((e) => e.type === 'discard' && e.kind === 'card'));
});
