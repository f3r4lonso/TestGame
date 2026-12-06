// Estadísticas del héroe: base + nivel + cartas de paisaje + equipo + rasgos.
import { HERO, CARD_VALUES, TRAIT_VALUES } from './data.js';
import { touches8 } from './map.js';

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
  return state.tiles.some((o) => o.card === 'pantano' && touches8(bosque, o));
}

// ¿Hay un Pantano en el bloque `pathIndex` tocado por un Bosque? (Sapos con botín del 60 %)
export function rottenSwampAt(state, pathIndex) {
  return state.tiles.some(
    (t) =>
      t.card === 'pantano' &&
      t.pathIndex === pathIndex &&
      state.tiles.some((b) => b.card === 'bosque' && touches8(b, t)),
  );
}

export function heroStats(state) {
  const level = state.hero.level;
  let maxHp = HERO.maxHp + HERO.levelHp * (level - 1);
  let damage = HERO.damage;
  let armor = HERO.armor;
  let attackSpeed = 0; // fracción añadida
  let regenItems = 0;
  let regenTiles = 0;
  let regenPenalty = 0;

  const tiles = state.tiles;
  for (const t of tiles) {
    if (t.card === 'montana') maxHp += CARD_VALUES.montanaHp;
    else if (t.card === 'pradera') {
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
    } else if (t.card === 'desierto') regenPenalty += CARD_VALUES.desiertoRegen;
  }
  for (const size of mountainGroups(tiles)) {
    if (size >= CARD_VALUES.cordilleraMin) maxHp += CARD_VALUES.cordilleraHp * size;
  }

  for (const item of Object.values(state.equipment)) {
    if (!item) continue;
    for (const p of item.props) {
      if (p.stat === 'damage') damage += p.value;
      else if (p.stat === 'maxHp') maxHp += p.value;
      else if (p.stat === 'armor') armor += p.value;
      else if (p.stat === 'attackSpeed') attackSpeed += p.value;
      else if (p.stat === 'regen') regenItems += p.value;
    }
  }
  if (hasTrait(state, 'piel')) armor += TRAIT_VALUES.armor;

  return {
    level,
    maxHp,
    damage,
    armor,
    attacksPerSecond: HERO.attacksPerSecond * (1 + attackSpeed),
    moveSpeed: HERO.moveSpeed,
    regenItems,
    regenTiles,
    regenPenalty,
    // Regeneración fuera de pelea (nunca negativa) y durante la pelea (solo ítems)
    regen: Math.max(0, regenItems + regenTiles - regenPenalty),
    regenFight: Math.max(0, regenItems - regenPenalty),
  };
}
