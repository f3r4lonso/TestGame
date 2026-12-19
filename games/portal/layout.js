// Recorrido del pasillo, de izquierda a derecha.
import { hallGames } from './catalog.js';

// Lo que hay justo después de cada máquina, además de la siguiente.
const AFTER = {
  fruitninja: { type: 'toy', id: 'bubbles' },
  tetris: { type: 'toy', id: 'forbidden' },
  2048: { type: 'boss', id: 'boss' }, // última de Puzzle
  checkers: { type: 'toy', id: 'cans' },
  battleship: { type: 'about', id: 'about' }, // última del pasillo (Truco y Solitario están en la caja)
};

const tvId = 'mundial-2026';
export const stations = hallGames()
  .filter(({ id }) => id !== tvId)
  .flatMap(({ id }) => [
    { type: 'cabinet', id },
    ...(AFTER[id] ? [AFTER[id]] : []),
    ...(AFTER[id]?.type === 'boss' ? [{ type: 'cabinet', id: tvId, zoneSign: false }] : []),
  ]);
