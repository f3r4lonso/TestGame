// Geometría pura del tablero por bloques (sin Three.js, para poder probarla en Node).
// El mundo se dibuja en CASILLAS (1 unidad = 1 casilla); la simulación trabaja en BLOQUES de
// 2 × 2 casillas. El mapa son 25 × 16 bloques = 50 × 32 casillas.
import { BLOCK } from './sim/data.js';

export { BLOCK };

export const blockToTile = (b) => b * BLOCK;
export const tileToBlock = (t) => Math.floor(t / BLOCK);

// Centro de un bloque en coordenadas del mundo (x, z)
export const blockCenter = (bx, by) => ({ x: bx * BLOCK + BLOCK / 2, z: by * BLOCK + BLOCK / 2 });

// Bloque que contiene un punto del mundo
export const worldToBlock = (x, z) => ({ x: Math.floor(x / BLOCK), y: Math.floor(z / BLOCK) });

// Las 4 casillas (tx, ty) de un bloque
export function blockTiles(bx, by) {
  const out = [];
  for (let dy = 0; dy < BLOCK; dy++) {
    for (let dx = 0; dx < BLOCK; dx++) out.push({ x: bx * BLOCK + dx, y: by * BLOCK + dy });
  }
  return out;
}

// ¿Tocan dos bloques (8 vecinos, distintos)?
export const touches = (a, b) =>
  (a.x !== b.x || a.y !== b.y) && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

// Ángulos (grados) de cada criatura dentro del bloque según cuántas hay; 0 = delante del héroe
// (hacia el siguiente bloque del camino). El héroe pelea en el centro del bloque.
const SLOT_ANGLES = [
  [],
  [0],
  [-50, 50],
  [0, 115, -115],
  [-45, 45, 135, -135],
  [0, 72, -72, 144, -144],
];
export const SLOT_RADIUS = 0.86;

// Desplazamientos (x, z) en unidades del mundo desde el centro del bloque para `count`
// criaturas (hasta 5). (dirX, dirZ) = vector unitario del camino hacia el bloque siguiente.
export function creatureSlots(count, dirX = 0, dirZ = 1) {
  const n = Math.max(0, Math.min(5, count));
  const angles = SLOT_ANGLES[n] || [];
  return angles.map((deg) => {
    const a = (deg * Math.PI) / 180;
    const fwd = Math.cos(a) * SLOT_RADIUS;
    const side = Math.sin(a) * SLOT_RADIUS;
    return { x: dirX * fwd - dirZ * side, z: dirZ * fwd + dirX * side };
  });
}

// Tamaño del grupo de Montañas conectadas ortogonalmente al que pertenece cada Montaña
export function mountainGroupSizes(tiles) {
  const mts = tiles.filter((t) => t.card === 'montana');
  const size = new Map();
  for (const m of mts) {
    if (size.has(m)) continue;
    const group = [m];
    const seen = new Set([m]);
    for (let i = 0; i < group.length; i++) {
      for (const o of mts) {
        if (!seen.has(o) && Math.abs(o.x - group[i].x) + Math.abs(o.y - group[i].y) === 1) {
          seen.add(o);
          group.push(o);
        }
      }
    }
    for (const g of group) size.set(g, group.length);
  }
  return size;
}

// Variante visual de una carta según sus vecinas (combos). '' = sin combo.
//   montana  + ≥3 conectadas   -> cordillera
//   pradera  + lago            -> vergel          (y el lago, 'vergel')
//   bosque   + pantano         -> podrido ; bosque + pradera -> pradera
//   pantano  + bosque          -> podrido
//   cementerio + altar         -> necropolis (y el altar)
//   torre    + montaña         -> montana (torre elevada)
export function tileVariant(tile, tiles, groupSizes = mountainGroupSizes(tiles)) {
  const near = (card) => tiles.some((o) => o.card === card && touches(o, tile));
  switch (tile.card) {
    case 'montana':
      return (groupSizes.get(tile) ?? 1) >= 3 ? 'cordillera' : '';
    case 'pradera':
      return near('lago') ? 'vergel' : '';
    case 'lago':
      return near('pradera') ? 'vergel' : '';
    case 'bosque':
      return near('pantano') ? 'podrido' : near('pradera') ? 'pradera' : '';
    case 'pantano':
      return near('bosque') ? 'podrido' : '';
    case 'cementerio':
      return near('altar') ? 'necropolis' : '';
    case 'altar':
      return near('cementerio') ? 'necropolis' : '';
    case 'cofre':
      return tile.opened ? 'abierto' : '';
    case 'torre': // 'montana', 'nv3' o 'montana nv3'
      return [near('montana') && 'montana', tile.level > 1 && `nv${tile.level}`]
        .filter(Boolean)
        .join(' ');
    default:
      return '';
  }
}

// Redondeo para mostrar: enteros salvo por debajo de 1 (un decimal)
export function roundDisplay(v) {
  if (!Number.isFinite(v)) return 0;
  return Math.abs(v) < 1 ? Math.round(v * 10) / 10 : Math.round(v);
}
