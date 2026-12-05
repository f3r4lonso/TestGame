// Ayudas compartidas de las pruebas de Senda: tablero lleno y héroe casi inmortal.
import { createRun, applyAction } from '../../games/senda/sim/index.js';
import { GRID_HEIGHT, GRID_WIDTH } from '../../games/senda/sim/data.js';

// Ocupa de forma válida todas las casillas libres: camino con cartas generadoras y paisaje
// (torre, huerto, lago, faro) en las casillas que tocan el camino. Deja la mano llena.
export function partidaConTableroLleno(seed = 5, hero = 'guardiana') {
  const s = createRun({ seed, hero });
  s.hand = [];
  s.enemies = {};
  s.bossSummoned = true; // evita que el contador de 40 losetas llame al jefe
  const camino = ['nido', 'charca', 'osario'];
  const paisaje = ['torre', 'huerto', 'lago', 'faro'];
  let c = 0;
  let p = 0;
  for (let x = 0; x < GRID_WIDTH; x++) {
    for (let y = 0; y < GRID_HEIGHT; y++) {
      const enCamino = s.map.path.some((t) => t.x === x && t.y === y);
      if (enCamino && s.map.path[0].x === x && s.map.path[0].y === y) continue;
      s.hand.push(enCamino ? camino[c++ % camino.length] : paisaje[p++ % paisaje.length]);
      const r = applyAction(s, { type: 'place', card: s.hand.length - 1, x, y });
      if (!r.ok) s.hand.pop(); // paisaje lejos del camino: queda libre, no es válido
    }
  }
  s.hand = ['nido', 'charca', 'osario', 'huerto', 'torre', 'lago', 'faro', 'campana'];
  s.hero.hp = s.hero.maxHp = 1e12; // que la partida no termine por muerte durante la medición
  return s;
}
