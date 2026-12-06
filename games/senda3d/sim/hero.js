// El Guerrero: curación, daño recibido, experiencia, niveles y rasgos.
import { nextInt } from './rng.js';
import { HERO, TRAIT_IDS, TRAIT_VALUES, xpForNext } from './data.js';
import { heroStats, hasTrait } from './stats.js';

// Cura al héroe (sin pasar de la vida máxima). Emite `heal` con la cantidad realmente curada.
export function healHero(state, amount, source, extra = {}) {
  const hero = state.hero;
  const max = heroStats(state).maxHp;
  const gained = Math.min(amount, Math.max(0, max - hero.hp));
  if (gained <= 0) return 0;
  hero.hp += gained;
  state.events.push({ type: 'heal', to: 'hero', source, amount: gained, ...extra });
  return gained;
}

// Daño recibido. Devuelve false si el héroe muere (status 'dead' + evento heroDeath).
export function damageHero(state, amount) {
  const hero = state.hero;
  hero.hp -= amount;
  if (hero.hp <= 0) {
    state.status = 'dead';
    state.events.push({ type: 'heroDeath' });
    return false;
  }
  // Segundo aliento: 1 vez por vuelta, al bajar del 20 % de vida
  if (hasTrait(state, 'aliento') && hero.breathLap !== state.lap) {
    const max = heroStats(state).maxHp;
    if (hero.hp < max * TRAIT_VALUES.breathBelow) {
      hero.breathLap = state.lap;
      healHero(state, max * TRAIT_VALUES.breathHeal, 'aliento');
    }
  }
  return true;
}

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
    if (state.pendingTraits) state.traitQueue++;
    else openOffer(state);
  }
}

// Acción { type: 'trait', id }
export function chooseTrait(state, id) {
  if (!state.pendingTraits) return { ok: false, error: 'sin-oferta' };
  if (!state.pendingTraits.includes(id)) return { ok: false, error: 'rasgo-invalido' };
  state.hero.traits.push(id);
  state.pendingTraits = null;
  state.events.push({ type: 'traitPicked', id });
  while (state.traitQueue > 0 && !state.pendingTraits) {
    state.traitQueue--;
    openOffer(state);
  }
  return { ok: true };
}
