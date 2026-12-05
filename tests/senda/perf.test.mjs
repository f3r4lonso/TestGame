import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, applyAction, heroStats } from '../../games/senda/sim/index.js';
import { enemyDamageMultiplier, invalidateDerived } from '../../games/senda/sim/cards.js';
import { partidaConTableroLleno } from './fixtures.mjs';

const TICKS = 54000;

test('54000 ticks con tablero y mano llenos tardan menos de 3000 ms', () => {
  const s = partidaConTableroLleno();
  assert.ok(Object.keys(s.board).length > 60, 'tablero lleno: ' + Object.keys(s.board).length);
  const t0 = performance.now();
  for (let i = 0; i < TICKS && s.status === 'running'; i++) tick(s);
  const ms = performance.now() - t0;
  console.log('perf 54000 ticks: ' + Math.round(ms) + ' ms (' + s.tick + ' ticks, vuelta ' + s.lap + ')');
  assert.equal(s.status, 'running');
  assert.ok(ms < 3000, ms + ' ms');
});

// Mismo registro con y sin caché de derivados del tablero: mismo resultado. Tablero parcial y
// cartas con efecto (Huerto, Torre, Faro, Lago) colocadas con la caché ya llena, de modo que
// si `placeCard` no invalidara, las estadísticas leídas después saldrían viejas.
test('la caché no cambia los resultados y se invalida al colocar (recálculo forzado)', () => {
  const run = (forzar) => {
    const s = createRun({ seed: 9, hero: 'guardiana' });
    s.enemies = {};
    s.hand = ['huerto', 'torre', 'faro', 'lago'];
    const path = s.map.path;
    const enPath = new Set(path.map((c) => c.x + ',' + c.y));
    const junto = (c) => {
      const out = [];
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          const x = c.x + dx;
          const y = c.y + dy;
          if (x >= 0 && y >= 0 && x < s.map.width && y < s.map.height && !enPath.has(x + ',' + y)) out.push({ x, y });
        }
      return out;
    };
    const cerca = junto(path[5]);
    const sitios = [cerca[0], cerca[1], cerca[2], junto(path[12])[0]]; // distintos y válidos
    const traza = [];
    const colocados = [];
    const base = heroStats(s);
    const dmg0 = enemyDamageMultiplier(s, 5);
    for (let i = 0; i < 1200; i++) {
      if (forzar) invalidateDerived(s);
      traza.push(heroStats(s), enemyDamageMultiplier(s, 5)); // llena la caché antes de colocar
      if (i % 200 === 100 && colocados.length < sitios.length) {
        const r = applyAction(s, { type: 'place', card: 0, ...sitios[colocados.length] });
        assert.equal(r.ok, true, 'colocación ' + colocados.length + ': ' + r.error);
        colocados.push(r);
      }
      tick(s);
    }
    return { s, traza, colocados, base, dmg0 };
  };
  const a = run(false);
  const b = run(true);
  assert.equal(a.colocados.length, 4, 'se colocaron las 4 cartas');
  assert.equal(Object.keys(a.s.board).length, 4);
  // Las colocaciones cambian de verdad lo derivado.
  const fin = heroStats(a.s);
  assert.ok(fin.maxHp > a.base.maxHp, 'el Huerto sube la vida máxima');
  assert.ok(fin.armor > a.base.armor, 'la Torre sube la armadura');
  assert.ok(fin.regen > a.base.regen, 'el Lago suma regeneración');
  assert.ok(enemyDamageMultiplier(a.s, 5) < a.dmg0, 'el Faro reduce el daño enemigo');
  // Y con caché el resultado es idéntico al recálculo forzado.
  assert.deepEqual(a.traza, b.traza);
  assert.deepEqual(a.s, b.s);
});
