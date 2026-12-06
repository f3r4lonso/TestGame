// Generación del bucle de Senda Eterna 3D: un ciclo cerrado de bloques en una
// cuadrícula de 16 x 10. Se parte de un rectángulo y se deforma empujando tramos
// rectos hacia fuera o hacia dentro, validando las reglas tras cada empujón.
// Convención: el bloque (x, y) ocupa [x, x+1) × [y, y+1); su centro es (x+0,5, y+0,5).
import { nextInt } from './rng.js';
import { WIDTH, HEIGHT, MIN_LEN, MAX_LEN } from './data.js';

const key = (c) => c.y * WIDTH + c.x;

// Válido: dentro de la cuadrícula (con margen de 1), sin repetir bloques y
// sin que ninguna toque ortogonalmente a otra salvo sus dos vecinas.
function isValid(path) {
  const n = path.length;
  const index = new Map();
  for (let i = 0; i < n; i++) {
    const c = path[i];
    if (c.x < 1 || c.x >= WIDTH - 1 || c.y < 1 || c.y >= HEIGHT - 1) return false;
    if (index.has(key(c))) return false;
    index.set(key(c), i);
  }
  for (let i = 0; i < n; i++) {
    const c = path[i];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const j = index.get(key({ x: c.x + dx, y: c.y + dy }));
      if (j === undefined) continue;
      const diff = (j - i + n) % n;
      if (diff !== 1 && diff !== n - 1) return false;
    }
  }
  return true;
}

function rectangle(x0, y0, w, h) {
  const path = [];
  for (let x = x0; x < x0 + w; x++) path.push({ x, y: y0 });
  for (let y = y0 + 1; y < y0 + h; y++) path.push({ x: x0 + w - 1, y });
  for (let x = x0 + w - 2; x >= x0; x--) path.push({ x, y: y0 + h - 1 });
  for (let y = y0 + h - 2; y > y0; y--) path.push({ x: x0, y });
  return path;
}

// Empuja un tramo recto de 4 bloques (i..i+3) un bloque hacia un lado: las
// dos centrales se sustituyen por cuatro desplazadas (añade dos bloques).
function bump(path, i, side) {
  const n = path.length;
  const run = [0, 1, 2, 3].map((k) => path[(i + k) % n]);
  const dx = run[1].x - run[0].x;
  const dy = run[1].y - run[0].y;
  for (let k = 1; k < 3; k++) {
    if (run[k + 1].x - run[k].x !== dx || run[k + 1].y - run[k].y !== dy) return null;
  }
  const nx = -dy * side;
  const ny = dx * side;
  const moved = run.map((c) => ({ x: c.x + nx, y: c.y + ny }));
  const rest = [];
  for (let k = 4; k < n; k++) rest.push(path[(i + k) % n]);
  return [run[0], ...moved, run[3], ...rest];
}

// Genera el bucle consumiendo el PRNG de `rngState` ({ rng }).
export function generateLoopWith(rngState) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const w = 6 + nextInt(rngState, 4);
    const h = 4 + nextInt(rngState, 3);
    const x0 = 2 + nextInt(rngState, WIDTH - w - 3);
    const y0 = 2 + nextInt(rngState, HEIGHT - h - 3);
    let path = rectangle(x0, y0, w, h);
    const target = MIN_LEN + 2 * nextInt(rngState, (MAX_LEN - MIN_LEN) / 2 + 1);
    let tries = 0;
    while (path.length < target && tries < 3000) {
      tries++;
      const next = bump(path, nextInt(rngState, path.length), nextInt(rngState, 2) ? 1 : -1);
      if (next && isValid(next)) path = next;
    }
    if (path.length < MIN_LEN || path.length > MAX_LEN || !isValid(path)) continue;
    // La hoguera (path[0]) es un bloque cualquiera del ciclo
    const start = nextInt(rngState, path.length);
    path = path.slice(start).concat(path.slice(0, start));
    return { width: WIDTH, height: HEIGHT, path };
  }
  // Respaldo: rectángulo de 26 × 16 (50 bloques)
  return { width: WIDTH, height: HEIGHT, path: rectangle(3, 2, 10, 6) };
}

export function generateLoop(seed) {
  return generateLoopWith({ rng: seed >>> 0 });
}

// Índice de el bloque del camino en (x, y), o -1.
export function pathIndexAt(map, x, y) {
  for (let i = 0; i < map.path.length; i++) {
    if (map.path[i].x === x && map.path[i].y === y) return i;
  }
  return -1;
}

// ¿Tocan dos bloques (8 vecinas, distintas)?
export function touches8(a, b) {
  return (a.x !== b.x || a.y !== b.y) && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
}

// Distancia a lo largo del bucle entre dos índices del camino (el menor de los dos sentidos).
export function loopDistance(map, i, j) {
  const n = map.path.length;
  const d = Math.abs(i - j) % n;
  return Math.min(d, n - d);
}

// Distancia de Chebyshev entre dos bloques.
export function cheb(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}
