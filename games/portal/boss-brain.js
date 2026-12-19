// Cerebro del jefe: decide si contesta y con qué frase. Sin DOM, con reloj y azar inyectables.
import { BUBBLE_GAP_MS } from './config.js';

// Contestan siempre, sin esperar el hueco: tocarlo a él, sacar o guardar la Pokédex y todo lo de la
// caja de objetos perdidos (cualquier fuente `lost-*`).
const ALWAYS = new Set(['poke', 'pokedex', 'pokedexBack']);
const always = (source) => ALWAYS.has(source) || source.startsWith('lost-');

// `react(source)` devuelve una frase o null. Como mucho una cada BUBBLE_GAP_MS, salvo las de ALWAYS.
// Nunca la misma frase dos veces seguidas para la misma fuente.
export function createBossBrain({ lines, now = Date.now, random = Math.random }) {
  const last = new Map(); // fuente -> última frase
  let spokeAt = -Infinity;

  return {
    react(source) {
      const pool = lines[source];
      if (!pool?.length) return null;
      const time = now();
      if (!always(source) && time - spokeAt < BUBBLE_GAP_MS) return null;

      const fresh = pool.filter((line) => line !== last.get(source));
      const options = fresh.length ? fresh : pool; // con una sola frase se repite
      const line = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
      last.set(source, line);
      spokeAt = time;
      return line;
    },
  };
}
