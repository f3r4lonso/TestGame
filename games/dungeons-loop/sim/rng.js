// PRNG determinista de Senda Eterna: mulberry32 sobre `state.rng` (uint32).
// Toda la aleatoriedad de la simulación pasa por aquí; nunca Math.random.

// Siguiente número en [0, 1). Actualiza state.rng.
export function nextFloat(state) {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Entero en [0, n).
export function nextInt(state, n) {
  return Math.floor(nextFloat(state) * n);
}

// Semilla uint32 a partir de un texto (FNV-1a).
export function seedFrom(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
