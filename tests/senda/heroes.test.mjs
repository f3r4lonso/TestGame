import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, applyAction, heroStats } from '../../games/senda/sim/index.js';
import { addEnemy, makeEnemy, invalidateDerived } from '../../games/senda/sim/cards.js';
import { startFight, onKill } from '../../games/senda/sim/combat.js';
import { onEnemyKilled } from '../../games/senda/sim/heroes.js';

function nuevo(hero = 'guardiana', seed = 7) {
  const s = createRun({ seed, hero });
  s.hand = []; // estas pruebas parten de mano y tablero vacíos (sin el arranque de la expedición)
  s.enemies = {};
  return s;
}

function pelea(s, kinds, idx = 5) {
  for (const k of kinds) addEnemy(s, idx, makeEnemy(s, k), { force: true });
  s.pos = idx;
  startFight(s);
  return s.fight;
}

function ticks(s, n) {
  for (let i = 0; i < n; i++) tick(s);
}

// Sitio de paisaje junto a la casilla `idx` del camino.
function sitioJuntoAlCamino(s, idx) {
  const p = s.map.path[idx];
  const ps = new Set(s.map.path.map((c) => c.x + ',' + c.y));
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      const x = p.x + dx;
      const y = p.y + dy;
      if ((dx || dy) && !ps.has(x + ',' + y)) return { x, y };
    }
  return null;
}

test('Firmeza sube con los golpes y topa en 10', () => {
  const s = nuevo();
  assert.equal(s.firmeza, 0);
  pelea(s, ['lobo']); // el lobo golpea en el primer tick
  ticks(s, 1);
  assert.equal(s.firmeza, 1);
  assert.equal(heroStats(s).armor, 2 + 1, 'cada carga suma 1 de armadura');

  s.firmeza = 10;
  s.hero.hp = s.hero.maxHp = 1e9;
  ticks(s, 40);
  assert.equal(s.firmeza, 10);
  assert.equal(heroStats(s).armor, 12);
});

test('Contragolpe gasta la Firmeza y hace dmg×cargas', () => {
  const s = nuevo();
  const f = pelea(s, ['esqueleto', 'sapo']);
  s.firmeza = 4;
  const objetivo = [...f.enemies].sort((a, b) => b.hp - a.hp)[0];
  const hp0 = objetivo.hp;
  const dmg = heroStats(s).dmg;
  const r = applyAction(s, { type: 'skill' });
  assert.deepEqual(r, { ok: true });
  assert.equal(objetivo.hp, hp0 - dmg * 4, 'ignora la armadura del enemigo');
  assert.equal(s.firmeza, 0);
  assert.equal(s.skill.cooldown, 200);
});

test('habilidad en recarga o fuera de combate se rechaza', () => {
  const s = nuevo();
  s.firmeza = 3;
  assert.equal(applyAction(s, { type: 'skill' }).ok, false, 'fuera de combate');
  assert.equal(s.firmeza, 3);

  pelea(s, ['sapo']);
  assert.equal(applyAction(s, { type: 'skill' }).ok, true);
  s.firmeza = 3;
  assert.equal(applyAction(s, { type: 'skill' }).ok, false, 'en recarga');
  assert.equal(s.firmeza, 3);

  const t = nuevo();
  pelea(t, ['sapo']);
  assert.equal(applyAction(t, { type: 'skill' }).ok, false, 'sin cargas de Firmeza');
});

test('la recarga baja cada tick, también fuera de combate', () => {
  const s = nuevo();
  s.skill.cooldown = 5;
  ticks(s, 3);
  assert.equal(s.skill.cooldown, 2);
  ticks(s, 10);
  assert.equal(s.skill.cooldown, 0);
});

test('3 muertes levantan un Espíritu, máximo 3', () => {
  const s = nuevo('invocador');
  const f = pelea(s, ['sapo']);
  onEnemyKilled(s);
  onEnemyKilled(s);
  assert.equal(f.allies.length, 0);
  onEnemyKilled(s);
  assert.equal(f.allies.length, 1);
  assert.deepEqual(
    { hp: f.allies[0].hp, dmg: f.allies[0].dmg, speed: f.allies[0].speed },
    { hp: 15, dmg: 3, speed: 1 },
  );
  assert.ok('a' + f.allies[0].uid in f.timers, 'el espíritu tiene temporizador');
  for (let i = 0; i < 12; i++) onEnemyKilled(s);
  assert.equal(f.allies.length, 3);

  // La Guardiana no invoca.
  const g = nuevo();
  const fg = pelea(g, ['sapo']);
  for (let i = 0; i < 6; i++) onEnemyKilled(g);
  assert.equal(fg.allies.length, 0);
});

test('las muertes reales cuentan y los Espíritus persisten entre peleas', () => {
  const s = nuevo('invocador');
  s.hero.hp = s.hero.maxHp = 1e9;
  const f = pelea(s, ['polilla', 'polilla', 'polilla']);
  for (const e of f.enemies) e.evasion = 0;
  ticks(s, 100);
  assert.equal(s.fight, null);
  assert.equal(s.spirits.length, 1, 'tres muertes → un Espíritu guardado');
  assert.equal(s.killsSinceSpirit, 0);

  s.spirits[0].hp = 7;
  const g = pelea(s, ['sapo'], 8);
  assert.equal(g.allies.length, 1);
  assert.equal(g.allies[0].hp, 7, 'conserva su vida');
});

test('Ofrenda con 2 Espíritus cura 30 %', () => {
  const s = nuevo('invocador');
  const f = pelea(s, ['sapo']);
  f.allies.push({ uid: 901, hp: 15, maxHp: 15, dmg: 3, speed: 1, armor: 0 });
  f.allies.push({ uid: 902, hp: 15, maxHp: 15, dmg: 3, speed: 1, armor: 0 });
  f.timers.a901 = 1;
  f.timers.a902 = 1;
  s.hero.hp = 10;
  assert.deepEqual(applyAction(s, { type: 'skill' }), { ok: true });
  assert.equal(s.hero.hp, 10 + 0.3 * 90);
  assert.equal(f.allies.length, 0);
  assert.ok(!('a901' in f.timers));
  assert.equal(s.skill.cooldown, 250);
});

test('Ofrenda sin Espíritus se rechaza y no gasta recarga', () => {
  const s = nuevo('invocador');
  pelea(s, ['sapo']);
  assert.equal(applyAction(s, { type: 'skill' }).ok, false);
  assert.equal(s.skill.cooldown, 0);
});

test('cada Lago cura su regeneración al empezar una vuelta', () => {
  const run = (conLago) => {
    const s = nuevo();
    if (conLago) {
      const p = sitioJuntoAlCamino(s, 3);
      s.board[p.x + ',' + p.y] = { card: 'lago', x: p.x, y: p.y, placedDay: 1 }; invalidateDerived(s);
    }
    s.lap = 2; // al cruzar la hoguera pasa a 3: regen = 0,01 × 3 = 3 %
    s.hero.hp = 50;
    const n = s.map.path.length;
    s.pos = n - 1;
    s.step = 4;
    tick(s);
    assert.equal(s.pos, 0);
    return s.hero.hp;
  };
  assert.equal(run(false), 50 + 24); // 20 % de 120
  assert.equal(run(true), 50 + 24 + Math.round(0.03 * 120));
});

test('la Campana dobla las cartas soltadas y los recursos', () => {
  const s = nuevo();
  onKill(s, makeEnemy(s, 'lobo', { elite: true }), { doubleLoot: true });
  assert.equal(s.hand.length, 2, 'élite: carta garantizada × 2');
  assert.equal(s.resources, 8);
  const t = nuevo();
  onKill(t, makeEnemy(t, 'lobo', { elite: true }));
  assert.equal(t.hand.length, 1);
});

test('el Faro reduce de verdad el daño que recibe el héroe', () => {
  const golpe = (conFaro) => {
    const s = nuevo();
    if (conFaro) {
      const p = sitioJuntoAlCamino(s, 5);
      s.board[p.x + ',' + p.y] = { card: 'faro', x: p.x, y: p.y, placedDay: 1 }; invalidateDerived(s);
    }
    pelea(s, ['espectro']);
    const hp0 = s.hero.hp;
    for (let i = 0; i < 40 && s.hero.hp === hp0; i++) tick(s);
    return hp0 - s.hero.hp;
  };
  const sin = golpe(false);
  const con = golpe(true);
  assert.ok(sin > 0 && con > 0);
  assert.ok(con < sin, `con Faro ${con} < sin Faro ${sin}`);
});
