// Objetos, equipo, retirada y puntuación final. Módulo puro: solo usa el PRNG del estado.
//
// Forma en el estado (JSON plano):
//   inventory[]        objetos sin equipar (máx. INVENTORY_MAX)
//   equipment{slot}    objeto equipado o null
//   itemSeq            contador para el `id` de cada objeto
//   keepFraction       fracción conservada al retirarse (la fija `retreat`)
import { nextInt } from './rng.js';
import { BOSS_SCORE_BONUS, INVENTORY_MAX, KEEP, LAP_SCORE } from './data.js';
import { syncHero } from './cards.js';

export const SLOTS = ['weapon', 'armor', 'shield', 'ring'];
export const ITEM_STATS = ['dmg', 'maxHp', 'armor', 'speed', 'evasion', 'vamp'];

const round2 = (v) => Math.round(v * 100) / 100;

// Magnitud de cada propiedad según el nivel L (evasion y vamp son fracciones: 0,02 = 2 %).
const MAGNITUDE = {
  dmg: (L) => 1 + L,
  maxHp: (L) => 5 * L,
  armor: (L) => Math.ceil(L / 2),
  speed: (L) => round2(0.05 * L),
  evasion: (L) => round2(0.02 * L),
  vamp: (L) => round2(0.02 * L),
};

// Tira un objeto: hueco uniforme, 1–3 propiedades distintas. Gasta PRNG del estado.
export function rollItem(state, level) {
  const L = Math.max(1, Math.floor(level) || 1);
  const slot = SLOTS[nextInt(state, SLOTS.length)];
  const count = 1 + nextInt(state, 3);
  const pool = [...ITEM_STATS];
  const stats = {};
  for (let i = 0; i < count; i++) {
    const k = pool.splice(nextInt(state, pool.length), 1)[0];
    stats[k] = MAGNITUDE[k](L);
  }
  state.itemSeq = (state.itemSeq || 0) + 1;
  return { id: state.itemSeq, slot, level: L, stats };
}

// Guarda un objeto. Con el inventario lleno, el más viejo se convierte en `level` recursos.
export function addItem(state, item) {
  state.inventory.push(item);
  if (state.inventory.length > INVENTORY_MAX) {
    const old = state.inventory.shift();
    state.resources += old.level;
  }
}

// Equipa el objeto `index` del inventario; el que ocupaba el hueco ocupa su lugar.
export function equipItem(state, index) {
  if (state.status !== 'running') return { ok: false, error: 'la expedición terminó' };
  if (!Number.isInteger(index) || index < 0 || index >= state.inventory.length) {
    return { ok: false, error: 'objeto inexistente' };
  }
  const item = state.inventory[index];
  const previous = state.equipment[item.slot];
  state.equipment[item.slot] = item;
  if (previous) state.inventory[index] = previous;
  else state.inventory.splice(index, 1);
  syncHero(state);
  return { ok: true };
}

// Retirada voluntaria: nunca en combate. 100 % en la hoguera, 60 % fuera.
export function retreat(state) {
  if (state.status !== 'running') return { ok: false, error: 'la expedición terminó' };
  if (state.fight) return { ok: false, error: 'no puedes retirarte en combate' };
  state.keepFraction = state.pos === 0 && state.step === 0 ? KEEP.camp : KEEP.field;
  state.status = 'retreated';
  return { ok: true };
}

// Puntuación de una expedición terminada: { kept, score }. Con la expedición en curso
// ('running') devuelve null.
export function finalScore(state) {
  let fraction;
  if (state.status === 'won') fraction = KEEP.boss;
  else if (state.status === 'dead') fraction = KEEP.dead;
  else if (state.status === 'retreated') fraction = state.keepFraction ?? KEEP.field;
  else return null;
  const kept = Math.floor(state.resources * fraction);
  const score = kept + (state.status === 'won' ? BOSS_SCORE_BONUS : 0) + LAP_SCORE * state.lap;
  return { kept, score };
}
