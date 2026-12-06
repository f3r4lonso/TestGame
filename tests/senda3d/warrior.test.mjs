import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tick,
  applyAction,
  heroStats,
  drainEvents,
  TRAITS,
  TRAIT_IDS,
  xpForNext,
} from '../../games/senda3d/sim/index.js';
import { gainXp } from '../../games/senda3d/sim/hero.js';
import { clean, bigHp, run, addCreature, cellAt } from './helpers.mjs';

const near = (a, b) => Math.abs(a - b) < 1e-9;
const BIG = { hp: 1e6, maxHp: 1e6, cd: 1e6 };

test('hay 8 rasgos', () => {
  assert.deepEqual(
    [...TRAIT_IDS].sort(),
    ['aliento', 'carga', 'contra', 'furia', 'giratorio', 'grito', 'piel', 'sed'].sort(),
  );
  for (const id of TRAIT_IDS) assert.ok(TRAITS[id].name && TRAITS[id].text);
});

test('XP: 20, 35, 50… y +5 vida máx./actual por nivel', () => {
  assert.equal(xpForNext(1), 20);
  assert.equal(xpForNext(2), 35);
  assert.equal(xpForNext(3), 50);
  const s = clean(1);
  gainXp(s, 19);
  assert.equal(s.hero.level, 1);
  assert.equal(s.pendingTraits, null);
  gainXp(s, 1);
  assert.equal(s.hero.level, 2);
  assert.equal(s.hero.xp, 0);
  assert.equal(heroStats(s).maxHp, 105);
  assert.equal(s.hero.hp, 105, '+5 también a la vida actual');
});

test('subir de nivel suma +5 a la vida actual', () => {
  const s = clean(1);
  s.hero.hp = 40;
  gainXp(s, 20);
  assert.equal(s.hero.hp, 45);
  assert.equal(heroStats(s).maxHp, 105);
});

test('oferta de 3 rasgos distintos; tick bloqueado; acción trait', () => {
  const s = clean(2);
  gainXp(s, 20);
  const ev = drainEvents(s);
  assert.ok(ev.some((e) => e.type === 'levelUp' && e.level === 2));
  const offer = ev.find((e) => e.type === 'traitOffer');
  assert.equal(offer.ids.length, 3);
  assert.equal(new Set(offer.ids).size, 3);
  for (const id of offer.ids) assert.ok(TRAIT_IDS.includes(id));
  assert.deepEqual(s.pendingTraits, offer.ids);
  // tick no avanza
  const before = JSON.stringify(s);
  run(s, 50);
  assert.equal(JSON.stringify(s), before);
  // rechazos
  const outside = TRAIT_IDS.find((id) => !offer.ids.includes(id));
  assert.equal(applyAction(s, { type: 'trait', id: outside }).ok, false);
  assert.equal(applyAction(s, { type: 'trait', id: 'nada' }).ok, false);
  assert.deepEqual(s.pendingTraits, offer.ids);
  // elegir
  assert.deepEqual(applyAction(s, { type: 'trait', id: offer.ids[1] }), { ok: true });
  assert.equal(s.pendingTraits, null);
  assert.deepEqual(s.hero.traits, [offer.ids[1]]);
  assert.ok(drainEvents(s).some((e) => e.type === 'traitPicked' && e.id === offer.ids[1]));
  tick(s);
  assert.equal(s.tick, 1);
  // sin oferta, la acción se rechaza
  assert.equal(applyAction(s, { type: 'trait', id: offer.ids[0] }).ok, false);
});

test('los rasgos elegidos no se vuelven a ofrecer; con menos de 3 se ofrecen los que quedan', () => {
  const s = clean(3);
  const seen = [];
  for (let lvl = 2; lvl <= 8; lvl++) {
    gainXp(s, xpForNext(lvl - 1));
    const offer = s.pendingTraits;
    assert.ok(offer, `nivel ${lvl}`);
    assert.equal(offer.length, Math.min(3, 8 - seen.length));
    for (const id of offer) assert.ok(!seen.includes(id));
    seen.push(offer[0]);
    assert.deepEqual(applyAction(s, { type: 'trait', id: offer[0] }), { ok: true });
  }
  assert.equal(seen.length, 7);
  gainXp(s, xpForNext(8));
  assert.equal(s.pendingTraits.length, 1, 'queda 1');
  applyAction(s, { type: 'trait', id: s.pendingTraits[0] });
  assert.equal(new Set(s.hero.traits).size, 8);
  const hp = heroStats(s).maxHp;
  gainXp(s, xpForNext(9));
  assert.equal(s.pendingTraits, null, 'sin rasgos: solo +5 vida');
  assert.equal(heroStats(s).maxHp, hp + 5);
  tick(s);
  assert.equal(s.tick, 1);
});

test('la oferta es determinista con la semilla', () => {
  const a = clean(7);
  const b = clean(7);
  gainXp(a, 20);
  gainXp(b, 20);
  assert.deepEqual(a.pendingTraits, b.pendingTraits);
});

test('varios niveles de golpe encolan ofertas', () => {
  const s = clean(4);
  gainXp(s, 20 + 35);
  assert.equal(s.hero.level, 3);
  const first = s.pendingTraits;
  applyAction(s, { type: 'trait', id: first[0] });
  assert.ok(s.pendingTraits, 'segunda oferta');
  assert.ok(!s.pendingTraits.includes(first[0]));
});

// --- Rasgos ---

function fight(traits, kind = 'arana', extra = {}, n = 1) {
  const s = clean(5);
  bigHp(s);
  s.hero.traits = [...traits];
  s.hero.pathPos = 5;
  const cs = [];
  for (let i = 0; i < n; i++) cs.push(addCreature(s, kind, 5, { ...BIG, ...extra }));
  return { s, cs };
}

test('Golpe giratorio: cada 4.º golpe daña a todas las criaturas de la pelea', () => {
  const { s, cs } = fight(['giratorio'], 'arana', {}, 3);
  run(s, 61); // golpes en 1, 21, 41, 61
  const lost = cs.map((c) => 1e6 - c.hp);
  assert.deepEqual(
    lost.sort((a, b) => a - b),
    [8, 8, 32],
  );
  const { s: s2, cs: cs2 } = fight([], 'arana', {}, 3);
  run(s2, 61);
  assert.deepEqual(
    cs2.map((c) => 1e6 - c.hp).sort((a, b) => a - b),
    [0, 0, 32],
  );
});

test('Piel de hierro: +2 armadura', () => {
  const s = clean(1);
  assert.equal(heroStats(s).armor, 0);
  s.hero.traits = ['piel'];
  assert.equal(heroStats(s).armor, 2);
});

test('Sed de sangre: recupera el 10 % del daño que hace', () => {
  const { s } = fight(['sed']);
  s.equipment.escudo = null; // vida normal
  s.hero.hp = 50;
  tick(s);
  assert.ok(near(s.hero.hp, 50.8), `${s.hero.hp}`);
  assert.ok(drainEvents(s).some((e) => e.type === 'heal' && e.source === 'sed'));
});

test('Grito de guerra: −20 % daño de criaturas durante 4 s al empezar la pelea', () => {
  const { s, cs } = fight(['grito'], 'esqueleto', { cd: 0.01 });
  tick(s);
  let hits = drainEvents(s).filter((e) => e.type === 'hit' && e.to === 'hero');
  assert.ok(near(hits[0].amount, 4));
  cs[0].cd = 0.01;
  run(s, 80);
  drainEvents(s);
  cs[0].cd = 0.01;
  tick(s);
  hits = drainEvents(s).filter((e) => e.type === 'hit' && e.to === 'hero');
  assert.ok(near(hits[0].amount, 5), 'pasados 4 s vuelve a 5');
});

test('Furia: +30 % daño con vida < 40 %', () => {
  const heroHit = (hpFrac, traits) => {
    const { s } = fight(traits);
    s.equipment.escudo = null;
    s.hero.hp = 100 * hpFrac;
    tick(s);
    return drainEvents(s).find((e) => e.type === 'hit' && e.from === 'hero').amount;
  };
  assert.ok(near(heroHit(0.39, ['furia']), 10.4));
  assert.ok(near(heroHit(0.5, ['furia']), 8));
  assert.ok(near(heroHit(0.39, []), 8));
});

test('Contraataque: 15 % de devolver el golpe (mismo daño, ignora armadura)', () => {
  const { s, cs } = fight(['contra'], 'esqueleto', { cd: 0.01, aps: 50, armor: 10 });
  s.equipment.escudo = null;
  s.hero.hp = 1e9;
  s.hero.attackCd = 1e9; // el héroe no ataca: solo cuentan los contraataques
  let counters = 0;
  let received = 0;
  for (let i = 0; i < 2000; i++) {
    tick(s);
    s.hero.hp = 1e9;
    for (const e of drainEvents(s)) {
      if (e.type === 'hit' && e.to === 'hero') received++;
      if (e.type === 'hit' && e.from === 'hero') {
        counters++;
        assert.equal(e.counter, true);
        assert.equal(e.amount, 5, 'mismo daño que recibió; la armadura 10 no cuenta');
      }
    }
    cs[0].hp = 1e6;
  }
  assert.ok(received > 1500);
  assert.ok(Math.abs(counters / received - 0.15) < 0.04, `${counters / received}`);
});

test('Segundo aliento: 1 vez por vuelta, al bajar del 20 %, recupera el 30 % de la vida máx.', () => {
  const { s } = fight(['aliento'], 'esqueleto', { cd: 0.01 });
  s.equipment.escudo = null;
  s.hero.hp = 25; // el golpe de 5 la deja en 20 (no <20)
  tick(s);
  assert.equal(s.hero.hp, 20);
  s.creatures[0].cd = 0.01;
  tick(s);
  assert.equal(s.hero.hp, 15 + 30);
  assert.ok(drainEvents(s).some((e) => e.type === 'heal' && e.source === 'aliento'));
  // no se repite en la misma vuelta
  s.hero.hp = 20;
  s.creatures[0].cd = 0.01;
  tick(s);
  assert.equal(s.hero.hp, 15);
  // al cambiar de vuelta vuelve a estar disponible
  s.lap = 2;
  s.hero.hp = 20;
  s.creatures[0].cd = 0.01;
  tick(s);
  assert.equal(s.hero.hp, 15 + 30);
});

test('Carga: el primer golpe de cada pelea hace el doble', () => {
  const { s, cs } = fight(['carga']);
  s.equipment.escudo = null;
  s.hero.hp = 100;
  cs[0].cd = 1e6;
  run(s, 21);
  const hits = drainEvents(s).filter((e) => e.type === 'hit' && e.from === 'hero');
  assert.deepEqual(
    hits.map((h) => h.amount),
    [16, 8],
  );
  // nueva pelea: otra vez doble
  s.creatures = [];
  tick(s);
  const again = addCreature(s, 'arana', 5, { ...BIG });
  s.hero.pathPos = 5;
  s.hero.attackCd = 0;
  drainEvents(s);
  tick(s);
  tick(s);
  const h2 = drainEvents(s).find((e) => e.type === 'hit' && e.from === 'hero');
  assert.equal(h2.amount, 16);
  assert.ok(again.hp < 1e6);
  assert.ok(cellAt(s, 5));
});
