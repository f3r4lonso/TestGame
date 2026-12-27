// Cartas: reglas de colocación, efectos periódicos y efectos al pasar el héroe (en bloques).
import { nextFloat, nextInt } from './rng.js';
import { CARDS, CARD_VALUES, WILD, SPAWNERS } from './data.js';
import { pathIndexAt, touches8, loopDistance } from './map.js';
import { spawnCreature, refreshCreatures } from './combat.js';
import { rollItem, giveItem, giveCard } from './loot.js';
import { heroStats } from './stats.js';
import { healHero } from './hero.js';
import { loopOf } from './loop.js';
import { generateWorld } from './world.js';
import { checkGoals } from './boss-goals.js';

const EXITS = generateWorld().loops.map((loop) => loop.exit);

export const tileAt = (state, x, y) => loopOf(state).tiles.find((t) => t.x === x && t.y === y) ?? null;

// ¿Se puede jugar `card` en el bloque (x, y)?
export function canPlace(state, card, x, y) {
  const def = CARDS[card];
  const map = loopOf(state).map;
  if (!def || !Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  const tile = tileAt(state, x, y);
  if (card === 'tormenta') return tile !== null;
  // Torre sobre torre: sube de nivel hasta donde llegue la Ingeniería del castillo
  if (card === 'torre' && tile?.card === 'torre') {
    return (tile.level ?? 1) < 1 + state.bonuses.skills.ingenieria;
  }
  if (tile) return false;
  // En cada bucle caben tantas torres como Torres tenga la Ciudad
  if (card === 'torre') {
    const placed = loopOf(state).tiles.filter((t) => t.card === 'torre').length;
    if (placed >= state.bonuses.towers) return false;
  }
  if (map.road.some((c) => c.x === x && c.y === y)) return false; // camino entre bucles
  const idx = pathIndexAt(map, x, y);
  if (idx === EXITS[state.loopIndex]) return false; // cruce de salida
  if (def.type === 'dorada' && state.golden.includes(card)) return false; // 1 por partida
  const cell = { x, y };
  const near = (...cards) => loopOf(state).tiles.some((t) => cards.includes(t.card) && touches8(cell, t));
  // Requisitos propios de algunas cartas
  if (card === 'trigal' && !near('caserio')) return false;
  if (card === 'arbol' && !near('bosque', 'zarzal', 'arboleda')) return false;
  if (card === 'cofre' && loopOf(state).tiles.some((t) => touches8(cell, t))) return false;
  const kind = def.type === 'dorada' ? def.place : def.type;
  switch (kind) {
    case 'camino':
      return idx > 0; // bloque de camino libre, no la hoguera
    case 'junto':
    case 'paisaje':
      return idx === -1 && sidesPath(map, x, y) === (kind === 'junto');
    default: // hoguera2
      return idx > 0 && loopDistance(map, idx, 0) >= CARD_VALUES.hoguera2MinDistance;
  }
}

const sidesPath = (map, x, y) => map.path.some((c) => Math.abs(c.x - x) + Math.abs(c.y - y) === 1);

// Bloques de paisaje libres alrededor de (x, y) que puede ocupar un seto del Jardín laberinto
function hedgeSpots(state, x, y) {
  const { map } = loopOf(state);
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const hx = x + dx;
      const hy = y + dy;
      if ((!dx && !dy) || hx < 0 || hy < 0 || hx >= map.width || hy >= map.height) continue;
      if (tileAt(state, hx, hy) || pathIndexAt(map, hx, hy) !== -1) continue;
      if (map.road.some((c) => c.x === hx && c.y === hy) || sidesPath(map, hx, hy)) continue;
      out.push({ x: hx, y: hy });
    }
  }
  return out;
}

// Cofre sellado: se abre (una vez) cuando sus 8 vecinos están ocupados
function checkChests(state) {
  const { map } = loopOf(state);
  for (const chest of loopOf(state).tiles) {
    if (chest.card !== 'cofre' || chest.opened) continue;
    let full = true;
    for (let dy = -1; dy <= 1 && full; dy++) {
      for (let dx = -1; dx <= 1 && full; dx++) {
        const x = chest.x + dx;
        const y = chest.y + dy;
        if (!dx && !dy) continue;
        if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
        if (!tileAt(state, x, y) && pathIndexAt(map, x, y) === -1) full = false;
      }
    }
    if (!full) continue;
    chest.opened = true;
    state.events.push({ type: 'chestOpened', x: chest.x, y: chest.y });
    for (let i = 0; i < CARD_VALUES.cofreItems; i++) giveItem(state, rollItem(state, undefined, 'rara'));
    for (let i = 0; i < CARD_VALUES.cofreCards; i++) giveCard(state);
  }
}

export function validCells(state, handIndex) {
  const card = state.hand[handIndex];
  const out = [];
  if (!card) return out;
  for (let y = 0; y < loopOf(state).map.height; y++) {
    for (let x = 0; x < loopOf(state).map.width; x++) if (canPlace(state, card, x, y)) out.push({ x, y });
  }
  return out;
}

export function placeCard(state, handIndex, x, y) {
  const card = state.hand[handIndex];
  if (!Number.isInteger(handIndex) || !card) return { ok: false, error: 'sin-carta' };
  if (!canPlace(state, card, x, y)) return { ok: false, error: 'casilla-invalida' };
  state.hand.splice(handIndex, 1);
  const below = tileAt(state, x, y);
  if (card === 'torre' && below) {
    below.level = (below.level ?? 1) + 1;
    state.events.push({ type: 'upgrade', card, x, y, level: below.level });
    return { ok: true };
  }
  state.events.push({ type: 'place', card, x, y });
  if (card === 'tormenta') {
    const tile = tileAt(state, x, y);
    loopOf(state).tiles = loopOf(state).tiles.filter((t) => t !== tile);
    state.events.push({ type: 'tileDestroyed', card: tile.card, x, y });
    for (const c of loopOf(state).creatures.filter((o) => o.x === x && o.y === y)) {
      state.events.push({ type: 'death', id: c.id, by: 'tormenta' });
    }
    loopOf(state).creatures = loopOf(state).creatures.filter((o) => !(o.x === x && o.y === y));
  } else {
    const idx = pathIndexAt(loopOf(state).map, x, y);
    const tile = { card, x, y, pathIndex: idx === -1 ? null : idx, placedDay: state.day };
    if (card === 'torre') Object.assign(tile, { cd: 0, level: 1 });
    if (['posada', 'caserio', 'archivo', 'fragua', 'caldero'].includes(card)) tile.healLap = 0;
    if (card === 'empalizada' || card === 'tridente') tile.cd = 0;
    if (card === 'cofre') tile.opened = false;
    loopOf(state).tiles.push(tile);
    if (CARDS[card].type === 'dorada') state.golden.push(card);
    if (card === 'jardin') {
      for (const h of hedgeSpots(state, x, y)) {
        loopOf(state).tiles.push({ card: 'seto', ...h, pathIndex: null, placedDay: state.day });
        state.events.push({ type: 'place', card: 'seto', ...h });
      }
    }
    // Cada 3.er Pantano del bucle trae un Caldero del humedal
    if (card === 'pantano') {
      const n = loopOf(state).tiles.filter((t) => t.card === 'pantano').length;
      if (n % CARD_VALUES.calderoEveryPantanos === 0) giveCard(state, 'caldero');
    }
  }
  refreshCreatures(state);
  checkChests(state);
  checkGoals(state);
  return { ok: true };
}

// Primer bloque de camino (no la hoguera) que toca una carta de borde, o -1
function firstPathBeside(state, t) {
  const { path } = loopOf(state).map;
  for (let i = 1; i < path.length; i++) if (touches8(path[i], t)) return i;
  return -1;
}

// Al empezar un día (state.day ya es el nuevo): cartas de camino, Ruinas y posible Araña salvaje.
export function startDay(state) {
  const tiles = loopOf(state).tiles;
  for (const t of tiles) {
    const d = state.day - t.placedDay;
    const sp = SPAWNERS[t.card];
    if (sp) {
      // Reloj de arena al lado: el doble de frecuencia
      const fast = tiles.some((o) => o.card === 'reloj' && touches8(o, t));
      const every = fast ? Math.max(1, Math.ceil(sp.every / 2)) : sp.every;
      const where = t.pathIndex ?? firstPathBeside(state, t);
      if (d > 0 && d % every === 0 && where > 0) {
        if (sp.chance === undefined || nextFloat(state) < sp.chance) {
          for (let i = 0; i < sp.count; i++) spawnCreature(state, sp.kind, where);
        }
      }
    } else if (t.card === 'ruinas') {
      if (d > 0 && d % CARD_VALUES.ruinasEveryDays === 0) giveItem(state, rollItem(state));
    } else if (t.card === 'rueda') {
      healHero(state, CARD_VALUES.ruedaHeal, 'rueda', { x: t.x, y: t.y });
    }
  }
  if (nextFloat(state) < WILD.dailyChance) {
    const n = loopOf(state).map.path.length;
    const heroTile = Math.round(state.hero.pathPos) % n;
    const candidates = [];
    for (let i = 1; i < n; i++) if (i !== heroTile) candidates.push(i);
    spawnCreature(state, 'arana', candidates[nextInt(state, candidates.length)]);
  }
}

// El héroe llega al centro del bloque `idx` del camino: Posada, Santuario y Hoguera del viajero.
export function onEnterBlock(state, idx) {
  const cell = loopOf(state).map.path[idx];
  const hero = state.hero;
  const lap = loopOf(state).lap;
  for (const t of loopOf(state).tiles) {
    if (t.card === 'posada' && touches8(cell, t) && t.healLap !== loopOf(state).lap) {
      t.healLap = loopOf(state).lap;
      healHero(state, heroStats(state).maxHp * CARD_VALUES.posadaHeal, 'posada', {
        x: t.x,
        y: t.y,
      });
    } else if (t.card === 'santuario' && touches8(cell, t)) {
      const rueda = loopOf(state).tiles.some((o) => o.card === 'rueda');
      const ticks = CARD_VALUES.santuarioTicks * (rueda ? CARD_VALUES.ruedaSantuario : 1);
      hero.buffTicks = ticks;
      state.events.push({ type: 'buff', source: 'santuario', ticks, x: t.x, y: t.y });
    } else if (t.card === 'caserio' && t.pathIndex === idx && t.healLap !== lap) {
      t.healLap = lap;
      const trigales = loopOf(state).tiles.filter((o) => o.card === 'trigal' && touches8(o, t)).length;
      const amount =
        CARD_VALUES.caserioHeal + CARD_VALUES.caserioHealPerLap * lap + CARD_VALUES.trigalHeal * trigales;
      healHero(state, amount, 'caserio', { x: t.x, y: t.y });
    } else if (t.card === 'archivo' && touches8(cell, t) && t.healLap !== lap) {
      t.healLap = lap;
      if (state.hand.length) {
        const old = state.hand.shift();
        state.events.push({ type: 'discard', kind: 'card', card: old, source: 'archivo' });
        giveCard(state);
      }
    } else if (t.card === 'fragua' && touches8(cell, t) && t.healLap !== lap && state.backpack.length) {
      t.healLap = lap;
      const item = state.backpack.shift();
      hero.forja = CARD_VALUES.fraguaCharges;
      loopOf(state).forged++;
      if (item.rarity === 'epica') loopOf(state).forgedEpic = true;
      state.events.push({ type: 'forge', item, charges: hero.forja, x: t.x, y: t.y });
      checkGoals(state);
    } else if (t.card === 'caldero' && touches8(cell, t) && t.healLap !== lap) {
      const max = heroStats(state).maxHp;
      if (hero.hp < max * CARD_VALUES.calderoBelow) {
        t.healLap = lap;
        healHero(state, max * CARD_VALUES.calderoHeal, 'caldero', { x: t.x, y: t.y });
      }
    } else if (t.card === 'hoguera2' && t.pathIndex === idx) {
      healHero(state, heroStats(state).maxHp * CARD_VALUES.hoguera2Heal, 'hoguera2', {
        x: t.x,
        y: t.y,
      });
    }
  }
}
