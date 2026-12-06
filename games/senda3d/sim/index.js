// API pública de la simulación de Senda Eterna 3D (módulos ES puros: sin window,
// document, Date, Math.random ni Three.js; todo el azar sale de `state.rng`).
//
// El estado es JSON plano y serializable. Un tick = 50 ms (20 por segundo).
//
//   createRun({ seed })           -> state       (seed: número uint32 o texto)
//   tick(state)                   avanza 50 ms. No hace nada si status !== 'running' ni mientras
//                                 haya una elección de rasgo pendiente (state.pendingTraits).
//   applyAction(state, action)    -> { ok: true } | { ok: false, error }
//       { type: 'place', card: índiceEnMano, x, y }   (x, y en BLOQUES)
//       { type: 'equip', item: índiceEnMochila }
//       { type: 'unequip', slot }
//       { type: 'trait', id }                         (id ∈ state.pendingTraits)
//     errores: partida-terminada, accion-invalida, sin-carta, casilla-invalida, item-invalido,
//              hueco-vacio, sin-oferta, rasgo-invalido
//   validCells(state, handIndex)  -> [{ x, y }] bloques donde se puede jugar la carta
//                                    (Tormenta: los bloques con carta)
//   heroStats(state)              -> { level, maxHp, damage, armor, attacksPerSecond, moveSpeed,
//                                      regenItems, regenTiles, regenPenalty, regen, regenFight }
//   heroWorldPos(state)           -> { x, y, dirX, dirY } en BLOQUES (centro del bloque = bx + 0,5)
//   drainEvents(state)            -> eventos acumulados desde la última vez (vacía la cola)
//   BLOCK = 2, blockToTile(b)     para el dibujo: 1 bloque = 2 × 2 casillas (x casilla = x bloque * 2)
//
// Coordenadas: BLOQUES de 2 × 2 casillas; el mapa es de 16 × 10 bloques (32 × 20 casillas).
// El bloque (x, y) ocupa [x, x+1) × [y, y+1) y su centro es (x + 0,5, y + 0,5). `hero.pathPos` es
// un índice flotante sobre `map.path` (0 = hoguera); un valor entero = "en el centro de ese
// bloque"; avanza 0,0625 por tick (1,25 bloques/s). (dirX, dirY) = vector unitario ortogonal hacia
// el bloque siguiente del camino.
//
// Estado (campos relevantes): status 'running' | 'dead', tick, day, lap (empieza en 1),
// hero { pathPos, hp, attackCd, xp, level, traits [ids], hits, fightBlock (índice|null), charge,
//        shout, buffTicks, poison ({ ticksLeft}|null), breathLap },
// pendingTraits (null | [ids] ofrecidos), traitQueue,
// map { width: 16, height: 10, path: [{x,y}] },
// creatures [{ id, kind, pathIndex, x, y, hp, maxHp, baseHp, damage, baseDamage, aps, armor, cd,
//              loot? (bandido: ítem robado|null), skillCd? (cultista) }],
//   kind ∈ arana | esqueleto | lobo | sapo | bandido | arquero | cultista (CREATURES)
// tiles [{ card, x, y, pathIndex|null, placedDay, cd? (torre: ticks hasta el próximo disparo),
//          healLap? (posada) }],
// hand ['nido', ...] (máx. 8), equipment { hueco: ítem|null }, backpack [ítem],
// stats { laps (completadas), kills }, events.
// Item: { id, slot, rarity: 'comun'|'rara'|'epica', level, name, props: [{ stat, value }] }
// con stat en damage | maxHp | armor | attackSpeed (fracción) | regen (vida/s).
//
// Las criaturas y las cartas de camino ocupan un bloque (hasta 5 criaturas por bloque). Las
// criaturas fuera de la pelea no se mueven. Los Arqueros de bloques vecinos (±1 en el camino) se
// unen a la pelea del héroe pero siguen en su bloque.
//
// Eventos (state.events; la interfaz debe vaciarlos con drainEvents cada fotograma):
//   { type: 'hit', from: 'hero'|'torre'|'veneno'|id, to: 'hero'|id, amount, counter? }
//        amount puede ser decimal (modificadores); counter:true = Contraataque del héroe
//   { type: 'death', id, by: 'hero'|'torre'|'contra'|'tormenta' }  criatura eliminada
//   { type: 'spawn', id, kind, x, y, pathIndex }
//   { type: 'loot', item }   { type: 'card', card }
//   { type: 'discard', kind: 'item'|'card', item|card }   descartado por desbordar
//   { type: 'place', card, x, y }          (x, y en bloques)
//   { type: 'tileDestroyed', card, x, y }  una Tormenta destruyó esa carta
//   { type: 'lap', lap }                   el héroe pasó por la hoguera (lap = nueva vuelta)
//   { type: 'shot', from: { x, y }, to: idCriatura, amount }   flecha de una Torre (bloque de la
//        torre -> criatura); va seguida de su `hit` con from 'torre'
//   { type: 'heal', to: 'hero'|id, source, amount, ... }   source ∈ hoguera | posada | hoguera2 |
//        sed | aliento | cultista (cultista añade id = cultista que cura); amount = lo curado
//   { type: 'poison', ticksLeft }          80 = envenenado; 0 = fin del veneno
//   { type: 'steal', id, item }            un Bandido robó el ítem
//   { type: 'recover', item }              el ítem robado volvió a la mochila
//   { type: 'buff', source: 'santuario', ticks, x, y }
//   { type: 'levelUp', level }   { type: 'traitOffer', ids }   { type: 'traitPicked', id }
//   { type: 'heroDeath' }
export { createRun, tick, applyAction, heroWorldPos, drainEvents } from './run.js';
export { validCells } from './cards.js';
export { heroStats } from './stats.js';
export {
  BLOCK,
  blockToTile,
  CARDS,
  CARD_IDS,
  CREATURES,
  TRAITS,
  TRAIT_IDS,
  xpForNext,
  SLOTS,
  HAND_MAX,
  BACKPACK_MAX,
  MAX_PER_BLOCK,
  DAY_TICKS,
  HERO,
} from './data.js';
