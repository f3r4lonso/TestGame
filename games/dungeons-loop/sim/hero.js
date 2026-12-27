// El Guerrero: curación, daño recibido, experiencia, niveles y rasgos.
import { nextInt } from './rng.js';
import { HERO, TRAIT_IDS, TRAIT_VALUES, CARD_VALUES, xpForNext } from './data.js';
import { heroStats, hasTrait, duelFoe } from './stats.js';
import { loopOf } from './loop.js';

// Cura al héroe (sin pasar de la vida máxima). Emite `heal` con la cantidad realmente curada.
export function healHero(state, amount, source, extra = {}) {
  const hero = state.hero;
  const max = heroStats(state).maxHp;
  // Polvo de sal y Sed: el jefe del duelo puede recortar las curas
  const gained = Math.min(amount * (1 - (duelFoe(state)?.drought ?? 0)), Math.max(0, max - hero.hp));
  if (gained <= 0) return 0;
  hero.hp += gained;
  state.events.push({ type: 'heal', to: 'hero', source, amount: gained, ...extra });
  return gained;
}

// Fuerza bruta del próximo golpe del héroe (Santuario, Furia y Carga, que se gasta) y lo cuenta.
// Común a la pelea normal, al Guardián y a los jefes.
export function heroBlow(state, stats) {
  const hero = state.hero;
  let mult = 1;
  if (hero.buffTicks > 0) mult += CARD_VALUES.santuarioDamage;
  if (hasTrait(state, 'furia') && hero.hp < stats.maxHp * TRAIT_VALUES.furiaBelow) {
    mult += TRAIT_VALUES.furiaDamage;
  }
  let raw = stats.damage * mult;
  if (hero.charge) {
    raw *= 2;
    hero.charge = false;
  }
  hero.hits++;
  return raw;
}

// Daño recibido. Devuelve false si el héroe muere (status 'dead' + evento heroDeath).
export function damageHero(state, amount) {
  const hero = state.hero;
  if (hero.invincible) return true; // panel de administrador
  hero.hp -= amount;
  // Corazón de piedra: una vez por partida, un golpe mortal deja al héroe con el 30 %
  if (hero.hp <= 0 && state.golden.includes('corazon') && !hero.heartUsed) {
    hero.heartUsed = true;
    hero.hp = heroStats(state).maxHp * CARD_VALUES.corazonRevive;
    state.events.push({ type: 'heal', to: 'hero', source: 'corazon', amount: hero.hp });
    return true;
  }
  if (hero.hp <= 0) {
    state.status = 'dead';
    state.events.push({ type: 'heroDeath' });
    return false;
  }
  // Segundo aliento: 1 vez por vuelta, al bajar del 20 % de vida. Si la Sed lo anula, no se gasta
  if (hasTrait(state, 'aliento') && hero.breathLap !== loopOf(state).lap) {
    const max = heroStats(state).maxHp;
    if (hero.hp < max * TRAIT_VALUES.breathBelow) {
      const healed = healHero(state, max * TRAIT_VALUES.breathHeal, 'aliento');
      if (healed > 0) hero.breathLap = loopOf(state).lap;
    }
  }
  return true;
}

// Ticks que se retrasan los rasgos ganados al vencer a un jefe: la partida espera mientras se
// elige, y así antes se ve su caída con el héroe en marcha
export const REWARD_WAIT = 44;

// Abre una oferta de 3 rasgos distintos entre los no elegidos (o los que queden).
function openOffer(state) {
  const pool = TRAIT_IDS.filter((id) => !state.hero.traits.includes(id));
  if (pool.length === 0) return false;
  const picks = [];
  while (picks.length < 3 && pool.length > 0) {
    picks.push(pool.splice(nextInt(state, pool.length), 1)[0]);
  }
  state.pendingTraits = picks;
  state.events.push({ type: 'traitOffer', ids: [...picks] });
  return true;
}

// Suma experiencia; sube de nivel (+5 vida máx. y actual) y ofrece rasgos.
export function gainXp(state, amount) {
  const hero = state.hero;
  hero.xp += amount;
  while (hero.xp >= xpForNext(hero.level)) {
    hero.xp -= xpForNext(hero.level);
    hero.level++;
    const max = heroStats(state).maxHp;
    hero.hp = Math.min(max, hero.hp + HERO.levelHp);
    state.events.push({ type: 'levelUp', level: hero.level });
    if (state.pendingTraits || state.traitWait > 0) state.traitQueue++;
    else openOffer(state);
  }
}

// Abre la siguiente oferta en cola, si la hay
export function nextOffer(state) {
  while (state.traitQueue > 0 && !state.pendingTraits) {
    state.traitQueue--;
    openOffer(state);
  }
}

// Acción { type: 'trait', id }
export function chooseTrait(state, id) {
  if (!state.pendingTraits) return { ok: false, error: 'sin-oferta' };
  if (!state.pendingTraits.includes(id)) return { ok: false, error: 'rasgo-invalido' };
  state.hero.traits.push(id);
  state.pendingTraits = null;
  state.events.push({ type: 'traitPicked', id });
  nextOffer(state);
  return { ok: true };
}
