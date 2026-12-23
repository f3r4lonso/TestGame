// Efectos cortos generados con Web Audio. Apagado de serie: sin permiso no se crea ningún contexto.
import { getSound, setSound } from './storage.js';

// Notas de cada efecto: onda, frecuencia inicial y final, comienzo, duración y volumen.
const EFFECTS = {
  bell: [
    ['sine', 2100, 2090, 0, 0.7, 0.16],
    ['sine', 3340, 3330, 0, 0.35, 0.06],
  ],
  pop: [['sine', 320, 900, 0, 0.07, 0.2]],
  squish: [
    ['triangle', 420, 130, 0, 0.12, 0.2],
    ['triangle', 150, 340, 0.12, 0.12, 0.14],
  ],
  coin: [
    ['triangle', 988, 988, 0, 0.09, 0.16],
    ['triangle', 1319, 1319, 0.09, 0.32, 0.16],
  ],
  enter: [
    ['triangle', 392, 392, 0, 0.14, 0.16],
    ['triangle', 523, 523, 0.12, 0.14, 0.16],
    ['triangle', 784, 784, 0.24, 0.36, 0.16],
  ],
  // Deja sitio al timbre, que suele ir justo antes.
  grumble: [
    ['sawtooth', 95, 70, 0.25, 0.22, 0.08],
    ['sawtooth', 80, 55, 0.45, 0.35, 0.08],
  ],
};

const GESTURES = ['click', 'keydown'];

export function createSound() {
  let on = getSound();
  let context = null;
  let gestured = false; // ya hubo un gesto: crear el contexto está permitido

  // Sin Web Audio, o si falla, el salón sigue en silencio.
  function wake() {
    try {
      context ??= new AudioContext();
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {}
  }

  // Llega en captura, antes de lo que el clic haga: si el clic apaga el sonido, no se crea nada.
  // El contexto nace en `play`, que suena dentro del mismo gesto.
  function firstGesture() {
    for (const type of GESTURES) removeEventListener(type, firstGesture, true);
    gestured = true;
  }
  if (on) for (const type of GESTURES) addEventListener(type, firstGesture, true);

  const listeners = new Set();
  let stopMusic = null; // cómo parar la música que suena ahora (DJ Gengis o el walkman)

  // Lo llama un gesto (el botón del sonido o el play del walkman): encender crea el contexto ahí mismo.
  function setOn(next) {
    const changed = next !== on;
    on = next;
    setSound(on);
    if (on) {
      gestured = true;
      wake();
    }
    if (changed) for (const fn of [...listeners]) fn(on);
    return on;
  }

  return {
    isOn: () => on,
    setOn: (next) => setOn(Boolean(next)),
    toggle: () => setOn(!on),
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    // Solo suena una música a la vez: quien empieza para a la anterior.
    claimMusic(stop) {
      if (stopMusic !== stop) stopMusic?.();
      stopMusic = stop;
    },
    // El contexto compartido (el walkman suena en él). Solo existe con el sonido encendido y tras un gesto.
    context() {
      if (!on || !(context || gestured)) return null;
      wake();
      return context;
    },
    play(name) {
      if (!on || !(context || gestured)) return;
      wake();
      try {
        for (const [type, from, to, delay, duration, volume] of EFFECTS[name]) {
          const start = context.currentTime + delay;
          const end = start + duration;
          const tone = context.createOscillator();
          const gain = context.createGain();
          tone.type = type;
          tone.frequency.setValueAtTime(from, start);
          tone.frequency.exponentialRampToValueAtTime(to, end);
          gain.gain.setValueAtTime(volume, start);
          gain.gain.exponentialRampToValueAtTime(0.001, end);
          tone.connect(gain).connect(context.destination);
          tone.start(start);
          tone.stop(end);
        }
      } catch {}
    },
  };
}
