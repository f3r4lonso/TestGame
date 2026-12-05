// Reloj de la interfaz: convierte el tiempo real de un fotograma en ticks de simulación.
// Función pura, sin DOM. La velocidad solo cambia cuántos ticks se ejecutan por fotograma.
const TICK_MS = 100;
const MAX_TICKS = { 1: 20, 2: 40 };

// speed: 0 pausa, 1 normal (100 ms por tick), 2 doble (50 ms por tick).
// Devuelve los ticks a ejecutar y el resto de milisegundos para el siguiente fotograma.
export function ticksForFrame(elapsedMs, speed, carryMs) {
  if (speed !== 1 && speed !== 2) return { ticks: 0, carryMs: 0 };
  const per = TICK_MS / speed;
  const total = Math.max(0, elapsedMs) + Math.max(0, carryMs);
  const raw = Math.floor(total / per);
  const max = MAX_TICKS[speed];
  if (raw > max) return { ticks: max, carryMs: 0 }; // se descarta el exceso
  return { ticks: raw, carryMs: total - raw * per };
}
