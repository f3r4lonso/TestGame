// Utilidades sobre el mapa de un bucle.
// Convención: el bloque (x, y) ocupa [x, x+1) × [y, y+1); su centro es (x+0,5, y+0,5).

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
