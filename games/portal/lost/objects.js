// Lo que hay en la caja de objetos perdidos, en el orden en que se dibuja. Sin DOM.
// `kind: 'game'` abre un juego con `openGame`; `kind: 'toy'` se usa dentro de la caja.
export const lostObjects = [
  { id: 'truco', name: 'Mazo de truco', owner: 'el Tato', kind: 'game', gameId: 'truco' },
  { id: 'solitaire', name: 'Baraja francesa', owner: 'la abuela Beba', kind: 'game', gameId: 'solitaire' },
  { id: 'cubo', name: 'Cubo del gaspacho', owner: 'el gaspacho', kind: 'game', gameId: 'cubo' },
  { id: 'pokedex', name: 'Pokédex', owner: 'Pablo', kind: 'toy' },
  { id: 'eight', name: 'Bola 8 mágica', owner: 'Madame Zulema', kind: 'toy' },
  { id: 'maze', name: 'Laberinto de bolita', owner: 'el Minotauro', kind: 'toy' },
  { id: 'walkman', name: 'Walkman', owner: 'el Morry', kind: 'toy' },
];

// Con la Pokédex apagada no queda ni rastro de ella. Devuelve una lista nueva.
export function availableObjects({ pokedex }) {
  return lostObjects.filter((object) => pokedex || object.id !== 'pokedex');
}

// Fuente de frases del jefe al sacar un objeto.
export function speechSource(id) {
  return id === 'pokedex' ? 'pokedex' : `lost-${id}`;
}
