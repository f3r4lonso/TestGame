import test from 'node:test';
import assert from 'node:assert/strict';
import { tick, applyAction } from '../../games/senda/sim/index.js';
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

// Mismo registro con y sin caché de derivados del tablero: el estado final es idéntico.
test('la caché no cambia los resultados (se compara con un recálculo forzado)', async () => {
  const cards = await import('../../games/senda/sim/cards.js');
  const run = (forzar) => {
    const s = partidaConTableroLleno(9, 'invocador');
    for (let i = 0; i < 6000; i++) {
      if (forzar) cards.invalidateDerived(s);
      if (i % 700 === 0) applyAction(s, { type: 'place', card: 0, x: 0, y: 0 });
      if (i % 900 === 0) applyAction(s, { type: 'place', card: 0, x: s.map.path[3].x, y: s.map.path[3].y });
      tick(s);
    }
    return s;
  };
  assert.deepEqual(run(false), run(true));
});
