// Generación del bucle de Senda Eterna: un ciclo cerrado de casillas en una
// cuadrícula de 21 × 12. Se parte de un rectángulo y se deforma empujando
// tramos hacia fuera o hacia dentro, validando las reglas tras cada empujón.
import { nextInt } from './rng.js';

export const WIDTH = 21;
export const HEIGHT = 12;
const MIN_LEN = 36;
const MAX_LEN = 44;

const key = (c) => c.y * WIDTH + c.x;

// Un ciclo es válido si está en la cuadrícula, no repite casillas y ninguna
// casilla toca ortogonalmente a otra salvo sus dos vecinas de la secuencia.
function isValid(path) {
  const n = path.length;
  const index = new Map();
  for (let i = 0; i < n; i++) {
    const c = path[i];
    if (c.x < 0 || c.x >= WIDTH || c.y < 0 || c.y >= HEIGHT) return false;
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

// Empuja un tramo recto de 4 casillas (i..i+3) una casilla hacia un lado: las
// dos centrales se sustituyen por cuatro desplazadas (añade dos casillas).
// Devuelve null si el tramo no es recto.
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
  // Se rota para que el tramo quede al principio y se evita el empalme con el final
  const rest = [];
  for (let k = 4; k < n; k++) rest.push(path[(i + k) % n]);
  return [run[0], ...moved, run[3], ...rest];
}

export function generateLoop(seed) {
  const state = { rng: seed >>> 0 };
  for (let attempt = 0; attempt < 50; attempt++) {
    const w = 5 + nextInt(state, 5);
    const h = 4 + nextInt(state, 3);
    const x0 = 2 + nextInt(state, WIDTH - w - 3);
    const y0 = 2 + nextInt(state, HEIGHT - h - 3);
    let path = rectangle(x0, y0, w, h);
    const target = MIN_LEN + 2 * nextInt(state, (MAX_LEN - MIN_LEN) / 2 + 1);
    let tries = 0;
    while (path.length < target && tries < 400) {
      tries++;
      const next = bump(path, nextInt(state, path.length), nextInt(state, 2) ? 1 : -1);
      if (next && isValid(next)) path = next;
    }
    if (path.length < MIN_LEN || path.length > MAX_LEN || !isValid(path)) continue;
    // La hoguera es una casilla cualquiera del ciclo
    const start = nextInt(state, path.length);
    path = path.slice(start).concat(path.slice(0, start));
    return { width: WIDTH, height: HEIGHT, path };
  }
  // Respaldo: cuadrado de 10 × 10 (36 casillas)
  return { width: WIDTH, height: HEIGHT, path: rectangle(5, 1, 10, 10) };
}
