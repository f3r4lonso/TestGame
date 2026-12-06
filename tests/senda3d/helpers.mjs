// Utilidades de los tests de la simulación de Senda 3D.
import { createRun, tick, drainEvents } from '../../games/senda3d/sim/index.js';

// Casilla del camino (índice) como objeto {x, y}
export function cellAt(state, i) {
  const n = state.map.path.length;
  return state.map.path[((i % n) + n) % n];
}

// Partida sin criaturas iniciales, para controlar los escenarios
export function clean(seed = 1) {
  const s = createRun({ seed });
  s.creatures = [];
  drainEvents(s);
  return s;
}

// Hace invulnerable al héroe con un ítem falso (JSON plano)
export function tank(state) {
  state.equipment.escudo = {
    id: 9999,
    slot: 'escudo',
    rarity: 'comun',
    level: 1,
    name: 'Escudo de pruebas',
    props: [
      { stat: 'armor', value: 1e6 },
      { stat: 'maxHp', value: 1e6 },
    ],
  };
  state.hero.hp = 1e6 + 100;
}

export function run(state, ticks) {
  for (let i = 0; i < ticks; i++) tick(state);
}

// Añade una criatura a mano en la casilla `i` del camino
export function addCreature(state, kind, i, extra = {}) {
  const c = cellAt(state, i);
  const base =
    kind === 'arana'
      ? { hp: 12, maxHp: 12, damage: 3, aps: 1.4, armor: 0 }
      : { hp: 24, maxHp: 24, damage: 5, aps: 0.8, armor: 1 };
  const n = state.map.path.length;
  const cr = {
    id: state.nextId++,
    kind,
    pathIndex: ((i % n) + n) % n,
    x: c.x,
    y: c.y,
    cd: 1 / base.aps,
    ...base,
    ...extra,
  };
  state.creatures.push(cr);
  return cr;
}

// Una casilla libre junto al camino (paisaje válido)
export function landscapeCell(state, k = 0) {
  const cells = [];
  state.hand.unshift('montana');
  const v = validCells(state, 0);
  state.hand.shift();
  cells.push(...v);
  return cells[k];
}

import { validCells } from '../../games/senda3d/sim/index.js';
