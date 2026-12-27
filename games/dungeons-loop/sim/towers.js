// Torres de vigía: entidades de la simulación (losetas `torre` con su propio enfriamiento).
import { CARD_VALUES } from './data.js';
import { touches8 } from './map.js';
import { killCreature } from './combat.js';
import { loopOf } from './loop.js';

// Daño base, radio y cadencia según el nivel; una Montaña al lado suma 1 de radio
export function towerStats(state, tower) {
  const stats = CARD_VALUES.torreLevels[(tower.level ?? 1) - 1];
  const mountain = loopOf(state).tiles.some((t) => t.card === 'montana' && touches8(t, tower));
  return { ...stats, radius: stats.radius + (mountain ? CARD_VALUES.torreMountainRadius : 0) };
}

// Cada torre dispara con su cadencia a la criatura más cercana
// (distancia euclídea entre bloques; empate → id menor) dentro de su radio, en pelea o no.
export function towersTick(state) {
  for (const tower of loopOf(state).tiles) {
    if (tower.card !== 'torre') continue;
    if (tower.cd > 0) tower.cd--;
    if (tower.cd > 0) continue;
    const stats = towerStats(state, tower);
    const r = stats.radius;
    let target = null;
    let best = Infinity;
    for (const c of loopOf(state).creatures) {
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
    const amount = Math.max(1, stats.damage + loopOf(state).lap - target.armor);
    tower.cd = stats.ticks;
    state.events.push({ type: 'shot', from: { x: tower.x, y: tower.y }, to: target.id, amount });
    target.hp -= amount;
    state.events.push({ type: 'hit', from: 'torre', to: target.id, amount });
    if (target.hp <= 0) killCreature(state, target, 'torre');
  }
}
