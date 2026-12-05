// Estado de la expedición y avance por ticks (100 ms). Módulo puro: sin DOM,
// sin reloj, sin Math.random. El estado es JSON plano.
import { generateLoop } from './loop-map.js';
import { addCard, heroStats, placeCard, spawnDaily, spawnStartingMoths } from './cards.js';
import { combatTick, poisonTick, startFight } from './combat.js';
import { CAMP_HEAL, HEROES, STARTING_HAND, STEPS_PER_DAY, TICKS_PER_STEP } from './data.js';
import { initHeroState, skillTick, useSkill } from './heroes.js';
import { equipItem, retreat } from './items.js';

export function createRun({ seed, hero }) {
  const base = HEROES[hero];
  if (!base) throw new Error('héroe desconocido: ' + hero);
  const map = generateLoop(seed);
  const state = {
    seed: seed >>> 0,
    rng: seed >>> 0,
    tick: 0,
    map,
    heroId: hero,
    hero: { ...base },
    pos: 0,
    step: 0,
    lap: 1,
    day: 1,
    tilesWalked: 0,
    board: {},
    enemies: {},
    bossSummoned: false,
    hand: [],
    inventory: [],
    equipment: { weapon: null, armor: null, shield: null, ring: null },
    resources: 0,
    bossCounter: 0,
    fight: null,
    status: 'running',
    log: [],
  };
  initHeroState(state);
  for (const card of STARTING_HAND) addCard(state, card);
  spawnStartingMoths(state);
  return state;
}

// Avanza la simulación 100 ms.
export function tick(state) {
  if (state.status !== 'running') return;
  state.tick++;
  skillTick(state);
  poisonTick(state);
  if (state.status !== 'running') return;
  if (state.fight) {
    combatTick(state);
    return;
  }
  state.step++;
  if (state.step < TICKS_PER_STEP) return;
  state.step = 0;
  state.pos = (state.pos + 1) % state.map.path.length;
  state.tilesWalked++;
  const day = 1 + Math.floor(state.tilesWalked / STEPS_PER_DAY);
  if (day !== state.day) {
    state.day = day;
    spawnDaily(state);
  }
  const h = state.hero;
  if (state.pos === 0) {
    // Hoguera: nueva vuelta y 20 % de vida.
    state.lap++;
    // Cada Lago suma su regeneración (% de vida máx.) a la cura de la hoguera.
    const regen = heroStats(state).regen;
    h.hp = Math.min(h.maxHp, h.hp + Math.round(CAMP_HEAL * h.maxHp) + Math.round(regen * h.maxHp));
  } else {
    const cell = state.board[state.map.path[state.pos].x + ',' + state.map.path[state.pos].y];
    // Hoguera Menor: cura 10 %, no cuenta como vuelta.
    if (cell && cell.card === 'hoguera') h.hp = Math.min(h.maxHp, h.hp + Math.round(0.1 * h.maxHp));
  }
  startFight(state);
}

// Acciones del jugador.
export function applyAction(state, action) {
  if (state.status !== 'running') return { ok: false, error: 'la expedición terminó' };
  if (action && action.type === 'place') return placeCard(state, action.card, action.x, action.y);
  if (action && action.type === 'skill') return useSkill(state);
  if (action && action.type === 'equip') return equipItem(state, action.item);
  if (action && action.type === 'retreat') return retreat(state);
  return { ok: false, error: 'acción desconocida' };
}
