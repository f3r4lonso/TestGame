// Torres de vigía: entidades de la simulación (losetas `torre` con su propio enfriamiento).
import { CARD_VALUES } from './data.js';
import { touches8 } from './map.js';
import { killCreature } from './combat.js';

// Radio de la torre en bloques: 2, o 3 si toca una Montaña
export function towerRadius(state, tower) {
  const mountain = state.tiles.some((t) => t.card === 'montana' && touches8(t, tower));
  return mountain ? CARD_VALUES.torreRadiusMountain : CARD_VALUES.torreRadius;
}

// Cada torre dispara como mucho cada 30 ticks (1,5 s) a la criatura más cercana
// (distancia euclídea entre bloques; empate → id menor) dentro de su radio, en pelea o no.
export function towersTick(state) {
  for (const tower of state.tiles) {
    if (tower.card !== 'torre') continue;
    if (tower.cd > 0) tower.cd--;
    if (tower.cd > 0) continue;
    const r = towerRadius(state, tower);
    let target = null;
    let best = Infinity;
    for (const c of state.creatures) {
      const d2 = (c.x - tower.x) ** 2 + (c.y - tower.y) ** 2;
      if (
        d2 <= r * r &&
        (d2 < best - 1e-12 || (Math.abs(d2 - best) <= 1e-12 && c.id < target.id))
      ) {
        best = d2;
        target = c;
      }
    }
    if (!target) continue;
    const amount = Math.max(1, CARD_VALUES.torreBaseDamage + state.lap - target.armor);
    tower.cd = CARD_VALUES.torreCooldownTicks;
    state.events.push({ type: 'shot', from: { x: tower.x, y: tower.y }, to: target.id, amount });
    target.hp -= amount;
    state.events.push({ type: 'hit', from: 'torre', to: target.id, amount });
    if (target.hp <= 0) killCreature(state, target, 'torre');
  }
}
