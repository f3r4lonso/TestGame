// Jefes opcionales de cada bucle: progreso de su objetivo, cuándo están listos, dónde esperan y
// su duelo en el camino. Qué jefes hay y qué piden son datos (LOOP_BOSSES).
import { SCALE_PER_LAP } from './data.js';
import { BOSSES, LOOP_BOSSES } from './boss-data.js';
import { createBoss, bossTick } from './boss.js';
import { rollItem, giveItem, giveCard } from './loot.js';
import { gainXp, REWARD_WAIT } from './hero.js';
import { loopOf } from './loop.js';
import { isRotten } from './stats.js';
import { touches8 } from './map.js';

export const SLOTS_BOSS = ['mapa', 'desafio'];
const REWARD_CARDS = 2;

const rotten = (state, tiles) => tiles.filter((t) => t.card === 'bosque' && isRotten(state, t));

// Tipos de objetivo: cuánto piden, cuánto se lleva y, si el jefe espera junto a sus cartas
// (`home`), en cuáles
const GOALS = {
  // Cartas colocadas en una fracción del mapa (los setos del Jardín no son cartas)
  cubrir: {
    target: ({ percent }, { map }) => Math.ceil(percent * map.width * map.height),
    progress: (_, { tiles }) => tiles.filter((t) => t.card !== 'seto').length,
  },
  // `count` cartas de una familia; con `without`, no se cumple mientras haya alguna de esas
  cartas: {
    target: ({ count }) => count,
    progress: ({ cards, without = [], count }, { tiles }) => {
      const n = tiles.filter((t) => cards.includes(t.card)).length;
      return tiles.some((t) => without.includes(t.card)) ? Math.min(n, count - 1) : n;
    },
    home: ({ cards }, { tiles }) => tiles.filter((t) => cards.includes(t.card)),
  },
  // `count` Bosques podridos (los que tocan un Pantano); espera en el Pantano del primero
  podridos: {
    target: ({ count }) => count,
    progress: (_, { tiles }, state) => rotten(state, tiles).length,
    home: (_, { tiles }, state) => {
      const [first] = rotten(state, tiles);
      return tiles.filter((t) => t.card === 'pantano' && first && touches8(first, t));
    },
  },
  // `count` ítems fundidos en las Fraguas de este bucle; espera junto a la primera
  fundir: {
    target: ({ count }) => count,
    progress: (_, { forged }) => forged,
    home: (_, { tiles }) => tiles.filter((t) => t.card === 'fragua'),
  },
};

const bossesOf = (state) => LOOP_BOSSES[state.loopIndex];

// [{ slot, boss, name, where, label, progress, target, status }]; vacío si el bucle no tiene jefes
export function bossGoals(state) {
  const data = bossesOf(state);
  if (!data) return [];
  const loop = loopOf(state);
  return SLOTS_BOSS.map((slot) => {
    const { boss, where, goal } = data[slot];
    const status = loop.bosses[slot];
    const target = GOALS[goal.type].target(goal, loop);
    const progress = status === 'pendiente' ? Math.min(target, GOALS[goal.type].progress(goal, loop, state)) : target;
    // Una Tormenta puede llevarse la carta junto a la que esperaba (ver bossBlock)
    const homeless = GOALS[goal.type].home?.(goal, loop, state).length === 0;
    const place = status === 'listo' && homeless ? 'al salir del campamento' : where;
    return { slot, boss, name: BOSSES[boss].name, where: place, label: goal.label, progress, target, status };
  });
}

export function setReady(state, slot) {
  loopOf(state).bosses[slot] = 'listo';
  state.events.push({ type: 'bossReady', slot, name: BOSSES[bossesOf(state)[slot].boss].name });
}

// Tras colocar una carta o fundir un ítem: un objetivo cumplido ya no se pierde
export function checkGoals(state) {
  for (const g of bossGoals(state)) {
    if (g.status === 'pendiente' && g.progress >= g.target) setReady(state, g.slot);
  }
}

// Bloque del camino donde espera: el del mapa, en el campamento; el de desafío, en la primera
// carta de camino de su objetivo o, si no hay, en el camino más cercano a la primera de ellas
export function bossBlock(state, slot) {
  if (slot === 'mapa') return 0;
  const loop = loopOf(state);
  const { map } = loop;
  const { goal } = bossesOf(state)[slot];
  const own = GOALS[goal.type].home(goal, loop, state);
  const onPath = own.find((t) => t.pathIndex !== null);
  if (onPath) return onPath.pathIndex;
  if (!own.length) return 1;
  let best = 1;
  let bestD = Infinity;
  for (let i = 1; i < map.path.length; i++) {
    const d = Math.hypot(map.path[i].x - own[0].x, map.path[i].y - own[0].y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// Acción { type: 'boss', slot }: el héroe se enfrentará a él al llegar a su bloque (null cancela)
export function callBoss(state, slot) {
  if (state.duel) return { ok: false, error: 'en-duelo' };
  if (slot !== null && (!SLOTS_BOSS.includes(slot) || loopOf(state).bosses?.[slot] !== 'listo')) {
    return { ok: false, error: 'jefe-no-listo' };
  }
  state.bossMark = slot;
  return { ok: true };
}

// El héroe está en el centro de un bloque despejado: ¿empieza el duelo? True si empezó.
export function startDuel(state) {
  const slot = state.bossMark;
  const { pathPos } = state.hero;
  if (!slot || pathPos !== bossBlock(state, slot)) return false;
  const scale = 1 + SCALE_PER_LAP * (loopOf(state).lap - 1);
  state.duel = { slot, pathIndex: pathPos, boss: createBoss(state, bossesOf(state)[slot].boss, scale) };
  state.bossMark = null;
  state.hero.fightBlock = null;
  return true;
}

// Un tick del duelo en el camino; al ganar reparte el premio
export function duelTick(state) {
  const { slot, boss } = state.duel;
  if (bossTick(state, boss) !== 'vencido') return;
  state.duel = null;
  state.hero.charge = false;
  loopOf(state).bosses[slot] = 'vencido';
  giveItem(state, rollItem(state, undefined, 'epica'));
  for (let i = 0; i < REWARD_CARDS; i++) giveCard(state);
  state.traitWait = REWARD_WAIT;
  gainXp(state, boss.xp);
}
