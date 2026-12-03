// Recorrido del pasillo, de izquierda a derecha.
import { hallGames } from './catalog.js';

// Lo que hay justo después de cada máquina, además de la siguiente.
const AFTER = {
  fruitninja: { type: 'toy', id: 'bubbles' },
  tetris: { type: 'toy', id: 'forbidden' },
  2048: { type: 'boss', id: 'boss' }, // última de Puzzle
  checkers: { type: 'toy', id: 'cans' },
  solitaire: { type: 'about', id: 'about' }, // última del pasillo
};

export const stations = hallGames().flatMap(({ id }) => [
  { type: 'cabinet', id },
  ...(AFTER[id] ? [AFTER[id]] : []),
]);
