// Reloj de paso fijo: acumula tiempo real y devuelve cuántos ticks de la simulación
// toca ejecutar. Si se acumula demasiado (pestaña dormida, tirón), descarta el
// exceso en lugar de ir "a toda velocidad" para ponerse al día.

export function createClock({ step = 0.05, maxTicks = 10 } = {}) {
  let acc = 0;
  return {
    // dt en segundos -> { ticks, alpha } (alpha 0..1 = avance dentro del tick actual)
    advance(dt) {
      if (dt > 0) acc += dt;
      let ticks = Math.floor(acc / step + 1e-9);
      if (ticks > maxTicks) {
        ticks = maxTicks;
        acc = 0;
      } else {
        acc = Math.max(0, acc - ticks * step);
      }
      return { ticks, alpha: Math.min(1, acc / step) };
    },
    reset() {
      acc = 0;
    },
  };
}
