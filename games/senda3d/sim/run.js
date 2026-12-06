// Partida: creación, tick, acciones y posición del héroe.
import { nextInt, seedFrom } from './rng.js';
import { generateLoopWith } from './map.js';
import { HERO, START_HAND, SLOTS, WILD, DAY_TICKS, TICK_SECONDS } from './data.js';
import { heroStats } from './stats.js';
import { spawnCreature, creaturesAt, fightTick } from './combat.js';
import { placeCard, startDay } from './cards.js';
import { equip, unequip } from './loot.js';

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
    hero: { pathPos: 0, hp: HERO.maxHp, attackCd: 0 },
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
      const idx = WILD.safePathTiles + nextInt(state, n - WILD.safePathTiles);
      if (spawnCreature(state, 'arana', idx)) break;
    }
  }
  return state;
}

// Avanza 50 ms.
export function tick(state) {
  if (state.status !== 'running') return;
  state.tick++;
  if (state.tick % DAY_TICKS === 0) {
    state.day++;
    startDay(state);
  }
  const hero = state.hero;
  const stats = heroStats(state);
  const n = state.map.path.length;
  const atCenter = Number.isInteger(hero.pathPos);
  const fighting = atCenter && creaturesAt(state, hero.pathPos).length > 0;

  if (fighting) {
    // Regeneración de ítems siempre; la de Pradera solo sin pelea
    hero.hp = Math.min(stats.maxHp, hero.hp + stats.regenItems * TICK_SECONDS);
    fightTick(state, hero.pathPos);
    return;
  }

  hero.attackCd = Math.max(0, hero.attackCd - TICK_SECONDS);
  hero.hp = Math.min(stats.maxHp, hero.hp + stats.regen * TICK_SECONDS);
  hero.pathPos += stats.moveSpeed * TICK_SECONDS;
  if (hero.pathPos >= n) {
    hero.pathPos -= n;
    state.lap++;
    state.stats.laps++;
    hero.hp = Math.min(stats.maxHp, hero.hp + HERO.campfireHeal * stats.maxHp);
    state.events.push({ type: 'lap', lap: state.lap });
  }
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
    default:
      return { ok: false, error: 'accion-invalida' };
  }
  // El equipo o las cartas pueden bajar la vida máxima
  const max = heroStats(state).maxHp;
  if (state.hero.hp > max) state.hero.hp = max;
  return result;
}

// Posición continua del héroe en unidades de casilla. El centro de la casilla (x, y)
// es (x + 0,5, y + 0,5); (dirX, dirY) es el vector unitario hacia la casilla siguiente.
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
