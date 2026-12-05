import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, applyAction, heroStats, rollItem, finalScore } from '../../games/senda/sim/index.js';
import { addItem } from '../../games/senda/sim/items.js';
import { addEnemy, makeEnemy } from '../../games/senda/sim/cards.js';
import { startFight, onKill } from '../../games/senda/sim/combat.js';

const nuevo = (hero = 'guardiana', seed = 7) => createRun({ seed, hero });
const item = (id, slot, level = 1, stats = { dmg: 2 }) => ({ id, slot, level, stats });

function pelea(s, kinds, idx = 5) {
  for (const k of kinds) addEnemy(s, idx, makeEnemy(s, k), { force: true });
  s.pos = idx;
  startFight(s);
}

test('rollItem: 1–3 propiedades distintas, escala con el nivel y es determinista', () => {
  const a = nuevo();
  const b = nuevo();
  for (let i = 0; i < 200; i++) {
    const it = rollItem(a, 3);
    assert.deepEqual(it, rollItem(b, 3));
    const keys = Object.keys(it.stats);
    assert.ok(keys.length >= 1 && keys.length <= 3);
    assert.ok(['weapon', 'armor', 'shield', 'ring'].includes(it.slot));
    assert.equal(it.id, i + 1);
  }
  const s = nuevo();
  for (let i = 0; i < 50; i++) {
    const st = rollItem(s, 4).stats;
    if ('dmg' in st) assert.equal(st.dmg, 5);
    if ('maxHp' in st) assert.equal(st.maxHp, 20);
    if ('armor' in st) assert.equal(st.armor, 2);
    if ('speed' in st) assert.equal(st.speed, 0.2);
    if ('evasion' in st) assert.equal(st.evasion, 0.08);
    if ('vamp' in st) assert.equal(st.vamp, 0.08);
  }
});

test('equipar intercambia con el hueco', () => {
  const s = nuevo();
  const a = item(1, 'weapon', 1, { dmg: 3 });
  const b = item(2, 'weapon', 2, { dmg: 5 });
  const c = item(3, 'ring', 1, { maxHp: 10 });
  s.inventory.push(a, b, c);
  assert.deepEqual(applyAction(s, { type: 'equip', item: 0 }), { ok: true });
  assert.equal(s.equipment.weapon, a);
  assert.deepEqual(s.inventory, [b, c]);
  assert.equal(heroStats(s).dmg, 6 + 3);
  applyAction(s, { type: 'equip', item: 0 });
  assert.equal(s.equipment.weapon, b);
  assert.deepEqual(s.inventory, [a, c], 'el anterior vuelve al inventario');
  applyAction(s, { type: 'equip', item: 1 });
  assert.equal(s.hero.maxHp, 130, 'sube la vida máxima al equipar');
  assert.equal(s.hero.hp, 130);
  assert.equal(applyAction(s, { type: 'equip', item: 5 }).ok, false);
  assert.equal(applyAction(s, { type: 'equip', item: 'x' }).ok, false);
});

test('la evasión total del héroe topa en 30 %', () => {
  const s = nuevo();
  s.equipment.ring = item(1, 'ring', 1, { evasion: 0.5 });
  assert.equal(heroStats(s).evasion, 0.3);
});

test('inventario lleno convierte el más viejo en recursos', () => {
  const s = nuevo();
  for (let i = 0; i < 12; i++) addItem(s, item(i, 'ring', 1));
  assert.equal(s.inventory.length, 12);
  addItem(s, item(99, 'ring', 5));
  assert.equal(s.inventory.length, 12);
  assert.equal(s.inventory[0].id, 1, 'salió el más viejo');
  assert.equal(s.resources, 1);
  assert.equal(s.inventory[11].id, 99);
});

test('el botín suelta objetos reales al inventario', () => {
  const s = nuevo();
  const e = makeEnemy(s, 'polilla');
  for (let i = 0; i < 300; i++) onKill(s, e);
  assert.ok(s.inventory.length > 0);
  assert.equal(s.itemDrops, undefined);
  assert.ok(s.inventory.every((it) => it.level === s.lap && it.id > 0));
});

test('retirarse en combate se rechaza', () => {
  const s = nuevo();
  pelea(s, ['sapo']);
  assert.equal(applyAction(s, { type: 'retreat' }).ok, false);
  assert.equal(s.status, 'running');
});

test('retirada fuera de hoguera conserva 60 %, en hoguera 100 %', () => {
  const s = nuevo();
  s.resources = 101;
  s.pos = 3;
  assert.deepEqual(applyAction(s, { type: 'retreat' }), { ok: true });
  assert.equal(s.status, 'retreated');
  assert.deepEqual(finalScore(s), { kept: 60, score: 60 + 10 * s.lap });

  const c = nuevo();
  c.resources = 101;
  applyAction(c, { type: 'retreat' });
  assert.equal(finalScore(c).kept, 101);
});

test('muerte conserva 30 % y no acepta acciones', () => {
  const s = nuevo();
  s.resources = 100;
  s.lap = 4;
  s.status = 'dead';
  assert.deepEqual(finalScore(s), { kept: 30, score: 30 + 40 });
  for (const a of [{ type: 'retreat' }, { type: 'skill' }, { type: 'equip', item: 0 }, { type: 'place', card: 0, x: 0, y: 0 }]) {
    assert.equal(applyAction(s, a).ok, false);
  }
});

test('jefe derrotado suma 500 y 10 × vuelta', () => {
  const s = nuevo();
  s.resources = 99;
  s.lap = 3;
  s.status = 'won';
  assert.deepEqual(finalScore(s), { kept: 99, score: 99 + 500 + 30 });
});

test('finalScore con la expedición en curso devuelve null', () => {
  assert.equal(finalScore(nuevo()), null);
});

test('Contragolpe que mata al último enemigo cierra la pelea al instante', () => {
  const s = nuevo();
  pelea(s, ['polilla']);
  s.firmeza = 5;
  s.fight.enemies[0].evasion = 0;
  assert.deepEqual(applyAction(s, { type: 'skill' }), { ok: true });
  assert.equal(s.fight, null);
  assert.equal(s.status, 'running');
});
