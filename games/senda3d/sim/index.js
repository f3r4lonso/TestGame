// API pública de la simulación de Senda Eterna 3D (módulos ES puros: sin window,
// document, Date, Math.random ni Three.js; todo el azar sale de `state.rng`).
//
// El estado es JSON plano y serializable. Un tick = 50 ms (20 por segundo).
//
//   createRun({ seed })           -> state       (seed: número uint32 o texto)
//   tick(state)                   avanza 50 ms (no hace nada si status !== 'running')
//   applyAction(state, action)    -> { ok: true } | { ok: false, error }
//       { type: 'place', card: índiceEnMano, x, y }
//       { type: 'equip', item: índiceEnMochila }
//       { type: 'unequip', slot }
//   validCells(state, handIndex)  -> [{ x, y }] casillas donde se puede jugar la carta
//   heroStats(state)              -> { maxHp, damage, armor, attacksPerSecond, moveSpeed,
//                                      regenItems, regenTiles, regen }
//   heroWorldPos(state)           -> { x, y, dirX, dirY }
//   drainEvents(state)            -> eventos acumulados desde la última vez (vacía la cola)
//
// Coordenadas: unidades de casilla. La casilla (x, y) ocupa [x, x+1) × [y, y+1) y su centro es
// (x + 0,5, y + 0,5). `hero.pathPos` es un índice flotante sobre `map.path` (0 = hoguera); un
// valor entero significa "en el centro de esa casilla". (dirX, dirY) es el vector unitario
// ortogonal hacia la casilla siguiente del camino.
//
// Estado (campos relevantes): status 'running' | 'dead', tick, day, lap (empieza en 1),
// hero { pathPos, hp, attackCd }, map { width, height, path: [{x,y}] }, creatures
// [{ id, kind: 'arana'|'esqueleto', pathIndex, x, y, hp, maxHp, damage, aps, armor, cd }],
// tiles [{ card, x, y, pathIndex|null, placedDay }], hand ['nido', ...], equipment { hueco: ítem|null },
// backpack [ítem], stats { laps (completadas), kills }, events.
// Ítem: { id, slot, rarity: 'comun'|'rara'|'epica', level, name, props: [{ stat, value }] }
// con stat en damage | maxHp | armor | attackSpeed (fracción) | regen (vida/s).
//
// Eventos (state.events; la interfaz debe vaciarlos con drainEvents cada fotograma):
//   { type: 'hit', from: 'hero'|id, to: 'hero'|id, amount }
//   { type: 'death', id }                      criatura derrotada
//   { type: 'spawn', id, kind, x, y, pathIndex }
//   { type: 'loot', item }   { type: 'card', card }
//   { type: 'discard', kind: 'item'|'card', item|card }   descartado por desbordar
//   { type: 'place', card, x, y }
//   { type: 'lap', lap }     el héroe pasó por la hoguera (lap = nueva vuelta)
//   { type: 'heroDeath' }
export { createRun, tick, applyAction, heroWorldPos, drainEvents } from './run.js';
export { validCells } from './cards.js';
export { heroStats } from './stats.js';
export {
  CARDS,
  CARD_IDS,
  CREATURES,
  SLOTS,
  HAND_MAX,
  BACKPACK_MAX,
  DAY_TICKS,
  HERO,
} from './data.js';
