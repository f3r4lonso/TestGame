// Estadísticas del héroe: base + casillas de paisaje + equipo.
import { HERO, CARD_VALUES } from './data.js';
import { touches8 } from './map.js';

export function heroStats(state) {
  let maxHp = HERO.maxHp;
  let damage = HERO.damage;
  let armor = HERO.armor;
  let attackSpeed = 0; // fracción añadida
  let regenItems = 0;
  let regenTiles = 0;

  const tiles = state.tiles;
  for (const t of tiles) {
    if (t.card === 'montana') {
      maxHp += CARD_VALUES.montanaHp;
      for (const o of tiles) {
        // cada pareja de Montañas contiguas cuenta una vez (+3)
        if (
          o !== t &&
          o.card === 'montana' &&
          touches8(t, o) &&
          tiles.indexOf(o) < tiles.indexOf(t)
        ) {
          maxHp += CARD_VALUES.cordilleraHp;
        }
      }
    } else if (t.card === 'pradera') {
      regenTiles += CARD_VALUES.praderaRegen;
    } else if (t.card === 'bosque') {
      attackSpeed += CARD_VALUES.bosqueSpeed;
      if (tiles.some((o) => o.card === 'pradera' && touches8(t, o))) {
        attackSpeed += CARD_VALUES.bosquePraderaSpeed;
      }
    }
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

  return {
    maxHp,
    damage,
    armor,
    attacksPerSecond: HERO.attacksPerSecond * (1 + attackSpeed),
    moveSpeed: HERO.moveSpeed,
    regenItems,
    regenTiles,
    regen: regenItems + regenTiles,
  };
}
