// Guardián del paso: duelo en el primer bloque de un enlace hacia delante. Al vencerlo se abre
// el bucle siguiente (la primera vez) y la próxima vez que se cruce será más fuerte. Si el bucle
// tiene Guardián propio (LOOP_BOSSES) pelea con el motor de jefes; si no, el caballero provisional.
import { nextFloat } from './rng.js';
import { GUARDIAN, TICK_SECONDS, TRAIT_VALUES } from './data.js';
import { heroStats, hasTrait } from './stats.js';
import { healHero, damageHero, gainXp, heroBlow, REWARD_WAIT } from './hero.js';
import { LOOP_BOSSES } from './boss-data.js';
import { createBoss, bossTick } from './boss.js';
import { rollItem, giveItem, giveCard } from './loot.js';
import { unlockLoop } from './travel.js';

// Fuerza del Guardián del enlace `link` (0 = 1→2) según las veces que ya se le venció
const scaleOf = (state, link) =>
  (1 + GUARDIAN.perLink * link) * (1 + GUARDIAN.perDefeat * state.guardians[link]);

export function createGuardian(state, link) {
  const k = scaleOf(state, link);
  const own = LOOP_BOSSES[link]?.guardian;
  if (own) return createBoss(state, own, k);
  const hp = Math.round(GUARDIAN.hp * k);
  return {
    kind: 'caballero',
    hp,
    maxHp: hp,
    damage: Math.round(GUARDIAN.damage * k),
    armor: GUARDIAN.armor,
    aps: GUARDIAN.aps,
    cd: 1 / GUARDIAN.aps,
    healCd: GUARDIAN.healEvery,
    cast: 0, // segundos que le quedan de preparación (0 = no está casteando)
    castKind: null, // 'slam' (Embestida) | 'heal' (Aliento de piedra)
    hits: 0, // golpes dados (Embestida)
    started: false,
  };
}

// Golpe del héroe al Guardián (mismos modificadores que en una pelea normal)
function heroStrike(state, stats, g) {
  const hero = state.hero;
  const raw = heroBlow(state, stats);
  const amount = Math.max(1, raw - g.armor);
  g.hp -= amount;
  state.events.push({ type: 'hit', from: 'hero', to: 'guardian', amount });
  hero.attackCd += 1 / stats.attacksPerSecond;
  if (hasTrait(state, 'sed')) healHero(state, amount * TRAIT_VALUES.lifesteal, 'sed');
}

// Golpe del Guardián; la Embestida llega con `heavy`. Devuelve false si el héroe muere.
function guardianStrike(state, stats, g, heavy) {
  const hero = state.hero;
  let mult = heavy ? GUARDIAN.chargeMult : 1;
  if (hero.shout > 0) mult *= TRAIT_VALUES.shoutFactor;
  const amount = Math.max(1, g.damage * mult - stats.armor);
  g.cd += 1 / g.aps;
  const ev = { type: 'hit', from: 'guardian', to: 'hero', amount, hpBefore: hero.hp };
  if (heavy) ev.heavy = true;
  state.events.push(ev);
  if (!damageHero(state, amount)) return false;
  if (hasTrait(state, 'contra') && nextFloat(state) < TRAIT_VALUES.counterChance) {
    g.hp -= amount; // mismo daño, ignora armadura
    state.events.push({ type: 'hit', from: 'hero', to: 'guardian', amount, counter: true });
  }
  return true;
}

// Empieza una acción con preparación visible. Mientras dura, el Guardián no ataca.
function startCast(state, g, kind, duration) {
  g.castKind = kind;
  g.cast = duration;
  state.events.push({ type: 'guardianCast', kind, duration });
}

// Aliento de piedra: recupera una fracción de su vida máxima, sin pasar del tope.
function healGuardian(state, g) {
  const amount = Math.min(g.maxHp - g.hp, Math.round(g.maxHp * GUARDIAN.healPct));
  if (amount <= 0) return;
  g.hp += amount;
  g.cd = Math.max(0, g.cd) + 1 / g.aps; // la cura consume el turno
  state.events.push({ type: 'guardianHeal', amount, hp: g.hp, maxHp: g.maxHp });
}

function defeat(state, ownXp) {
  const link = state.hero.link;
  const index = Math.min(link.from, link.to);
  const xp = ownXp ?? Math.round(GUARDIAN.xp * scaleOf(state, index)); // la fuerza con la que peleó
  const wins = ++state.guardians[index];
  link.guard = null;
  state.events.push({ type: 'guardianDefeated', link: index, wins });
  const rarity = nextFloat(state) < GUARDIAN.epicChance ? 'epica' : 'rara';
  giveItem(state, rollItem(state, undefined, rarity));
  giveCard(state);
  const fresh = !state.loops[link.to];
  unlockLoop(state, link.to);
  if (fresh) state.events.push({ type: 'unlock', loop: link.to });
  state.traitWait = REWARD_WAIT;
  gainXp(state, xp);
}

// Un tick de duelo. Devuelve false si el héroe muere.
export function guardianTick(state) {
  const hero = state.hero;
  const link = hero.link;
  const g = link.guard;
  if (g.id) {
    const result = bossTick(state, g);
    if (result === 'vencido') defeat(state, g.xp);
    return result !== 'muerto';
  }
  const stats = heroStats(state);
  if (!g.started) {
    g.started = true;
    hero.charge = hasTrait(state, 'carga');
    hero.shout = hasTrait(state, 'grito') ? TRAIT_VALUES.shoutTicks : 0;
    state.events.push({ type: 'guardianStart', link: link.from, name: GUARDIAN.name });
  }
  hero.attackCd -= TICK_SECONDS;
  if (hero.attackCd <= 1e-9) heroStrike(state, stats, g);
  if (g.hp > 0) {
    if (g.cast > 0) {
      // Resuelve la preparación: la Embestida pega o el Aliento de piedra cura
      g.cast -= TICK_SECONDS;
      if (g.cast <= 1e-9) {
        const kind = g.castKind;
        g.cast = 0;
        g.castKind = null;
        if (kind === 'heal') healGuardian(state, g);
        else if (!guardianStrike(state, stats, g, true)) return false;
      }
    } else {
      g.cd -= TICK_SECONDS;
      g.healCd = Math.max(0, g.healCd - TICK_SECONDS);
      if (g.healCd <= 1e-9 && g.hp < g.maxHp * GUARDIAN.healBelow) {
        g.healCd = GUARDIAN.healEvery;
        startCast(state, g, 'heal', GUARDIAN.healCast);
      } else if (g.cd <= 1e-9) {
        g.hits++;
        if (g.hits % GUARDIAN.chargeEvery === 0) startCast(state, g, 'slam', GUARDIAN.castTime);
        else if (!guardianStrike(state, stats, g, false)) return false;
      }
    }
  }
  if (hero.shout > 0) hero.shout--;
  if (g.hp <= 0) defeat(state);
  return true;
}
