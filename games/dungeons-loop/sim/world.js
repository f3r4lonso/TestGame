// Mundo de 9 bucles con un diseño fijo (sin azar). Cada bucle usa las coordenadas de su
// propio mapa; su campamento es path[0] y `exit` es el índice del cruce de salida.
// `links` son los caminos entre bucles, en coordenadas del mundo (ver `mapOrigin`).
// De momento el mundo existe aparte de la partida, que sigue usando su propio mapa.
import { WORLD_MAP, WORLD_LOOPS } from './data.js';

const { width, height, border } = WORLD_MAP;

// Bloque del mundo donde empieza el mapa de un bucle. Cada mapa lleva su marco alrededor.
export const mapOrigin = ({ col, row }) => ({
  x: col * (width + 2 * border) + border,
  y: row * (height + 2 * border) + border,
});

// Bloques de un tramo recto, desde `a` (incluido) hasta `b` (excluido).
function segment([ax, ay], [bx, by]) {
  const dx = Math.sign(bx - ax);
  const dy = Math.sign(by - ay);
  const steps = Math.abs(bx - ax) + Math.abs(by - ay);
  return Array.from({ length: steps }, (_, k) => ({ x: ax + dx * k, y: ay + dy * k }));
}

const indexOfBlock = (path, [x, y]) => path.findIndex((c) => c.x === x && c.y === y);

function buildLoop({ col, row, camp, exit, corners }, i) {
  const ring = corners.flatMap((c, k) => segment(c, corners[(k + 1) % corners.length]));
  const start = indexOfBlock(ring, camp);
  const path = ring.slice(start).concat(ring.slice(0, start));
  const exitIndex = exit === null ? null : indexOfBlock(path, exit);
  return { id: i + 1, col, row, width, height, path, exit: exitIndex };
}

function buildLink(from, to) {
  const toWorld = (loop, c) => [mapOrigin(loop).x + c.x, mapOrigin(loop).y + c.y];
  const cells = segment(toWorld(from, from.path[from.exit]), toWorld(to, to.path[0]));
  return { from: from.id, to: to.id, cells: cells.slice(1) };
}

export function generateWorld() {
  const loops = WORLD_LOOPS.map(buildLoop);
  const links = loops.slice(1).map((to, i) => buildLink(loops[i], to));
  // `road`: bloques de cada mapa ocupados por los enlaces (no admiten cartas)
  const cells = links.flatMap((link) => link.cells);
  for (const loop of loops) {
    const origin = mapOrigin(loop);
    loop.road = cells
      .map((c) => ({ x: c.x - origin.x, y: c.y - origin.y }))
      .filter((c) => c.x >= 0 && c.x < width && c.y >= 0 && c.y < height);
  }
  return { loops, links };
}
