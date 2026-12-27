// Trampas del panel de administrador. Todas las acciones empiezan por `admin:` para que un
// servidor pueda rechazarlas sin conocerlas una a una.
import { CARD_IDS, CREATURES, RARITY_PROPS, WORLD_LOOPS, xpForNext } from './data.js';
import { heroStats, duelFoe } from './stats.js';
import { spawnCreature } from './combat.js';
import { rollItem, giveItem, giveCard, returnItem } from './loot.js';
import { gainXp } from './hero.js';
import { onEnterBlock } from './cards.js';
import { travelTo, completeLap } from './travel.js';
import { loopOf } from './loop.js';
import { LOOP_BOSSES } from './boss-data.js';
import { SLOTS_BOSS, setReady } from './boss-goals.js';

const SPAWN_AHEAD = 3; // bloques por delante del héroe

const OK = { ok: true };
const fail = (error) => ({ ok: false, error });

// Deja al héroe en la hoguera, fuera de cualquier pelea
function toCamp(state) {
  const hero = state.hero;
  state.duel = null; // el jefe sigue listo
  hero.pathPos = 0;
  hero.link = null;
  hero.fightBlock = null;
  hero.charge = false;
  hero.attackCd = 0;
}

const COMMANDS = {
  'admin:invincible': (state, { on }) => {
    state.hero.invincible = !!on;
    return OK;
  },
  'admin:heal': (state) => {
    state.hero.hp = heroStats(state).maxHp;
    const foe = duelFoe(state);
    if (foe?.venom) foe.venom = null;
    if (state.hero.poison) {
      state.hero.poison = null;
      state.events.push({ type: 'poison', ticksLeft: 0 });
    }
    return OK;
  },
  'admin:levelUp': (state) => {
    gainXp(state, xpForNext(state.hero.level) - state.hero.xp);
    return OK;
  },
  'admin:kill': (state) => {
    state.hero.hp = 0;
    state.status = 'dead';
    state.events.push({ type: 'heroDeath' });
    return OK;
  },
  'admin:card': (state, { card }) => {
    if (!CARD_IDS.includes(card)) return fail('carta-invalida');
    giveCard(state, card);
    return OK;
  },
  'admin:spawn': (state, { kind }) => {
    if (!Object.hasOwn(CREATURES, kind)) return fail('criatura-invalida');
    const n = loopOf(state).map.path.length;
    const from = Math.floor(state.hero.pathPos) + SPAWN_AHEAD;
    for (let k = 0; k < n; k++) {
      if (spawnCreature(state, kind, (from + k) % n)) return OK;
    }
    return fail('sin-sitio');
  },
  'admin:clearCreatures': (state) => {
    for (const c of loopOf(state).creatures) {
      state.events.push({ type: 'death', id: c.id, by: 'admin' });
      if (c.loot) {
        returnItem(state, c.loot);
        state.events.push({ type: 'recover', item: c.loot });
      }
    }
    loopOf(state).creatures = [];
    state.hero.fightBlock = null;
    return OK;
  },
  'admin:item': (state, { rarity }) => {
    if (!Object.hasOwn(RARITY_PROPS, rarity)) return fail('rareza-invalida');
    giveItem(state, rollItem(state, undefined, rarity));
    return OK;
  },
  'admin:skipLap': (state) => {
    toCamp(state);
    completeLap(state);
    onEnterBlock(state, 0);
    return OK;
  },
  // Deja listo a un jefe del bucle sin cumplir su objetivo (también para repetirlo)
  'admin:bossReady': (state, { slot }) => {
    if (!LOOP_BOSSES[state.loopIndex] || !SLOTS_BOSS.includes(slot)) return fail('jefe-invalido');
    setReady(state, slot);
    return OK;
  },
  'admin:goLoop': (state, { loop }) => {
    if (!Number.isInteger(loop) || loop < 0 || loop >= WORLD_LOOPS.length) {
      return fail('bucle-invalido');
    }
    travelTo(state, loop, 0);
    return OK;
  },
};

export function applyAdmin(state, action) {
  if (!Object.hasOwn(COMMANDS, action.type)) return fail('accion-invalida');
  return COMMANDS[action.type](state, action);
}
