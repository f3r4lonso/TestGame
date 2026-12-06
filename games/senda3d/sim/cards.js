// Cartas: reglas de colocación y efectos periódicos.
import { nextFloat, nextInt } from './rng.js';
import { CARDS, CARD_VALUES, WILD } from './data.js';
import { pathIndexAt, touches8 } from './map.js';
import { spawnCreature } from './combat.js';

function occupied(state, x, y) {
  return state.tiles.some((t) => t.x === x && t.y === y);
}

// ¿Se puede jugar `card` en (x, y)?
export function canPlace(state, card, x, y) {
  const def = CARDS[card];
  const map = state.map;
  if (!def || !Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  if (occupied(state, x, y)) return false;
  const idx = pathIndexAt(map, x, y);
  if (def.type === 'camino') return idx > 0; // casilla libre del camino, no la hoguera
  if (idx !== -1) return false;
  return map.path.some((c) => touches8(c, { x, y }));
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
  const idx = pathIndexAt(state.map, x, y);
  state.tiles.push({ card, x, y, pathIndex: idx === -1 ? null : idx, placedDay: state.day });
  state.events.push({ type: 'place', card, x, y });
  return { ok: true };
}

// Al empezar un día (state.day ya es el nuevo): efectos de Cementerio y Nido y
// posible Araña salvaje.
export function startDay(state) {
  for (const t of state.tiles) {
    if (t.card === 'cementerio') {
      const d = state.day - t.placedDay;
      if (d > 0 && d % CARD_VALUES.cementerioEveryDays === 0)
        spawnCreature(state, 'esqueleto', t.pathIndex);
    } else if (t.card === 'nido') {
      if (nextFloat(state) < CARD_VALUES.nidoChance) spawnCreature(state, 'arana', t.pathIndex);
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
