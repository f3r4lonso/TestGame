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
//       { type: 'mark', mark: 'salir'|'retroceder'|null }  Salir: al pasar por el cruce de salida
//                                                     va al campamento del bucle siguiente.
//                                                     Retroceder: al pasar por el campamento va
//                                                     al cruce de salida del anterior. Se apaga
//                                                     al usarse (state.exitMark)
//       { type: 'boss', slot: 'mapa'|'desafio'|null }  Llama a un jefe listo: el duelo empieza al
//                                                     llegar a su bloque; null cancela
//                                                     (errores: jefe-no-listo, en-duelo, en-camino)
//     errores: partida-terminada, accion-invalida, sin-carta, casilla-invalida, item-invalido,
//              hueco-vacio, sin-oferta, rasgo-invalido, marca-invalida, sin-salida, sin-anterior,
//              en-camino (place y mark mientras el héroe recorre un enlace)
//       { type: 'admin:*', ... }                      trampas de prueba, ver admin.js (un servidor
//                                                     debe rechazar todo lo que empiece por 'admin:')
//   bossGoals(state)              -> [{ slot, boss, name, where, label, progress, target, status }]
//   validCells(state, handIndex)  -> [{ x, y }] bloques donde se puede jugar la carta
//                                    (Tormenta: los bloques con carta)
//   heroStats(state)              -> { level, maxHp, damage, armor, attacksPerSecond, moveSpeed,
//                                      regenItems, regenTiles, regenPenalty, regen, regenFight }
//   heroWorldPos(state)           -> { x, y, dirX, dirY } en BLOQUES (centro del bloque = bx + 0,5)
//   drainEvents(state)            -> eventos acumulados desde la última vez (vacía la cola)
//   BLOCK = 2, blockToTile(b)     para el dibujo: 1 bloque = 2 × 2 casillas (x casilla = x bloque * 2)
//
// Coordenadas: BLOQUES de 2 × 2 casillas; el mapa es de 25 × 16 bloques (50 × 32 casillas).
// El bloque (x, y) ocupa [x, x+1) × [y, y+1) y su centro es (x + 0,5, y + 0,5). `hero.pathPos` es
// un índice flotante sobre `map.path` (0 = hoguera); un valor entero = "en el centro de ese
// bloque"; avanza 0,0625 por tick (1,25 bloques/s). (dirX, dirY) = vector unitario ortogonal hacia
// el bloque siguiente del camino.
//
// Estado (campos relevantes): status 'running' | 'dead', tick, day,
// hero { pathPos, link ({ from, to, pos, guard } en un camino de enlace | null), hp, attackCd, xp, level, traits [ids], hits, fightBlock (índice|null), charge,
//        shout, buffTicks, poison ({ ticksLeft}|null), breathLap },
// guard: Guardián del paso que espera en el bloque GUARDIAN.linkPos del enlace hacia delante,
//        { hp, maxHp, damage, armor, aps, cd, healCd, cast, castKind, hits, started } | null
//        (caballero provisional, ver guardian.js) o un jefe con motor propio (boss.js):
//        { id, hp, maxHp, damage, armor, aps, xp, powers, cd, hits, cast, castPower (0-3), rest,
//          cd2, used3, haste, muted, slow, rage, ward y reflect, sunder, soft, drought (con su ...For), buried, baseArmor, shed, struck, venom, harvest,
//          temper, tempers, volley ({ mults, gap, cd, magic, power }: golpes por llegar), adds [{ id, kind, hp, maxHp, damage, aps, armor, cd }], started },
// guardians [victorias por enlace, 8], pendingTraits (null | [ids] ofrecidos), traitQueue,
// exitMark (null | 'salir' | 'retroceder'),
// bossMark (null | 'mapa' | 'desafio'), duel (null | { slot, pathIndex, boss }),
// loops [{ map, creatures, tiles, lap (empieza en 1), bosses { mapa, desafio }, forged, forgedEpic } | null (sin visitar)], loopIndex: el del
// héroe; los bucles donde no está quedan congelados;
// loopOf(state) devuelve ese bucle. Dentro de cada uno:
// map { width: 25, height: 16, path: [{x,y}] },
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
//   { type: 'hit', from: 'hero'|'torre'|'veneno'|'quemadura'|id, to: 'hero'|id, amount, counter? }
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
//   { type: 'linkStart', from, to }        entra en el enlace (hacia atrás el bucle `to` ya está abierto)
//   { type: 'guardianStart', link }        empieza el duelo con el Guardián del enlace `link` (0 = 1→2)
//   { type: 'hit', from: 'hero'|'guardian', to: 'guardian'|'hero', amount, heavy? }  duelo; heavy =
//        Embestida (cada 4.º golpe del Guardián)
//   { type: 'guardianCast', kind: 'slam'|'heal' }  el Guardián prepara su Embestida o su cura;
//        el golpe o la cura llegan 0,45 s / 0,6 s después (se cancelan si muere antes)
//   { type: 'guardianHeal', amount, hp, maxHp }  Aliento de piedra resuelto
//   Duelo con un jefe (boss.js): `hit` usa 'boss' o el id de la invocación; lleva hpBefore y, si
//   viene de un poder, power: 1|2|3. reflect:true = daño devuelto (con power, sin ser un golpe suyo)
//   { type: 'bossStart', id, name }        { type: 'bossDefeated', id }
//   { type: 'bossCast', power, id, name, kind: 'fisico'|'magico'|'invocacion', duration }  aviso
//   { type: 'bossPower', power, id }       se resuelve (su `hit` va justo detrás; con `gap`, los
//        demás llegan en ticks posteriores)
//   { type: 'bossSummon', adds: [{ id, kind, x?, y? }] }   { type: 'addDeath', id }   (x, y:
//        bloque del que acude una criatura del mapa)
//   { type: 'mute', card, seconds }        { type: 'unmute', card }   carta de paisaje anulada
//   { type: 'bossArmor', armor, change }  la armadura del jefe ha cambiado
//   { type: 'bossReady', slot, name }      objetivo cumplido: ya se le puede llamar
//   { type: 'guardianDefeated', link, wins }   + loot, card y quizá unlock
//   { type: 'unlock', loop }               el bucle `loop` se abre por primera vez (cae su niebla)
//   { type: 'travel', from, to }           el héroe cambió de bucle (índices); la vista se redibuja
export { createRun, tick, applyAction, heroWorldPos, drainEvents } from './run.js';
export { validCells } from './cards.js';
export { loopOf } from './loop.js';
export { heroStats } from './stats.js';
export { bossGoals } from './boss-goals.js';
export { backpackMax } from './loot.js';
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
