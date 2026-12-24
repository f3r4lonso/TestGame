// Recorrido del pasillo, de izquierda a derecha.
import { hallGames } from './catalog.js';

// Lo que hay justo después de cada máquina, además de la siguiente.
const AFTER = {
  fruitninja: [{ type: 'toy', id: 'dj' }],
  2048: [{ type: 'boss', id: 'boss' }], // última de Puzzle
  connect4: [{ type: 'toy', id: 'hacker' }],
  battleship: [{ type: 'about', id: 'about' }], // última del pasillo (Truco y Solitario están en la caja)
};

const tvId = 'mundial-2026';
export const stations = hallGames()
  .filter(({ id }) => id !== tvId)
  .flatMap(({ id }) => [
    { type: 'cabinet', id },
    ...(AFTER[id] ?? []),
    ...(AFTER[id]?.[0].type === 'boss' ? [{ type: 'cabinet', id: tvId, zoneSign: false }] : []),
  ]);
