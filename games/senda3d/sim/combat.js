// Criaturas y pelea en el camino.
import { nextFloat } from './rng.js';
import { CREATURES, MAX_PER_TILE, SCALE_PER_LAP, TICK_SECONDS, CARD_DROP } from './data.js';
import { heroStats } from './stats.js';
import { rollItem, giveItem, giveCard } from './loot.js';

export function creaturesAt(state, pathIndex) {
  return state.creatures.filter((c) => c.pathIndex === pathIndex);
}

// Crea una criatura en la casilla `pathIndex` del camino. Devuelve null si está llena.
// Vida y daño se escalan por la vuelta actual: × (1 + 0,10 × (vuelta − 1)).
export function spawnCreature(state, kind, pathIndex) {
  if (creaturesAt(state, pathIndex).length >= MAX_PER_TILE) return null;
  const def = CREATURES[kind];
  const scale = 1 + SCALE_PER_LAP * (state.lap - 1);
  const hp = Math.max(1, Math.round(def.hp * scale));
  const cell = state.map.path[pathIndex];
  const creature = {
    id: state.nextId++,
    kind,
    pathIndex,
    x: cell.x,
    y: cell.y,
    hp,
    maxHp: hp,
    damage: Math.max(1, Math.round(def.damage * scale)),
    aps: def.aps,
    armor: def.armor,
    cd: 1 / def.aps,
  };
  state.creatures.push(creature);
  state.events.push({ type: 'spawn', id: creature.id, kind, x: cell.x, y: cell.y, pathIndex });
  return creature;
}

// Botín de una criatura derrotada: carta 45 %, ítem 35 % (Esqueleto 50 %).
export function onKill(state, creature) {
  const cardRoll = nextFloat(state);
  const itemRoll = nextFloat(state);
  if (cardRoll < CARD_DROP) giveCard(state);
  if (itemRoll < CREATURES[creature.kind].itemDrop) giveItem(state, rollItem(state));
}

// Un tick de pelea en la casilla del héroe. Devuelve true si el héroe sigue vivo.
export function fightTick(state, pathIndex) {
  const stats = heroStats(state);
  const hero = state.hero;
  const events = state.events;

  // El héroe golpea siempre a la criatura viva con menos vida
  hero.attackCd -= TICK_SECONDS;
  if (hero.attackCd <= 1e-9) {
    const here = creaturesAt(state, pathIndex);
    let target = null;
    for (const c of here) if (!target || c.hp < target.hp) target = c;
    if (target) {
      const amount = Math.max(1, stats.damage - target.armor);
      target.hp -= amount;
      events.push({ type: 'hit', from: 'hero', to: target.id, amount });
      hero.attackCd += 1 / stats.attacksPerSecond;
      if (target.hp <= 0) {
        events.push({ type: 'death', id: target.id });
        state.creatures = state.creatures.filter((c) => c !== target);
        state.stats.kills++;
        onKill(state, target);
      }
    }
  }

  // Cada criatura viva ataca según su velocidad
  for (const c of creaturesAt(state, pathIndex)) {
    c.cd -= TICK_SECONDS;
    if (c.cd <= 1e-9) {
      const amount = Math.max(1, c.damage - stats.armor);
      hero.hp -= amount;
      c.cd += 1 / c.aps;
      events.push({ type: 'hit', from: c.id, to: 'hero', amount });
      if (hero.hp <= 0) {
        state.status = 'dead';
        events.push({ type: 'heroDeath' });
        return false;
      }
    }
  }
  return true;
}
