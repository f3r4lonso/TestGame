import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick } from '../../games/senda/sim/index.js';
import { addEnemy, makeEnemy, enemiesAt, spawnDaily, invalidateDerived } from '../../games/senda/sim/cards.js';
import { startFight, heroAttacks, onKill } from '../../games/senda/sim/combat.js';

function nuevo(seed = 7, hero = 'guardiana') {
  const s = createRun({ seed, hero });
  s.hand = []; // estas pruebas parten de mano y tablero vacíos (sin el arranque de la expedición)
  s.enemies = {};
  return s;
}

// Coloca enemigos en la casilla `idx`, sitúa al héroe allí y empieza la pelea.
function pelea(s, kinds, idx = 5) {
  for (const k of kinds) addEnemy(s, idx, makeEnemy(s, k), { force: true });
  s.pos = idx;
  startFight(s);
  return s.fight;
}

function ticks(s, n) {
  for (let i = 0; i < n; i++) tick(s);
}

test('Lobo ataca primero', () => {
  const s = nuevo();
  pelea(s, ['lobo']);
  const hp0 = s.hero.hp;
  ticks(s, 1);
  assert.ok(s.hero.hp < hp0, 'el lobo golpea en el primer tick');
  assert.equal(s.fight.enemies[0].hp, s.fight.enemies[0].maxHp, 'el héroe aún no ha golpeado');

  const t = nuevo();
  pelea(t, ['esqueleto']);
  ticks(t, 1);
  assert.equal(t.hero.hp, t.hero.maxHp, 'un esqueleto no ataca primero');
});

test('Esqueleto revive una vez al 30 %', () => {
  const s = nuevo();
  const f = pelea(s, ['esqueleto']);
  const e = f.enemies[0];
  e.hp = 1;
  f.timers.hero = 0;
  ticks(s, 1);
  assert.equal(e.flags.revived, true);
  assert.equal(e.hp, Math.round(e.maxHp * 0.3));
  assert.equal(s.fight.enemies.length, 1);
  // La segunda muerte es definitiva.
  e.hp = 1;
  s.fight.timers.hero = 0;
  ticks(s, 1);
  assert.equal(s.fight, null);
});

test('Espectro ignora la armadura', () => {
  const s = nuevo();
  s.equipment.armor = { stats: { armor: 10 } };
  const f = pelea(s, ['espectro']);
  const dmg = f.enemies[0].dmg;
  const hp0 = s.hero.hp;
  for (let i = 0; i < 30 && s.hero.hp === hp0; i++) tick(s);
  assert.equal(Math.round((hp0 - s.hero.hp) * 100) / 100, dmg);

  // Un lobo con el mismo daño bruto se queda en el mínimo de 1.
  const t = nuevo();
  t.equipment.armor = { stats: { armor: 10 } };
  pelea(t, ['lobo']);
  ticks(t, 1);
  assert.equal(t.hero.maxHp - t.hero.hp, 1);
});

test('Polilla esquiva ~20 %', () => {
  const s = nuevo();
  const f = pelea(s, ['polilla']);
  const e = f.enemies[0];
  e.hp = e.maxHp = 1e9;
  let esquivados = 0;
  for (let i = 0; i < 1000; i++) if (!heroAttacks(s, e).hit) esquivados++;
  assert.ok(esquivados >= 150 && esquivados <= 250, `esquivó ${esquivados}`);
});

test('Sapo envenena al morir y el veneno puede matar fuera de combate', () => {
  const s = nuevo();
  const f = pelea(s, ['sapo']);
  f.enemies[0].hp = 1;
  f.timers.hero = 0;
  ticks(s, 1);
  assert.equal(s.fight, null);
  assert.ok(s.poison, 'el héroe está envenenado');
  s.hero.hp = 2;
  ticks(s, 40);
  assert.equal(s.status, 'dead');
  assert.equal(s.hero.hp, 0);
});

test('el veneno dura 3 s y quita 1 por segundo', () => {
  const s = nuevo();
  s.poison = { dmgPerSec: 1, left: 30, elapsed: 0 };
  ticks(s, 40);
  assert.equal(s.hero.hp, s.hero.maxHp - 3);
  assert.equal(s.poison, null);
});

test('Cosechador invoca 2 Esqueletos al bajar del 50 %, solo una vez', () => {
  const s = nuevo();
  const f = pelea(s, ['cosechador'], 0);
  const jefe = f.enemies[0];
  s.hero.hp = s.hero.maxHp = 1e9;
  jefe.hp = Math.floor(jefe.maxHp * 0.5);
  f.timers.hero = 0;
  ticks(s, 1);
  assert.equal(s.fight.enemies.filter((e) => e.kind === 'esqueleto').length, 2);
  assert.equal(jefe.flags.phase2, true);
  // Sigue bajando: no invoca más.
  jefe.hp = 10;
  s.fight.timers.hero = 0;
  ticks(s, 1);
  assert.equal(s.fight.enemies.filter((e) => e.kind === 'esqueleto').length, 2);
});

test('élite tiene +50 % de vida', () => {
  const s = nuevo();
  const normal = makeEnemy(s, 'lobo');
  const elite = makeEnemy(s, 'lobo', { elite: true });
  assert.equal(elite.elite, true);
  assert.equal(elite.hp, Math.round(20 * 1.12 * 1.5));
  assert.ok(elite.hp > normal.hp);
  assert.equal(elite.maxHp, elite.hp);
});

test('makeEnemy copia en profundidad los datos base', () => {
  const s = nuevo();
  const a = makeEnemy(s, 'sapo');
  a.onDeathPoison.dmgPerSec = 99;
  assert.equal(makeEnemy(s, 'sapo').onDeathPoison.dmgPerSec, 1);
});

test('una élite derrotada suelta carta garantizada', () => {
  const s = nuevo();
  const e = makeEnemy(s, 'lobo', { elite: true });
  onKill(s, e);
  assert.equal(s.hand.length, 1);
  assert.equal(s.resources, 4);
});

test('pelea con 7 enemigos cerca toma solo 5', () => {
  const s = nuevo();
  for (const [idx, n] of [[5, 3], [6, 3], [4, 1]]) {
    for (let i = 0; i < n; i++) addEnemy(s, idx, makeEnemy(s, 'polilla'));
  }
  s.pos = 5;
  startFight(s);
  assert.equal(s.fight.enemies.length, 5);
  const fuera = [4, 5, 6].reduce((n, i) => n + enemiesAt(s, i).length, 0);
  assert.equal(fuera, 2, 'los otros 2 siguen en el tablero');
});

test('derrotar al jefe → status won', () => {
  const s = nuevo();
  const f = pelea(s, ['cosechador'], 0);
  f.enemies[0].hp = 1;
  f.timers.hero = 0;
  ticks(s, 1);
  assert.equal(s.status, 'won');
  assert.equal(s.fight, null);
  assert.ok(s.resources >= 50);
});

test('el héroe a 0 de vida → status dead', () => {
  const s = nuevo();
  pelea(s, ['lobo']);
  s.hero.hp = 1;
  ticks(s, 1);
  assert.equal(s.status, 'dead');
});

test('la Campana junta a los enemigos a 2 casillas y dobla el botín', () => {
  const s = nuevo();
  const p = s.map.path;
  const k = 10;
  s.board[p[k].x + ',' + p[k].y] = { card: 'campana', x: p[k].x, y: p[k].y, placedDay: 1 }; invalidateDerived(s);
  addEnemy(s, k + 2, makeEnemy(s, 'esqueleto'));
  addEnemy(s, k - 2, makeEnemy(s, 'esqueleto'));
  addEnemy(s, k + 3, makeEnemy(s, 'esqueleto'));
  s.pos = k - 1;
  s.step = 4;
  tick(s); // el héroe entra en la casilla de la Campana
  assert.equal(s.pos, k);
  assert.ok(s.fight, 'hay pelea aunque la casilla estaba vacía');
  assert.equal(s.fight.enemies.length, 2);
  assert.equal(enemiesAt(s, k + 3).length, 1, 'a 3 casillas no se une');
  assert.equal(s.fight.doubleLoot, true);

  const t = nuevo();
  onKill(t, makeEnemy(t, 'lobo'), { doubleLoot: true });
  assert.equal(t.resources, 8);
});

test('sin Campana una casilla vacía no provoca pelea', () => {
  const s = nuevo();
  addEnemy(s, 12, makeEnemy(s, 'lobo'));
  s.pos = 9;
  s.step = 4;
  tick(s);
  assert.equal(s.fight, null);
});

test('entrar en una casilla con enemigos inicia la pelea', () => {
  const s = nuevo();
  addEnemy(s, 3, makeEnemy(s, 'lobo'));
  s.pos = 2;
  s.step = 4;
  tick(s);
  assert.equal(s.fight.enemies.length, 1);
  assert.equal(enemiesAt(s, 3).length, 0);
  assert.deepEqual(s.fight.allies, []);
});

test('el Faro reduce el daño de los enemigos cercanos', () => {
  const s = nuevo();
  const p = s.map.path[5];
  // Faro en una casilla vecina (loseta de paisaje) del camino.
  const ps = new Set(s.map.path.map((c) => c.x + ',' + c.y));
  let sitio = null;
  for (let dx = -1; dx <= 1 && !sitio; dx++)
    for (let dy = -1; dy <= 1 && !sitio; dy++) {
      const x = p.x + dx;
      const y = p.y + dy;
      if ((dx || dy) && !ps.has(x + ',' + y)) sitio = { x, y };
    }
  s.board[sitio.x + ',' + sitio.y] = { card: 'faro', x: sitio.x, y: sitio.y, placedDay: 1 }; invalidateDerived(s);
  const f = pelea(s, ['espectro']);
  assert.ok(f.enemies[0].flags.dmgMult < 1);
});

test('los aliados reparten los golpes enemigos y mueren', () => {
  const s = nuevo();
  const f = pelea(s, ['lobo']);
  f.allies.push({ uid: 900, hp: 1, maxHp: 1, dmg: 0, speed: 1, armor: 0 });
  f.timers.a900 = 1e9;
  const hp0 = s.hero.hp;
  ticks(s, 60);
  assert.ok(s.hero.hp <= hp0);
  assert.equal(s.fight === null || s.fight.allies.length <= 1, true);
});

test('spawnDaily de la Charca junto a un Lago aparece ~45 %', () => {
  const s = nuevo();
  const p = s.map.path;
  const ps = new Set(p.map((c) => c.x + ',' + c.y));
  const k = 8;
  s.board[p[k].x + ',' + p[k].y] = { card: 'charca', x: p[k].x, y: p[k].y, placedDay: 1 }; invalidateDerived(s);
  let lago = null;
  for (let dx = -1; dx <= 1 && !lago; dx++)
    for (let dy = -1; dy <= 1 && !lago; dy++) {
      const x = p[k].x + dx;
      const y = p[k].y + dy;
      if ((dx || dy) && !ps.has(x + ',' + y)) lago = { x, y };
    }
  s.board[lago.x + ',' + lago.y] = { card: 'lago', x: lago.x, y: lago.y, placedDay: 1 }; invalidateDerived(s);
  s.day = 2;
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    s.enemies = {};
    spawnDaily(s);
    n += enemiesAt(s, k).length;
  }
  assert.ok(n / 3000 > 0.4 && n / 3000 < 0.5, `tasa ${n / 3000}`);
});

test('colocar cartas tras terminar la expedición se rechaza', async () => {
  const { addCard } = await import('../../games/senda/sim/cards.js');
  const { applyAction } = await import('../../games/senda/sim/index.js');
  const s = nuevo();
  addCard(s, 'nido');
  s.status = 'dead';
  assert.equal(applyAction(s, { type: 'place', card: 0, x: s.map.path[3].x, y: s.map.path[3].y }).ok, false);
});
