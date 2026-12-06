// Botín: ítems, cartas, mochila, mano y equipo.
import { nextFloat, nextInt } from './rng.js';
import {
  SLOTS,
  STATS,
  RARITY_PROPS,
  PROP_VALUE,
  MAIN_STATS,
  ITEM_NAMES,
  HAND_MAX,
  BACKPACK_MAX,
  CARD_IDS,
  CARD_WEIGHT,
} from './data.js';

// Genera un ítem de nivel = vuelta actual. `slot` opcional (para pruebas).
export function rollItem(state, slot) {
  const sl = slot ?? SLOTS[nextInt(state, SLOTS.length)];
  const r = nextFloat(state);
  const rarity = r < 0.7 ? 'comun' : r < 0.95 ? 'rara' : 'epica';
  const level = state.lap;
  const mains = MAIN_STATS[sl];
  const main = mains[nextInt(state, mains.length)];
  const stats = [main];
  const pool = STATS.filter((s) => s !== main);
  while (stats.length < RARITY_PROPS[rarity]) {
    stats.push(pool.splice(nextInt(state, pool.length), 1)[0]);
  }
  const id = state.nextItemId++;
  return {
    id,
    slot: sl,
    rarity,
    level,
    name: ITEM_NAMES[sl][['comun', 'rara', 'epica'].indexOf(rarity)],
    props: stats.map((stat) => ({ stat, value: PROP_VALUE[stat](level) })),
  };
}

export function giveItem(state, item) {
  state.backpack.push(item);
  state.events.push({ type: 'loot', item });
  discardOldestItems(state);
}

function discardOldestItems(state) {
  while (state.backpack.length > BACKPACK_MAX) {
    state.events.push({ type: 'discard', kind: 'item', item: state.backpack.shift() });
  }
}

// Da una carta: la indicada o una al azar (las especiales pesan la mitad).
export function giveCard(state, card) {
  let c = card;
  if (!c) {
    const total = CARD_IDS.reduce((a, id) => a + CARD_WEIGHT(id), 0);
    let r = nextFloat(state) * total;
    c = CARD_IDS[CARD_IDS.length - 1];
    for (const id of CARD_IDS) {
      r -= CARD_WEIGHT(id);
      if (r < 0) {
        c = id;
        break;
      }
    }
  }
  state.hand.push(c);
  state.events.push({ type: 'card', card: c });
  while (state.hand.length > HAND_MAX) {
    state.events.push({ type: 'discard', kind: 'card', card: state.hand.shift() });
  }
}

// Devuelve a la mochila un ítem robado (respeta el límite de 16; sin evento loot).
export function returnItem(state, item) {
  state.backpack.push(item);
  discardOldestItems(state);
}
// Equipa el ítem `index` de la mochila; el equipado en ese hueco ocupa su sitio.
export function equip(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.backpack.length) {
    return { ok: false, error: 'item-invalido' };
  }
  const item = state.backpack[index];
  const old = state.equipment[item.slot] ?? null;
  state.equipment[item.slot] = item;
  if (old) state.backpack[index] = old;
  else state.backpack.splice(index, 1);
  return { ok: true };
}

export function unequip(state, slot) {
  if (!SLOTS.includes(slot) || !state.equipment[slot]) return { ok: false, error: 'hueco-vacio' };
  state.backpack.push(state.equipment[slot]);
  state.equipment[slot] = null;
  discardOldestItems(state);
  return { ok: true };
}
