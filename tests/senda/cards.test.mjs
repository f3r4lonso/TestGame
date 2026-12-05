import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, applyAction } from '../../games/senda/sim/index.js';
import {
  addCard,
  heroStats,
  enemiesAt,
  makeEnemy,
  faroRadius,
  enemyDamageMultiplier,
} from '../../games/senda/sim/cards.js';

const DIRS8 = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
];

function nuevo(seed = 7, hero = 'guardiana') {
  const s = createRun({ seed, hero });
  s.hand = []; // estas pruebas parten de mano y tablero vacíos (sin el arranque de la expedición)
  s.enemies = {};
  return s;
}

function pathSet(s) {
  return new Set(s.map.path.map((c) => c.x + ',' + c.y));
}

// Casillas libres fuera del camino, adyacentes (8 vecinas) al camino.
function paisajes(s) {
  const ps = pathSet(s);
  const out = [];
  for (let y = 0; y < s.map.height; y++) {
    for (let x = 0; x < s.map.width; x++) {
      if (ps.has(x + ',' + y)) continue;
      if (DIRS8.some(([dx, dy]) => ps.has(x + dx + ',' + (y + dy)))) out.push({ x, y });
    }
  }
  return out;
}

function poner(s, card, x, y) {
  addCard(s, card);
  return applyAction(s, { type: 'place', card: s.hand.length - 1, x, y });
}

function adyacentes(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
}

test('colocar en casilla inválida se rechaza', () => {
  const s = nuevo();
  const p = s.map.path;
  const libre = paisajes(s)[0];
  const ps = pathSet(s);
  const noAdy = (() => {
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 21; x++) {
        if (ps.has(x + ',' + y)) continue;
        if (!DIRS8.some(([dx, dy]) => ps.has(x + dx + ',' + (y + dy)))) return { x, y };
      }
    return null;
  })();

  const casos = [];
  // camino sobre la hoguera
  casos.push(['camino', p[0].x, p[0].y]);
  // camino fuera del camino
  casos.push(['camino', libre.x, libre.y]);
  // paisaje sobre el camino
  casos.push(['torre', p[3].x, p[3].y]);
  // fuera de la cuadrícula
  casos.push(['torre', -1, 0]);
  casos.push(['torre', 21, 5]);
  casos.push(['camino', 3, 12]);
  if (noAdy) casos.push(['torre', noAdy.x, noAdy.y]);

  for (const [card, x, y] of casos) {
    const id = card === 'camino' ? 'nido' : card;
    addCard(s, id);
    const antes = [...s.hand];
    const r = applyAction(s, { type: 'place', card: s.hand.length - 1, x, y });
    assert.equal(r.ok, false, `${id} en ${x},${y}`);
    assert.deepEqual(s.hand, antes);
    assert.equal(s.bossCounter, 0);
  }

  // ocupada
  assert.equal(poner(s, 'nido', p[2].x, p[2].y).ok, true);
  const antes = s.hand.length;
  addCard(s, 'charca');
  const r = applyAction(s, { type: 'place', card: s.hand.length - 1, x: p[2].x, y: p[2].y });
  assert.equal(r.ok, false);
  assert.equal(s.hand.length, antes + 1);
  // índice de mano inexistente
  assert.equal(applyAction(s, { type: 'place', card: 99, x: 0, y: 0 }).ok, false);
});

test('mano llena descarta la más vieja', () => {
  const s = nuevo();
  for (let i = 0; i < 8; i++) addCard(s, 'nido');
  s.hand[0] = 'olvido';
  addCard(s, 'torre');
  assert.equal(s.hand.length, 8);
  assert.equal(s.hand.includes('olvido'), false);
  assert.equal(s.hand[7], 'torre');
  assert.equal(s.resources, 1);
});

test('Huerto suma 2 de vida máx y 4 junto a agua', () => {
  const s = nuevo();
  const base = heroStats(s).maxHp;
  const sitios = paisajes(s);
  const h = sitios[0];
  assert.equal(poner(s, 'huerto', h.x, h.y).ok, true);
  assert.equal(heroStats(s).maxHp, base + 2);

  // Con una Charca (agua) en el camino adyacente al huerto: +4.
  const t = nuevo();
  const h2 = sitios.find((c) => t.map.path.some((p) => adyacentes(p, c) && p !== t.map.path[0]));
  const pc = t.map.path.find((p, i) => i > 0 && adyacentes(p, h2));
  assert.equal(poner(t, 'charca', pc.x, pc.y).ok, true);
  assert.equal(poner(t, 'huerto', h2.x, h2.y).ok, true);
  assert.equal(heroStats(t).maxHp, base + 4);
});

test('Huerto junto a Lago da el doble (sinergia)', () => {
  const s = nuevo();
  const base = heroStats(s).maxHp;
  const h = paisajes(s)[0];
  const vecino = paisajes(s).find((c) => adyacentes(c, h));
  assert.equal(poner(s, 'huerto', h.x, h.y).ok, true);
  assert.equal(poner(s, 'lago', vecino.x, vecino.y).ok, true);
  assert.equal(heroStats(s).maxHp, base + 8);
});

test('3 Torres en línea dan +3 armadura extra (Muralla)', () => {
  const s = nuevo();
  const base = heroStats(s).armor;
  const libres = paisajes(s);
  const set = new Set(libres.map((c) => c.x + ',' + c.y));
  let linea = null;
  for (const c of libres) {
    if (set.has(c.x + 1 + ',' + c.y) && set.has(c.x + 2 + ',' + c.y)) {
      linea = [c, { x: c.x + 1, y: c.y }, { x: c.x + 2, y: c.y }];
      break;
    }
  }
  assert.ok(linea, 'hay una línea de 3 casillas de paisaje');
  poner(s, 'torre', linea[0].x, linea[0].y);
  poner(s, 'torre', linea[1].x, linea[1].y);
  assert.equal(heroStats(s).armor, base + 2);
  poner(s, 'torre', linea[2].x, linea[2].y);
  assert.equal(heroStats(s).armor, base + 3 + 3);
});

test('Nido junto a Torre no genera', () => {
  const s = nuevo();
  const camino = s.map.path[5];
  const torre = paisajes(s).find((c) => adyacentes(c, camino));
  assert.equal(poner(s, 'nido', camino.x, camino.y).ok, true);
  assert.equal(poner(s, 'torre', torre.x, torre.y).ok, true);
  for (let i = 0; i < 100 * 24 * 5; i++) {
    s.fight = null;
    tick(s);
    if (s.status !== 'running') break;
  }
  assert.ok(s.day > 90);
  let total = 0;
  for (let i = 0; i < s.map.path.length; i++) total += enemiesAt(s, i).length;
  assert.equal(total, 0);
});

test('Nido solo genera polillas, máx. 3 por casilla, nivel = vuelta', () => {
  const s = nuevo();
  const camino = s.map.path[5];
  poner(s, 'nido', camino.x, camino.y);
  for (let i = 0; i < 60 * 24 * 5; i++) {
    tick(s);
    if (s.pos === 4) s.pos = 6; // evita vueltas completas: el test no pelea
  }
  const e = enemiesAt(s, 5);
  assert.ok(e.length > 0 && e.length <= 3);
  for (const x of e) assert.equal(x.id, 'polilla');
});

test('makeEnemy escala vida y daño con la vuelta', () => {
  const s = nuevo();
  s.lap = 3;
  const e = makeEnemy(s, 'lobo');
  assert.equal(e.level, 3);
  assert.equal(e.hp, Math.round(20 * 1.36));
  assert.equal(e.maxHp, e.hp);
  assert.ok(Math.abs(e.dmg - 5 * 1.36) < 0.01);
});

test('Faro: radio 1, y 2 si está junto a una Torre Rota', () => {
  const s = nuevo();
  const libres = paisajes(s);
  const f = libres[0];
  assert.equal(poner(s, 'faro', f.x, f.y).ok, true);
  assert.equal(faroRadius(s, f.x, f.y), 1);
  const cerca = s.map.path.findIndex((p) => Math.max(Math.abs(p.x - f.x), Math.abs(p.y - f.y)) === 1);
  const dos = s.map.path.findIndex((p) => Math.max(Math.abs(p.x - f.x), Math.abs(p.y - f.y)) === 2);
  assert.equal(enemyDamageMultiplier(s, cerca), 0.9);
  assert.equal(enemyDamageMultiplier(s, dos), 1);

  const t = libres.find((c) => adyacentes(c, f));
  assert.equal(poner(s, 'torre', t.x, t.y).ok, true);
  assert.equal(faroRadius(s, f.x, f.y), 2);
  assert.equal(enemyDamageMultiplier(s, dos), 0.9);
});

test('Olvido quita la loseta y no resta al contador', () => {
  const s = nuevo();
  const h = paisajes(s)[0];
  poner(s, 'torre', h.x, h.y);
  assert.equal(s.bossCounter, 1);
  assert.equal(heroStats(s).armor, 3);
  assert.equal(poner(s, 'olvido', h.x, h.y).ok, true);
  assert.equal(s.bossCounter, 1);
  assert.equal(heroStats(s).armor, 2);
  assert.equal(s.board[h.x + ',' + h.y], undefined);
  // Olvido sobre una casilla vacía se rechaza
  addCard(s, 'olvido');
  assert.equal(applyAction(s, { type: 'place', card: s.hand.length - 1, x: h.x, y: h.y }).ok, false);
});

test('Hoguera Menor: a ≥ 5 casillas de la hoguera y cura 10 % sin vuelta', () => {
  const s = nuevo();
  const p = s.map.path;
  addCard(s, 'hoguera');
  assert.equal(applyAction(s, { type: 'place', card: 0, x: p[2].x, y: p[2].y }).ok, false);
  assert.equal(applyAction(s, { type: 'place', card: 0, x: p[5].x, y: p[5].y }).ok, true);
  s.hero.hp = 50;
  for (let i = 0; i < 25; i++) tick(s);
  assert.equal(s.pos, 5);
  assert.equal(s.hero.hp, 50 + Math.round(0.1 * s.hero.maxHp));
  assert.equal(s.lap, 1);
});

test('Campana solo sobre camino libre', () => {
  const s = nuevo();
  const h = paisajes(s)[0];
  addCard(s, 'campana');
  assert.equal(applyAction(s, { type: 'place', card: 0, x: h.x, y: h.y }).ok, false);
  assert.equal(applyAction(s, { type: 'place', card: 0, x: s.map.path[4].x, y: s.map.path[4].y }).ok, true);
});

test('40 losetas invocan al jefe', () => {
  const s = nuevo();
  const ps = s.map.path;
  let n = 0;
  for (let i = 1; i < ps.length && n < 30; i++) {
    assert.equal(poner(s, 'nido', ps[i].x, ps[i].y).ok, true);
    n++;
  }
  for (const c of paisajes(s)) {
    if (n === 40) break;
    if (poner(s, 'torre', c.x, c.y).ok) n++;
  }
  assert.equal(n, 40);
  assert.equal(s.bossCounter, 40);
  const e = enemiesAt(s, 0);
  assert.equal(e.length, 1);
  assert.equal(e[0].id, 'cosechador');
  assert.equal(e[0].boss, true);
});

test('el estado con cartas sigue siendo JSON puro y determinista', () => {
  const mk = () => {
    const s = nuevo(3);
    poner(s, 'nido', s.map.path[4].x, s.map.path[4].y);
    for (let i = 0; i < 24 * 5 * 6; i++) tick(s);
    return s;
  };
  const a = mk();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(mk(), a);
});
