// Repetición determinista de una expedición a partir de su registro de acciones.
// El servidor la usa para validar puntuaciones: nunca lanza, siempre devuelve { error }
// ante entradas inválidas.
import { createRun, tick, applyAction } from './run.js';
import { HEROES } from './data.js';
import { finalScore } from './items.js';

export const MAX_TICKS = 54000; // 90 minutos
export const MAX_ACTIONS = 5000; // el servidor usa el mismo límite
const TYPES = new Set(['place', 'equip', 'skill', 'retreat']);

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

function validate({ seed, hero, actions, maxTicks }) {
  if (!Number.isInteger(seed)) return 'semilla inválida';
  if (typeof hero !== 'string' || !Object.hasOwn(HEROES, hero)) return 'héroe desconocido';
  if (!Number.isInteger(maxTicks) || maxTicks < 1 || maxTicks > MAX_TICKS) return 'maxTicks inválido';
  if (!Array.isArray(actions)) return 'el registro de acciones debe ser una lista';
  if (actions.length > MAX_ACTIONS) return 'demasiadas acciones';
  let last = 0;
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    if (!isObject(a)) return `acción ${i}: no es un objeto`;
    if (!Number.isInteger(a.t) || a.t < 0) return `acción ${i}: t inválido`;
    if (a.t < last) return `acción ${i}: t decreciente`;
    if (a.t >= maxTicks) return `acción ${i}: t fuera de rango`;
    if (typeof a.type !== 'string' || !TYPES.has(a.type)) return `acción ${i}: tipo desconocido`;
    last = a.t;
  }
  return null;
}

// -> { state, score: { kept, score } } | { error }
export function simulate(input) {
  try {
    const { seed, hero, actions } = isObject(input) ? input : {};
    const maxTicks = isObject(input) && input.maxTicks !== undefined ? input.maxTicks : MAX_TICKS;
    const bad = validate({ seed, hero, actions, maxTicks });
    if (bad) return { error: bad };

    const state = createRun({ seed, hero });
    let next = 0;
    for (let t = 0; t < maxTicks; t++) {
      while (next < actions.length && actions[next].t === t) {
        const res = applyAction(state, actions[next]);
        if (!res || !res.ok) return { error: `acción ${next} rechazada: ${(res && res.error) || 'desconocido'}` };
        next++;
      }
      if (state.status !== 'running') break;
      tick(state);
      if (state.status !== 'running') break;
    }
    if (next < actions.length) return { error: `acción ${next}: llega tras el final de la expedición` };
    // Se agotó el tiempo sin terminar: cuenta como muerte.
    if (state.status === 'running') {
      state.status = 'dead';
      state.fight = null;
    }
    return { state, score: finalScore(state) };
  } catch (e) {
    return { error: 'registro inválido' };
  }
}
