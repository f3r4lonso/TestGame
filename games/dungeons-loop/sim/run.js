// Partida: creación, tick, acciones y posición del héroe (en bloques).
import { seedFrom } from './rng.js';
import {
  HERO,
  START_HAND,
  SLOTS,
  DAY_TICKS,
  TICK_SECONDS,
  CREATURE_VALUES,
  GUARDIAN,
} from './data.js';
import { heroStats } from './stats.js';
import { creaturesAt, fightTick } from './combat.js';
import { towersTick } from './towers.js';
import { placeCard, startDay, onEnterBlock } from './cards.js';
import { equip, unequip } from './loot.js';
import { damageHero, chooseTrait, nextOffer } from './hero.js';
import { createLoop, populateLoop, completeLap } from './travel.js';
import { applyAdmin } from './admin.js';
import { loopOf } from './loop.js';
import { sanitizeBonuses } from './city.js';
import { generateWorld } from './world.js';
import { startLink, linkTick, linkWorldPos } from './link.js';
import { callBoss, startDuel, duelTick } from './boss-goals.js';

export { startDay };

// Índice del cruce de salida de cada bucle (null en el último)
const EXITS = generateWorld().loops.map((l) => l.exit);
const LAST_LOOP = EXITS.length - 1;

// Marca Salir o Retroceder: se viaja al pasar por el cruce de salida o por el campamento
function setMark(state, mark) {
  if (![null, 'salir', 'retroceder'].includes(mark)) return { ok: false, error: 'marca-invalida' };
  if (mark === 'salir' && state.loopIndex >= LAST_LOOP) return { ok: false, error: 'sin-salida' };
  if (mark === 'retroceder' && state.loopIndex === 0) return { ok: false, error: 'sin-anterior' };
  state.exitMark = mark;
  return { ok: true };
}

// ¿Toca salir? Solo en el centro de un bloque y sin pelea: entra en el enlace. True si entró.
function exitTick(state) {
  const { exitMark, loopIndex, hero } = state;
  if (exitMark === 'salir' && hero.pathPos === EXITS[loopIndex]) {
    startLink(state, loopIndex + 1);
    return true;
  }
  if (exitMark === 'retroceder' && hero.pathPos === 0) {
    startLink(state, loopIndex - 1);
    return true;
  }
  return false;
}

// `bonuses`: lo que aporta la Ciudad (Torres y habilidades del castillo)
export function createRun({ seed = 1, bonuses } = {}) {
  const rngState = {
    rng: (typeof seed === 'string' ? seedFrom(seed) : seed) >>> 0,
  };
  const equipment = {};
  for (const slot of SLOTS) equipment[slot] = null;
  const state = {
    seed,
    rng: rngState.rng,
    bonuses: sanitizeBonuses(bonuses),
    loops: [createLoop(0)], // se empieza en el bucle 1
    loopIndex: 0,
    exitMark: null, // 'salir' | 'retroceder' | null
    bossMark: null, // 'mapa' | 'desafio' | null: jefe al que se enfrentará al llegar a su bloque
    duel: null, // { slot, pathIndex, boss } mientras pelea con un jefe en el camino
    guardians: EXITS.slice(0, LAST_LOOP).map(() => 0), // victorias sobre el Guardián de cada enlace
    tick: 0,
    day: 1,
    status: 'running',
    hero: {
      pathPos: 0,
      link: null, // { from, to, pos } mientras recorre un camino de enlace
      hp: HERO.maxHp,
      attackCd: 0,
      xp: 0,
      level: 1,
      traits: [],
      hits: 0, // golpes dados (Golpe giratorio)
      fightBlock: null, // índice del bloque donde pelea, o null
      charge: false, // Carga: el próximo golpe hace el doble
      shout: 0, // ticks que quedan de Grito de guerra
      buffTicks: 0, // ticks que quedan del Santuario
      poison: null, // { ticksLeft } o null
      breathLap: 0, // vuelta en que se usó Segundo aliento
      forja: 0, // golpes que quedan con la protección de la Fragua
      heartUsed: false, // el Corazón de piedra ya salvó al héroe
    },
    golden: [], // cartas doradas ya colocadas en la partida (1 de cada)
    pendingTraits: null, // ids ofrecidos al subir de nivel; mientras no sea null, tick no avanza
    traitQueue: 0,
    traitWait: 0, // ticks hasta ofrecer los rasgos ganados al vencer a un jefe
    nextId: 1,
    nextItemId: 1,
    hand: [...START_HAND],
    equipment,
    backpack: [],
    stats: { laps: 0, kills: 0 },
    events: [],
  };
  populateLoop(state);
  return state;
}

// Veneno: 1 daño por segundo mientras dure (sigue fuera de pelea). Devuelve false si mata.
function poisonTick(state) {
  const p = state.hero.poison;
  if (!p) return true;
  p.ticksLeft--;
  if (p.ticksLeft % CREATURE_VALUES.poisonEveryTicks === 0) {
    state.events.push({ type: 'hit', from: 'veneno', to: 'hero', amount: 1 });
    if (!damageHero(state, 1)) return false;
  }
  if (p.ticksLeft <= 0) {
    state.hero.poison = null;
    state.events.push({ type: 'poison', ticksLeft: 0 });
  }
  return true;
}

// Avanza 50 ms. No hace nada si la partida terminó o espera una elección de rasgo.
export function tick(state) {
  if (state.status !== 'running' || state.pendingTraits) return;
  state.tick++;
  if (state.traitWait > 0 && --state.traitWait === 0) nextOffer(state);
  if (state.tick % DAY_TICKS === 0) {
    state.day++;
    if (!state.hero.link && !state.duel) startDay(state); // ni en el enlace ni en un duelo
  }
  const hero = state.hero;
  if (hero.buffTicks > 0) hero.buffTicks--;
  if (!poisonTick(state)) return;

  const stats = heroStats(state);
  if (hero.link) {
    // En el enlace: sin criaturas ni torres. Con el Guardián delante hay duelo y se regenera
    // como en pelea; si no, como fuera de pelea
    const duel = hero.link.guard && hero.link.pos >= GUARDIAN.linkPos;
    if (!duel) hero.attackCd = Math.max(0, hero.attackCd - TICK_SECONDS);
    const regen = duel ? stats.regenFight : stats.regen;
    hero.hp = Math.min(stats.maxHp, hero.hp + regen * TICK_SECONDS);
    linkTick(state, stats.moveSpeed * TICK_SECONDS);
    return;
  }
  if (state.duel) {
    // Con un jefe: ni criaturas ni torres; se regenera como en pelea
    hero.hp = Math.min(stats.maxHp, hero.hp + stats.regenFight * TICK_SECONDS);
    duelTick(state);
    return;
  }
  const n = loopOf(state).map.path.length;
  const atCenter = Number.isInteger(hero.pathPos);
  const fighting = atCenter && creaturesAt(state, hero.pathPos).length > 0;

  if (fighting) {
    // Regeneración de ítems siempre; la de cartas de paisaje solo sin pelea
    hero.hp = Math.min(stats.maxHp, hero.hp + stats.regenFight * TICK_SECONDS);
    if (!fightTick(state, hero.pathPos)) return;
    towersTick(state);
    return;
  }

  if (atCenter && (startDuel(state) || exitTick(state))) return;
  hero.fightBlock = null;
  hero.attackCd = Math.max(0, hero.attackCd - TICK_SECONDS);
  hero.hp = Math.min(stats.maxHp, hero.hp + stats.regen * TICK_SECONDS);
  // Incluso con Baliza, el próximo centro debe resolverse antes de seguir avanzando.
  hero.pathPos = Math.min(Math.floor(hero.pathPos) + 1, hero.pathPos + stats.moveSpeed * TICK_SECONDS);
  if (hero.pathPos >= n) {
    hero.pathPos -= n;
    completeLap(state);
  }
  if (Number.isInteger(hero.pathPos)) onEnterBlock(state, hero.pathPos);
  towersTick(state);
}

export function applyAction(state, action) {
  if (state.status !== 'running') return { ok: false, error: 'partida-terminada' };
  if (!action || typeof action !== 'object') return { ok: false, error: 'accion-invalida' };
  if (state.hero.link && ['place', 'mark', 'boss'].includes(action.type)) {
    return { ok: false, error: 'en-camino' }; // en el enlace no hay bucle bajo los pies
  }
  let result;
  if (String(action.type).startsWith('admin:')) {
    result = applyAdmin(state, action);
  } else
    switch (action.type) {
      case 'place':
        result = placeCard(state, action.card, action.x, action.y);
        break;
      case 'equip':
        result = equip(state, action.item);
        break;
      case 'unequip':
        result = unequip(state, action.slot);
        break;
      case 'trait':
        result = chooseTrait(state, action.id);
        break;
      case 'mark':
        result = setMark(state, action.mark);
        break;
      case 'boss':
        result = callBoss(state, action.slot);
        break;
      case 'city': // al volver de la Ciudad
        state.bonuses = sanitizeBonuses(action.bonuses);
        result = { ok: true };
        break;
      default:
        return { ok: false, error: 'accion-invalida' };
    }
  // El equipo o las cartas pueden bajar la vida máxima
  const max = heroStats(state).maxHp;
  if (state.hero.hp > max) state.hero.hp = max;
  return result;
}

// Posición continua del héroe en BLOQUES. El centro del bloque (x, y) es (x + 0,5, y + 0,5);
// (dirX, dirY) es el vector unitario hacia el bloque siguiente del camino.
export function heroWorldPos(state) {
  if (state.hero.link) return linkWorldPos(state);
  const path = loopOf(state).map.path;
  const n = path.length;
  const i = Math.floor(state.hero.pathPos);
  const f = state.hero.pathPos - i;
  const a = path[i % n];
  const b = path[(i + 1) % n];
  const dirX = b.x - a.x;
  const dirY = b.y - a.y;
  return { x: a.x + 0.5 + dirX * f, y: a.y + 0.5 + dirY * f, dirX, dirY };
}

// Vacía y devuelve la cola de eventos.
export function drainEvents(state) {
  const events = state.events;
  state.events = [];
  return events;
}
