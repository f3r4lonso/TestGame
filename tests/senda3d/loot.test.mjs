import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun,
  tick,
  applyAction,
  heroStats,
  drainEvents,
  SLOTS,
  CARD_IDS,
  HAND_MAX,
  CREATURES,
} from '../../games/senda3d/sim/index.js';
import { rollItem, giveItem, giveCard } from '../../games/senda3d/sim/loot.js';
import { onKill } from '../../games/senda3d/sim/combat.js';
import { clean, tank, runAuto, addCreature } from './helpers.mjs';

test('hay 8 huecos', () => {
  assert.deepEqual(
    [...SLOTS].sort(),
    ['amuleto', 'anillo', 'armadura', 'arma', 'botas', 'casco', 'escudo', 'guantes'].sort(),
  );
});

test('rareza 70/25/5 y número de propiedades', () => {
  const s = clean(1);
  const count = { comun: 0, rara: 0, epica: 0 };
  const N = 6000;
  for (let i = 0; i < N; i++) {
    const it = rollItem(s);
    count[it.rarity]++;
    assert.equal(it.props.length, { comun: 1, rara: 2, epica: 3 }[it.rarity]);
    assert.equal(new Set(it.props.map((p) => p.stat)).size, it.props.length);
    assert.ok(it.name.length > 3);
    assert.ok(SLOTS.includes(it.slot));
  }
  assert.ok(Math.abs(count.comun / N - 0.7) < 0.04);
  assert.ok(Math.abs(count.rara / N - 0.25) < 0.04);
  assert.ok(Math.abs(count.epica / N - 0.05) < 0.02);
});

test('magnitudes por nivel y propiedad principal garantizada', () => {
  const s = clean(2);
  s.lap = 5;
  const expected = { damage: 6, maxHp: 25, armor: 3, attackSpeed: 0.2, regen: 1 };
  const main = {
    arma: ['damage'],
    escudo: ['armor'],
    casco: ['maxHp', 'armor'],
    armadura: ['maxHp', 'armor'],
    guantes: ['attackSpeed'],
    botas: ['maxHp'],
  };
  for (let i = 0; i < 1500; i++) {
    const it = rollItem(s);
    assert.equal(it.level, 5);
    for (const p of it.props) assert.ok(Math.abs(p.value - expected[p.stat]) < 1e-9);
    if (main[it.slot]) assert.ok(main[it.slot].includes(it.props[0].stat), `${it.slot}`);
  }
  s.lap = 3;
  assert.equal(rollItem(s).level, 3);
  for (let i = 0; i < 300; i++) {
    const it = rollItem(s);
    for (const p of it.props) if (p.stat === 'armor') assert.equal(p.value, 2);
  }
});

test('nombres en español por hueco y rareza', () => {
  const s = clean(3);
  const names = new Set();
  for (let i = 0; i < 400; i++) names.add(`${rollItem(s).slot}|${rollItem(s).name}`);
  assert.ok(names.size >= 8);
});

test('botín por criatura: carta 45 % e ítem según su tabla', () => {
  const N = 4000;
  for (const kind of Object.keys(CREATURES)) {
    const s = clean(4);
    let cards = 0;
    let items = 0;
    for (let i = 0; i < N; i++) {
      s.hand = [];
      s.backpack = [];
      onKill(s, { id: 1, kind, pathIndex: 3 });
      const ev = drainEvents(s);
      cards += ev.filter((e) => e.type === 'card').length;
      items += ev.filter((e) => e.type === 'loot').length;
    }
    assert.ok(Math.abs(cards / N - 0.45) < 0.04, `${kind} cartas ${cards / N}`);
    assert.ok(Math.abs(items / N - CREATURES[kind].itemDrop) < 0.04, `${kind} ítems ${items / N}`);
  }
});

test('las cartas ganadas son una de las 19; las especiales pesan la mitad', () => {
  assert.equal(CARD_IDS.length, 19);
  const s = clean(4);
  const seen = {};
  const N = 36000;
  for (let i = 0; i < N; i++) {
    s.hand = [];
    giveCard(s);
    seen[s.hand[0]] = (seen[s.hand[0]] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(seen).sort(), [...CARD_IDS].sort());
  const special = (seen.tormenta + seen.hoguera2) / 2;
  const normal =
    CARD_IDS.filter((c) => c !== 'tormenta' && c !== 'hoguera2').reduce((a, c) => a + seen[c], 0) /
    17;
  assert.ok(Math.abs(special / normal - 0.5) < 0.1, `${special / normal}`);
});

test('mano máxima 8: se descarta la más vieja', () => {
  assert.equal(HAND_MAX, 8);
  const s = clean(5);
  s.hand = ['pradera', 'nido', 'nido', 'nido', 'nido', 'nido', 'nido', 'montana'];
  giveCard(s, 'bosque');
  assert.equal(s.hand.length, 8);
  assert.equal(s.hand[0], 'nido');
  assert.equal(s.hand[7], 'bosque');
  assert.equal(s.hand[6], 'montana');
});

test('mochila de 16: se descarta el ítem más viejo', () => {
  const s = clean(6);
  const first = rollItem(s);
  giveItem(s, first);
  for (let i = 0; i < 15; i++) giveItem(s, rollItem(s));
  assert.equal(s.backpack.length, 16);
  assert.equal(s.backpack[0], first);
  const extra = rollItem(s);
  giveItem(s, extra);
  assert.equal(s.backpack.length, 16);
  assert.ok(!s.backpack.includes(first));
  assert.equal(s.backpack[15], extra);
});

test('equipar intercambia con el equipado y desequipar vuelve a la mochila', () => {
  const s = clean(7);
  const a = { ...rollItem(s), slot: 'arma' };
  const b = { ...rollItem(s), slot: 'arma' };
  s.backpack = [a, b];
  assert.deepEqual(applyAction(s, { type: 'equip', item: 0 }), { ok: true });
  assert.equal(s.equipment.arma, a);
  assert.deepEqual(s.backpack, [b]);
  assert.deepEqual(applyAction(s, { type: 'equip', item: 0 }), { ok: true });
  assert.equal(s.equipment.arma, b);
  assert.deepEqual(s.backpack, [a]);
  assert.equal(applyAction(s, { type: 'equip', item: 5 }).ok, false);
  assert.deepEqual(applyAction(s, { type: 'unequip', slot: 'arma' }), { ok: true });
  assert.equal(s.equipment.arma, null);
  assert.deepEqual(s.backpack, [a, b]);
  assert.equal(applyAction(s, { type: 'unequip', slot: 'arma' }).ok, false);
  assert.equal(applyAction(s, { type: 'unequip', slot: 'nada' }).ok, false);
});

test('heroStats incluye el equipo', () => {
  const s = clean(8);
  const base = heroStats(s);
  assert.equal(base.damage, 8);
  assert.equal(base.maxHp, 100);
  assert.equal(base.armor, 0);
  assert.equal(base.attacksPerSecond, 1);
  assert.equal(base.moveSpeed, 1.25);
  s.backpack = [
    {
      id: 1,
      slot: 'arma',
      props: [
        { stat: 'damage', value: 4 },
        { stat: 'attackSpeed', value: 0.08 },
      ],
    },
    {
      id: 2,
      slot: 'botas',
      props: [
        { stat: 'maxHp', value: 15 },
        { stat: 'regen', value: 0.4 },
      ],
    },
    { id: 3, slot: 'escudo', props: [{ stat: 'armor', value: 2 }] },
  ];
  applyAction(s, { type: 'equip', item: 0 });
  applyAction(s, { type: 'equip', item: 0 });
  applyAction(s, { type: 'equip', item: 0 });
  const st = heroStats(s);
  assert.equal(st.damage, 12);
  assert.equal(st.maxHp, 115);
  assert.equal(st.armor, 2);
  assert.ok(Math.abs(st.attacksPerSecond - 1.08) < 1e-9);
  assert.ok(Math.abs(st.regen - 0.4) < 1e-9);
});

test('matar criaturas suelta botín en la partida real', () => {
  const s = createRun({ seed: 11 });
  tank(s);
  s.creatures = [];
  for (let i = 0; i < 80; i++) addCreature(s, 'arana', 3 + (i % 16));
  s.creatures.forEach((c) => (c.hp = 1));
  runAuto(s, 8000);
  assert.ok(s.stats.kills >= 70);
  assert.ok(s.backpack.length > 5);
  assert.ok(s.hand.length > 4);
  assert.ok(tick);
});
