// Cerebro del jefe: decide si contesta y con qué frase. Sin DOM, con reloj y azar inyectables.
import { BUBBLE_GAP_MS } from './config.js';

// Contestan siempre, sin esperar el hueco: tocarlo a él, sacar o guardar la Pokédex y todo lo de la
// caja de objetos perdidos (cualquier fuente `lost-*`).
const ALWAYS = new Set(['poke', 'pokedex', 'pokedexBack']);
const always = (source) => ALWAYS.has(source) || source.startsWith('lost-');

// `react(source)` devuelve una frase o null. Como mucho una cada BUBBLE_GAP_MS, salvo las de ALWAYS.
// No repite una frase hasta haber dicho todas las de su fuente, ni dos veces seguidas al empezar otra vuelta.
// Una frase es un texto o un chiste en dos tiempos: [pregunta, remate].
// `gap` cambia ese hueco: DJ Gengis usa 0, porque a él siempre se le toca a propósito.
export function createBossBrain({
  lines,
  gap = BUBBLE_GAP_MS,
  now = Date.now,
  random = Math.random,
}) {
  const last = new Map(); // fuente -> última frase
  const said = new Map(); // fuente -> frases dichas en esta vuelta
  let spokeAt = -Infinity;

  return {
    react(source) {
      const pool = lines[source];
      if (!pool?.length) return null;
      const time = now();
      if (!always(source) && time - spokeAt < gap) return null;

      const used = said.get(source) ?? new Set();
      if (used.size >= pool.length) used.clear();
      const fresh = pool.filter((line) => !used.has(line) && line !== last.get(source));
      const options = fresh.length ? fresh : pool; // con una sola frase se repite
      const line = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
      used.add(line);
      said.set(source, used);
      last.set(source, line);
      spokeAt = time;
      return line;
    },
  };
}
