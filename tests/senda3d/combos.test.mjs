import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heroStats, drainEvents } from '../../games/senda3d/sim/index.js';
import { spawnCreature, onKill } from '../../games/senda3d/sim/combat.js';
import { clean, cellAt, findShape, put, touches8 } from './helpers.mjs';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('Cordillera: grupo conectado (4 vecinos) de ≥ 3 Montañas, +3 extra por Montaña del grupo', () => {
  const s = clean(2);
  const base = 100;
  const [a, b, c, d] = findShape(s, [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ]);
  put(s, 'montana', a.x, a.y);
  assert.equal(heroStats(s).maxHp, base + 6);
  put(s, 'montana', b.x, b.y);
  assert.equal(heroStats(s).maxHp, base + 12, 'dos no hacen cordillera');
  put(s, 'montana', c.x, c.y);
  assert.equal(heroStats(s).maxHp, base + 18 + 9);
  put(s, 'montana', d.x, d.y);
  assert.equal(heroStats(s).maxHp, base + 24 + 12);
});

test('Cordillera: solo cuenta el contacto ortogonal y los grupos van por separado', () => {
  const s = clean(2);
  const diag = findShape(s, [
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  for (const c of diag) put(s, 'montana', c.x, c.y);
  assert.equal(heroStats(s).maxHp, 118, 'diagonales: sin cordillera');
  const s2 = clean(2);
  const ell = findShape(s2, [
    [0, 0],
    [1, 0],
    [1, 1],
  ]);
  for (const c of ell) put(s2, 'montana', c.x, c.y);
  assert.equal(heroStats(s2).maxHp, 100 + 18 + 9, 'en L sí');
});

test('Vergel: Pradera que toca un Lago da +0,5 más', () => {
  const s = clean(2);
  const [p, l, p2] = findShape(s, [
    [0, 0],
    [1, 0],
    [6, 0],
  ]);
  put(s, 'pradera', p.x, p.y);
  assert.ok(near(heroStats(s).regenTiles, 0.5));
  put(s, 'lago', l.x, l.y);
  assert.ok(near(heroStats(s).regenTiles, 0.5 + 0.5 + 0.3));
  put(s, 'pradera', p2.x, p2.y);
  assert.ok(near(heroStats(s).regenTiles, 1.3 + 0.5), 'la lejana no cuenta');
});

test('Bosque podrido: junto a un Pantano no da velocidad y sus Sapos sueltan ítem el 60 %', () => {
  const s = clean(3);
  const k = 12;
  const p = cellAt(s, k);
  put(s, 'pantano', p.x, p.y);
  const spot = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map((i) => ({ x: p.x + (i % 3) - 1, y: p.y + Math.floor(i / 3) - 1 }))
    .find(
      (c) =>
        c.x >= 0 &&
        c.y >= 0 &&
        c.x < 24 &&
        c.y < 15 &&
        !s.map.path.some((q) => q.x === c.x && q.y === c.y) &&
        touches8(c, p),
    );
  const rate = (st, pathIndex) => {
    st.backpack = [];
    let items = 0;
    const N = 3000;
    for (let i = 0; i < N; i++) {
      onKill(st, { id: 1, kind: 'sapo', pathIndex });
      items += drainEvents(st).filter((e) => e.type === 'loot').length;
    }
    return items / N;
  };
  assert.ok(Math.abs(rate(s, k) - 0.35) < 0.04, 'sin bosque');
  const before = heroStats(s).attacksPerSecond;
  put(s, 'bosque', spot.x, spot.y);
  assert.equal(heroStats(s).attacksPerSecond, before, 'no da velocidad');
  assert.ok(Math.abs(rate(s, k) - 0.6) < 0.04, 'con bosque podrido');
  // sapos de otro bloque o de otro Pantano no se ven afectados
  assert.ok(Math.abs(rate(s, k + 5) - 0.35) < 0.04);
});

test('Necrópolis: Cementerio que toca un Altar oscuro → sus Esqueletos +25 % vida y daño', () => {
  const s = clean(2);
  const c = cellAt(s, 10);
  put(s, 'cementerio', c.x, c.y);
  let sk = spawnCreature(s, 'esqueleto', 10);
  assert.equal(sk.maxHp, 24);
  assert.equal(sk.damage, 5);
  s.creatures = [];
  const a = cellAt(s, 11);
  put(s, 'altar', a.x, a.y); // toca al Cementerio
  sk = spawnCreature(s, 'esqueleto', 10);
  assert.ok(near(sk.maxHp, 24 * 1.25 * 1.1), `${sk.maxHp}`); // + el 10 % del Altar adyacente
  assert.ok(near(sk.damage, 5 * 1.25));
  // un Esqueleto de otro bloque (sin Cementerio) no se beneficia de la Necrópolis
  const other = spawnCreature(s, 'esqueleto', 30);
  assert.ok(other.maxHp <= 24 * 1.1 + 1e-9);
  // un Cementerio lejos del Altar no es Necrópolis
  const far = s.map.path.findIndex((p, i) => i > 14 && i < 30 && !touches8(p, a));
  const f = cellAt(s, far);
  put(s, 'cementerio', f.x, f.y);
  assert.ok(spawnCreature(s, 'esqueleto', far).damage === 5);
});
