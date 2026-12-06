// Cartas: reglas de colocación, efectos periódicos y efectos al pasar el héroe (en bloques).
import { nextFloat, nextInt } from './rng.js';
import { CARDS, CARD_VALUES, WILD, SPAWNERS } from './data.js';
import { pathIndexAt, touches8, loopDistance } from './map.js';
import { spawnCreature, refreshCreatures } from './combat.js';
import { rollItem, giveItem } from './loot.js';
import { heroStats } from './stats.js';
import { healHero } from './hero.js';

export const tileAt = (state, x, y) => state.tiles.find((t) => t.x === x && t.y === y) ?? null;

// ¿Se puede jugar `card` en el bloque (x, y)?
export function canPlace(state, card, x, y) {
  const def = CARDS[card];
  const map = state.map;
  if (!def || !Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  const tile = tileAt(state, x, y);
  if (card === 'tormenta') return tile !== null;
  if (tile) return false;
  const idx = pathIndexAt(map, x, y);
  switch (def.type) {
    case 'camino':
      return idx > 0; // bloque de camino libre, no la hoguera
    case 'junto':
      return idx === -1 && map.path.some((c) => touches8(c, { x, y }));
    case 'paisaje':
      return idx === -1;
    default: // hoguera2
      return idx > 0 && loopDistance(map, idx, 0) >= CARD_VALUES.hoguera2MinDistance;
  }
}

export function validCells(state, handIndex) {
  const card = state.hand[handIndex];
  const out = [];
  if (!card) return out;
  for (let y = 0; y < state.map.height; y++) {
    for (let x = 0; x < state.map.width; x++) if (canPlace(state, card, x, y)) out.push({ x, y });
  }
  return out;
}

export function placeCard(state, handIndex, x, y) {
  const card = state.hand[handIndex];
  if (!Number.isInteger(handIndex) || !card) return { ok: false, error: 'sin-carta' };
  if (!canPlace(state, card, x, y)) return { ok: false, error: 'casilla-invalida' };
  state.hand.splice(handIndex, 1);
  state.events.push({ type: 'place', card, x, y });
  if (card === 'tormenta') {
    const tile = tileAt(state, x, y);
    state.tiles = state.tiles.filter((t) => t !== tile);
    state.events.push({ type: 'tileDestroyed', card: tile.card, x, y });
    for (const c of state.creatures.filter((o) => o.x === x && o.y === y)) {
      state.events.push({ type: 'death', id: c.id, by: 'tormenta' });
    }
    state.creatures = state.creatures.filter((o) => !(o.x === x && o.y === y));
  } else {
    const idx = pathIndexAt(state.map, x, y);
    const tile = { card, x, y, pathIndex: idx === -1 ? null : idx, placedDay: state.day };
    if (card === 'torre') tile.cd = 0;
    if (card === 'posada') tile.healLap = 0;
    state.tiles.push(tile);
  }
  refreshCreatures(state);
  return { ok: true };
}

// Al empezar un día (state.day ya es el nuevo): cartas de camino, Ruinas y posible Araña salvaje.
export function startDay(state) {
  for (const t of state.tiles) {
    const d = state.day - t.placedDay;
    const sp = SPAWNERS[t.card];
    if (sp) {
      if (d > 0 && d % sp.every === 0) {
        if (sp.chance === undefined || nextFloat(state) < sp.chance) {
          for (let i = 0; i < sp.count; i++) spawnCreature(state, sp.kind, t.pathIndex);
        }
      }
    } else if (t.card === 'ruinas') {
      if (d > 0 && d % CARD_VALUES.ruinasEveryDays === 0) giveItem(state, rollItem(state));
    }
  }
  if (nextFloat(state) < WILD.dailyChance) {
    const n = state.map.path.length;
    const heroTile = Math.round(state.hero.pathPos) % n;
    const candidates = [];
    for (let i = 1; i < n; i++) if (i !== heroTile) candidates.push(i);
    spawnCreature(state, 'arana', candidates[nextInt(state, candidates.length)]);
  }
}

// El héroe llega al centro del bloque `idx` del camino: Posada, Santuario y Hoguera del viajero.
export function onEnterBlock(state, idx) {
  const cell = state.map.path[idx];
  const hero = state.hero;
  for (const t of state.tiles) {
    if (t.card === 'posada' && touches8(cell, t) && t.healLap !== state.lap) {
      t.healLap = state.lap;
      healHero(state, heroStats(state).maxHp * CARD_VALUES.posadaHeal, 'posada', {
        x: t.x,
        y: t.y,
      });
    } else if (t.card === 'santuario' && touches8(cell, t)) {
      hero.buffTicks = CARD_VALUES.santuarioTicks;
      state.events.push({
        type: 'buff',
        source: 'santuario',
        ticks: CARD_VALUES.santuarioTicks,
        x: t.x,
        y: t.y,
      });
    } else if (t.card === 'hoguera2' && t.pathIndex === idx) {
      healHero(state, heroStats(state).maxHp * CARD_VALUES.hoguera2Heal, 'hoguera2', {
        x: t.x,
        y: t.y,
      });
    }
  }
}
