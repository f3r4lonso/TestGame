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
  CARD_VALUES,
} from './data.js';
import { LOOP_BOSSES, FAVORED_WEIGHT } from './boss-data.js';
import { loopOf } from './loop.js';

// Genera un ítem de nivel = vuelta actual. `slot` y `forced` (rareza) opcionales (para pruebas).
export function rollItem(state, slot, forced) {
  const sl = slot ?? SLOTS[nextInt(state, SLOTS.length)];
  const r = nextFloat(state);
  const rarity = forced ?? (r < 0.7 ? 'comun' : r < 0.95 ? 'rara' : 'epica');
  const level = loopOf(state).lap + (state.golden?.includes('arnes') ? CARD_VALUES.arnesLevel : 0);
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

// Capacidad de la mochila: el Arnés de campaña la amplía
export const backpackMax = (state) =>
  BACKPACK_MAX + (state.golden?.includes('arnes') ? CARD_VALUES.arnesBackpack : 0);

function discardOldestItems(state) {
  while (state.backpack.length > backpackMax(state)) {
    state.events.push({ type: 'discard', kind: 'item', item: state.backpack.shift() });
  }
}

// Peso de una carta en el botín: las del objetivo del bucle salen más hasta vencer a su jefe
function cardWeight(state, id) {
  const favored = LOOP_BOSSES[state.loopIndex]?.desafio.favored;
  const active = favored?.includes(id) && loopOf(state).bosses.desafio !== 'vencido';
  return CARD_WEIGHT(id) * (active ? FAVORED_WEIGHT : 1);
}

// Da una carta: la indicada o una al azar (las especiales pesan la mitad).
export function giveCard(state, card) {
  let c = card;
  if (!c) {
    // La Torre solo sale si la Ciudad tiene alguna; una dorada ya colocada no vuelve
    const pool = CARD_IDS.filter(
      (id) => (id !== 'torre' || state.bonuses.towers > 0) && !state.golden?.includes(id),
    );
    const total = pool.reduce((a, id) => a + cardWeight(state, id), 0);
    let r = nextFloat(state) * total;
    c = pool[pool.length - 1];
    for (const id of pool) {
      r -= cardWeight(state, id);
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
