// Utilidades de los tests de la simulación de Senda 3D (coordenadas en bloques).
import assert from 'node:assert/strict';
import { createRun, tick, drainEvents, applyAction } from '../../games/senda3d/sim/index.js';
import { spawnCreature } from '../../games/senda3d/sim/combat.js';
import { pathIndexAt, touches8 } from '../../games/senda3d/sim/map.js';

// Bloque del camino (índice) como objeto {x, y}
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

function fakeItem(id, props) {
  return { id, slot: 'escudo', rarity: 'comun', level: 1, name: 'Escudo de pruebas', props };
}

// Mucha vida máxima, sin armadura (los golpes de criaturas se notan)
export function bigHp(state) {
  state.equipment.escudo = fakeItem(9998, [{ stat: 'maxHp', value: 1e6 }]);
  state.hero.hp = 1e6 + 100;
}

// Invulnerable: mucha vida y mucha armadura (cada golpe hace 1)
export function tank(state) {
  state.equipment.escudo = fakeItem(9999, [
    { stat: 'armor', value: 1e6 },
    { stat: 'maxHp', value: 1e6 },
  ]);
  state.hero.hp = 1e6 + 100;
}

export function run(state, ticks) {
  for (let i = 0; i < ticks; i++) tick(state);
}

// Como run, pero elige el primer rasgo ofrecido cuando la partida espera una elección
export function runAuto(state, ticks) {
  for (let i = 0; i < ticks; i++) {
    if (state.pendingTraits) applyAction(state, { type: 'trait', id: state.pendingTraits[0] });
    tick(state);
  }
}

export function mkItem(id) {
  return {
    id,
    slot: 'arma',
    rarity: 'comun',
    level: 1,
    name: 'Espada de pruebas',
    props: [{ stat: 'damage', value: 1 }],
  };
}

// Añade una criatura de verdad (spawnCreature) en el bloque `i` del camino y aplica `extra`
export function addCreature(state, kind, i, extra = {}) {
  const n = state.map.path.length;
  const cr = spawnCreature(state, kind, ((i % n) + n) % n);
  if (!cr) throw new Error('bloque lleno');
  if (extra.maxHp !== undefined) cr.baseHp = extra.maxHp;
  if (extra.damage !== undefined) cr.baseDamage = extra.damage;
  Object.assign(cr, extra);
  drainEvents(state);
  return cr;
}

const inMap = (s, x, y) => x >= 0 && y >= 0 && x < s.map.width && y < s.map.height;
const hasTile = (s, x, y) => s.tiles.some((t) => t.x === x && t.y === y);

export function isFree(s, x, y) {
  return inMap(s, x, y) && pathIndexAt(s.map, x, y) === -1 && !hasTile(s, x, y);
}

// Un bloque libre no-camino que toca el bloque `k` del camino
export function adjacentFree(s, k, skip = 0) {
  const c = cellAt(s, k);
  let left = skip;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (isFree(s, c.x + dx, c.y + dy) && left-- <= 0) return { x: c.x + dx, y: c.y + dy };
    }
  throw new Error('sin bloque libre junto al camino');
}

// Busca un origen tal que origen + cada desfase sea un bloque libre no-camino
export function findShape(s, offsets) {
  for (let y = 0; y < s.map.height; y++)
    for (let x = 0; x < s.map.width; x++) {
      if (offsets.every(([dx, dy]) => isFree(s, x + dx, y + dy))) {
        return offsets.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
      }
    }
  throw new Error('forma no encontrada');
}

// Juega la carta por la acción real y exige que sea válida; devuelve la loseta
export function put(s, card, x, y) {
  s.hand = [card];
  const r = applyAction(s, { type: 'place', card: 0, x, y });
  assert.deepEqual(r, { ok: true }, `${card} en ${x},${y}`);
  drainEvents(s);
  return s.tiles.find((t) => t.x === x && t.y === y);
}

export { touches8 };
