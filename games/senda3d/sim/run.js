// Partida: creación, tick, acciones y posición del héroe (en bloques).
import { nextInt, seedFrom } from './rng.js';
import { generateLoopWith } from './map.js';
import { HERO, START_HAND, SLOTS, WILD, DAY_TICKS, TICK_SECONDS, CREATURE_VALUES } from './data.js';
import { heroStats } from './stats.js';
import { spawnCreature, creaturesAt, fightTick } from './combat.js';
import { towersTick } from './towers.js';
import { placeCard, startDay, onEnterBlock } from './cards.js';
import { equip, unequip } from './loot.js';
import { healHero, damageHero, chooseTrait } from './hero.js';

export { startDay };

export function createRun({ seed = 1 } = {}) {
  const rngState = { rng: (typeof seed === 'string' ? seedFrom(seed) : seed) >>> 0 };
  const map = generateLoopWith(rngState);
  const equipment = {};
  for (const slot of SLOTS) equipment[slot] = null;
  const state = {
    seed,
    rng: rngState.rng,
    map,
    tick: 0,
    day: 1,
    lap: 1,
    status: 'running',
    hero: {
      pathPos: 0,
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
    },
    pendingTraits: null, // ids ofrecidos al subir de nivel; mientras no sea null, tick no avanza
    traitQueue: 0,
    creatures: [],
    nextId: 1,
    nextItemId: 1,
    hand: [...START_HAND],
    tiles: [],
    equipment,
    backpack: [],
    stats: { laps: 0, kills: 0 },
    events: [],
  };
  const n = map.path.length;
  for (let i = 0; i < WILD.initialSpiders; i++) {
    for (;;) {
      const idx = WILD.safePathBlocks + nextInt(state, n - WILD.safePathBlocks);
      if (spawnCreature(state, 'arana', idx)) break;
    }
  }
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
  if (state.tick % DAY_TICKS === 0) {
    state.day++;
    startDay(state);
  }
  const hero = state.hero;
  if (hero.buffTicks > 0) hero.buffTicks--;
  if (!poisonTick(state)) return;

  const stats = heroStats(state);
  const n = state.map.path.length;
  const atCenter = Number.isInteger(hero.pathPos);
  const fighting = atCenter && creaturesAt(state, hero.pathPos).length > 0;

  if (fighting) {
    // Regeneración de ítems siempre; la de cartas de paisaje solo sin pelea
    hero.hp = Math.min(stats.maxHp, hero.hp + stats.regenFight * TICK_SECONDS);
    if (!fightTick(state, hero.pathPos)) return;
    towersTick(state);
    return;
  }

  hero.fightBlock = null;
  hero.attackCd = Math.max(0, hero.attackCd - TICK_SECONDS);
  hero.hp = Math.min(stats.maxHp, hero.hp + stats.regen * TICK_SECONDS);
  hero.pathPos += stats.moveSpeed * TICK_SECONDS;
  if (hero.pathPos >= n) {
    hero.pathPos -= n;
    state.lap++;
    state.stats.laps++;
    healHero(state, HERO.campfireHeal * stats.maxHp, 'hoguera');
    state.events.push({ type: 'lap', lap: state.lap });
  }
  if (Number.isInteger(hero.pathPos)) onEnterBlock(state, hero.pathPos);
  towersTick(state);
}

export function applyAction(state, action) {
  if (state.status !== 'running') return { ok: false, error: 'partida-terminada' };
  if (!action || typeof action !== 'object') return { ok: false, error: 'accion-invalida' };
  let result;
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
  const path = state.map.path;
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
