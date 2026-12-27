// Bucles de la partida: creación, criaturas de partida y paso por la hoguera.
import { nextInt } from './rng.js';
import { generateWorld } from './world.js';
import { HERO, WILD } from './data.js';
import { heroStats } from './stats.js';
import { spawnCreature } from './combat.js';
import { healHero } from './hero.js';
import { loopOf } from './loop.js';

// Estado de un bucle recién visitado (`index`: 0 = bucle 1)
export function createLoop(index) {
  const { width, height, path, road } = generateWorld().loops[index];
  // forged: ítems fundidos en sus Fraguas; forgedEpic: si alguno era épico
  // bosses: jefes opcionales, 'pendiente' | 'listo' | 'vencido' (ver boss-goals.js)
  const bosses = { mapa: 'pendiente', desafio: 'pendiente' };
  return { map: { width, height, path, road }, tiles: [], creatures: [], lap: 1, bosses, forged: 0, forgedEpic: false };
}

// Arañas con las que empieza el bucle del héroe, lejos de la hoguera
export function populateLoop(state) {
  const n = loopOf(state).map.path.length;
  for (let i = 0; i < WILD.initialSpiders; i++) {
    for (;;) {
      const idx = WILD.safePathBlocks + nextInt(state, n - WILD.safePathBlocks);
      if (spawnCreature(state, 'arana', idx)) break;
    }
  }
}

// Abre el bucle `index` si no se había visitado: se crea con sus criaturas de partida (deja
// `loopIndex` como estaba)
export function unlockLoop(state, index) {
  while (state.loops.length <= index) state.loops.push(null); // sin visitar
  if (state.loops[index]) return;
  state.loops[index] = createLoop(index);
  const current = state.loopIndex;
  state.loopIndex = index;
  populateLoop(state);
  state.loopIndex = current;
}

// Lleva al héroe al bucle `index`, en el bloque `pathPos` de su camino. Un bucle sin visitar se
// crea con sus criaturas; el que se deja queda congelado tal cual.
export function travelTo(state, index, pathPos) {
  const from = state.loopIndex;
  unlockLoop(state, index);
  state.loopIndex = index;
  const hero = state.hero;
  hero.link = null;
  hero.pathPos = pathPos;
  hero.fightBlock = null;
  hero.charge = false;
  hero.attackCd = 0;
  hero.breathLap = 0; // las vueltas se cuentan por bucle
  state.exitMark = null;
  state.duel = null; // antes de ajustar la vida: el jefe podía tener anulada una carta
  hero.hp = Math.min(hero.hp, heroStats(state).maxHp);
  state.bossMark = null;
  state.events.push({ type: 'travel', from, to: index });
}

// El héroe pasa por la hoguera: suma una vuelta y cura
export function completeLap(state) {
  loopOf(state).lap++;
  state.stats.laps++;
  healHero(state, HERO.campfireHeal * heroStats(state).maxHp, 'hoguera');
  state.events.push({ type: 'lap', lap: loopOf(state).lap });
}
