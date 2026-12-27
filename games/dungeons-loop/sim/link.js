// Camino de enlace entre dos bucles vecinos. El héroe lo recorre bloque a bloque; mientras tanto
// ningún bucle avanza. Al acabar, `travelTo` lo deja en el bucle de destino.
import { generateWorld, mapOrigin } from './world.js';
import { travelTo, unlockLoop } from './travel.js';
import { createGuardian, guardianTick } from './guardian.js';
import { GUARDIAN } from './data.js';

const WORLD = generateWorld();

// Bloques del mundo del recorrido: [cruce de salida, ...enlace, campamento del siguiente], o al
// revés si se retrocede
const ROUTES = new Map();
function route(from, to) {
  const key = `${from}>${to}`;
  if (!ROUTES.has(key)) {
    const lo = Math.min(from, to);
    const a = WORLD.loops[lo];
    const b = WORLD.loops[lo + 1];
    const toWorld = (loop, c) => ({ x: mapOrigin(loop).x + c.x, y: mapOrigin(loop).y + c.y });
    const cells = [toWorld(a, a.path[a.exit]), ...WORLD.links[lo].cells, toWorld(b, b.path[0])];
    ROUTES.set(key, from < to ? cells : cells.reverse());
  }
  return ROUTES.get(key);
}

// Bloques que se avanzan de un extremo al otro
export const linkLength = (from, to) => route(from, to).length - 1;

// Entra en el enlace hacia `to`. Hacia delante espera un Guardián y el bucle de destino se abre
// al vencerlo; hacia atrás no hay Guardián
export function startLink(state, to) {
  const from = state.loopIndex;
  const forward = to > from;
  if (!forward) unlockLoop(state, to);
  const hero = state.hero;
  hero.link = { from, to, pos: 0, guard: forward ? createGuardian(state, from) : null };
  hero.fightBlock = null;
  hero.charge = false;
  state.exitMark = null;
  state.bossMark = null; // el jefe se queda en su bucle, listo
  state.events.push({ type: 'linkStart', from, to });
}

// Avanza `step` bloques por el enlace (o pelea con el Guardián que corta el paso); al llegar,
// cambia de bucle. Devuelve false si el héroe muere.
export function linkTick(state, step) {
  const link = state.hero.link;
  if (link.guard && link.pos >= GUARDIAN.linkPos) return guardianTick(state);
  link.pos = link.guard ? Math.min(GUARDIAN.linkPos, link.pos + step) : link.pos + step;
  if (link.pos < linkLength(link.from, link.to)) return true;
  const arrival = link.to > link.from ? 0 : WORLD.loops[link.to].exit;
  travelTo(state, link.to, arrival);
  return true;
}

// Bloque del enlace donde espera el Guardián, en coordenadas del mapa del bucle actual
export function guardianBlock(state) {
  const { from, to } = state.hero.link;
  const c = route(from, to)[GUARDIAN.linkPos];
  const o = mapOrigin(WORLD.loops[state.loopIndex]);
  return { x: c.x - o.x, y: c.y - o.y };
}

// Posición en el enlace, en bloques del mapa del bucle actual (el de origen hasta llegar)
export function linkWorldPos(state) {
  const { from, to, pos } = state.hero.link;
  const cells = route(from, to);
  const last = cells.length - 1;
  const i = Math.min(Math.floor(pos), last);
  const f = pos - i;
  const a = cells[i];
  const b = cells[Math.min(i + 1, last)];
  const o = mapOrigin(WORLD.loops[state.loopIndex]);
  const dirX = Math.sign(b.x - a.x);
  const dirY = Math.sign(b.y - a.y);
  return { x: a.x - o.x + 0.5 + dirX * f, y: a.y - o.y + 0.5 + dirY * f, dirX, dirY };
}
