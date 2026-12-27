// Estadísticas del héroe: base + nivel + cartas de paisaje + equipo + rasgos.
import { HERO, CARD_VALUES, TRAIT_VALUES } from './data.js';
import { touches8 } from './map.js';
import { loopOf } from './loop.js';

export const hasTrait = (state, id) => state.hero.traits.includes(id);

// Grupos de Montañas conectadas ortogonalmente (4 vecinos). Devuelve los tamaños.
export function mountainGroups(tiles) {
  const mts = tiles.filter((t) => t.card === 'montana');
  const seen = new Set();
  const sizes = [];
  for (const m of mts) {
    if (seen.has(m)) continue;
    let size = 0;
    const stack = [m];
    seen.add(m);
    while (stack.length) {
      const cur = stack.pop();
      size++;
      for (const o of mts) {
        if (!seen.has(o) && Math.abs(o.x - cur.x) + Math.abs(o.y - cur.y) === 1) {
          seen.add(o);
          stack.push(o);
        }
      }
    }
    sizes.push(size);
  }
  return sizes;
}

// ¿Este Bosque toca un Pantano? Entonces está podrido.
export function isRotten(state, bosque) {
  return loopOf(state).tiles.some((o) => o.card === 'pantano' && touches8(bosque, o));
}

// ¿Hay un Pantano en el bloque `pathIndex` tocado por un Bosque? (Sapos con botín del 60 %)
export function rottenSwampAt(state, pathIndex) {
  return loopOf(state).tiles.some(
    (t) =>
      t.card === 'pantano' &&
      t.pathIndex === pathIndex &&
      loopOf(state).tiles.some((b) => b.card === 'bosque' && touches8(b, t)),
  );
}

// Jefe o Guardián contra el que se bate el héroe, o null
export const duelFoe = (state) => state.duel?.boss ?? state.hero.link?.guard ?? null;

export function heroStats(state) {
  const level = state.hero.level;
  let maxHp = HERO.maxHp + HERO.levelHp * (level - 1);
  let damage = HERO.damage;
  let armor = HERO.armor;
  let attackSpeed = 0; // fracción añadida
  let regenItems = 0;
  let regenTiles = 0;
  let regenPenalty = 0;
  let balizaActiva = false;

  const { tiles: all, map } = loopOf(state);
  // «Talar el paisaje»: el jefe del duelo puede tener anulada una carta
  const foe = duelFoe(state);
  const muted = foe?.muted;
  const tiles = muted ? all.filter((t) => t.card !== muted) : all;
  const origen = state.hero.link ? null : map.path[Math.floor(state.hero.pathPos)];
  for (const t of tiles) {
    if (t.card === 'montana') maxHp += CARD_VALUES.montanaHp;
    else if (t.card === 'roca') {
      maxHp += CARD_VALUES.rocaHp;
      for (const o of tiles) {
        if (o.card === 'montana' && Math.abs(t.x - o.x) + Math.abs(t.y - o.y) === 1) {
          maxHp += CARD_VALUES.rocaHpPorMontana;
        }
      }
    } else if (t.card === 'pradera') {
      regenTiles += CARD_VALUES.praderaRegen;
      if (tiles.some((o) => o.card === 'lago' && touches8(t, o))) {
        regenTiles += CARD_VALUES.vergelRegen;
      }
    } else if (t.card === 'lago') regenTiles += CARD_VALUES.lagoRegen;
    else if (t.card === 'bosque') {
      if (!isRotten(state, t)) {
        attackSpeed += CARD_VALUES.bosqueSpeed;
        if (tiles.some((o) => o.card === 'pradera' && touches8(t, o))) {
          attackSpeed += CARD_VALUES.bosquePraderaSpeed;
        }
      }
    } else if (t.card === 'desierto') {
      // El Río que lo toca le quita la penalización
      if (!tiles.some((o) => o.card === 'rio' && touches8(t, o))) {
        regenPenalty += CARD_VALUES.desiertoRegen;
      }
    } else if (t.card === 'baliza' && origen && touches8(t, origen)) balizaActiva = true;
    else if (t.card === 'zarzal') {
      attackSpeed += CARD_VALUES.zarzalSpeed;
      if (tiles.some((o) => o.card === 'bosque' && touches8(t, o))) armor += CARD_VALUES.zarzalArmor;
    } else if (t.card === 'rio') {
      regenTiles += CARD_VALUES.rioRegen;
      for (const o of tiles) {
        if (o.card === 'pradera' && touches8(t, o)) regenTiles += CARD_VALUES.rioPraderaRegen;
      }
    } else if (t.card === 'seto') regenTiles += CARD_VALUES.jardinRegen;
  }
  if (state.golden?.includes('corazon')) {
    const bonus = Math.floor(state.stats.kills / CARD_VALUES.corazonKills) * CARD_VALUES.corazonHp;
    maxHp += Math.min(bonus, CARD_VALUES.corazonHpCap);
  }
  for (const size of mountainGroups(tiles)) {
    if (size >= CARD_VALUES.cordilleraMin) maxHp += CARD_VALUES.cordilleraHp * size;
  }

  for (const item of Object.values(state.equipment)) {
    if (!item) continue;
    for (const p of item.props) {
      if (p.stat === 'damage') damage += item.slot === 'arma' ? p.value * (1 - (foe?.soft ?? 0)) : p.value; // Arma al rojo
      else if (p.stat === 'maxHp') maxHp += p.value;
      else if (p.stat === 'armor') armor += p.value;
      else if (p.stat === 'attackSpeed') attackSpeed += p.value;
      else if (p.stat === 'regen') regenItems += p.value;
    }
  }
  if (hasTrait(state, 'piel')) armor += TRAIT_VALUES.armor;
  if (foe?.sunder) armor = Math.max(0, armor - foe.sunder); // Tenaza

  return {
    level,
    maxHp,
    damage,
    armor,
    attacksPerSecond: HERO.attacksPerSecond * (1 + attackSpeed) * (1 - (foe?.slow ?? 0)), // Hilo pegajoso
    moveSpeed: HERO.moveSpeed * (balizaActiva ? 1 + CARD_VALUES.balizaSpeed : 1),
    regenItems,
    regenTiles,
    regenPenalty,
    // Regeneración fuera de pelea (nunca negativa) y durante la pelea (solo ítems)
    regen: Math.max(0, regenItems + regenTiles - regenPenalty),
    regenFight: Math.max(0, regenItems - regenPenalty) * (1 - (foe?.drought ?? 0)),
  };
}
