const suits = { espada: 'espadas', basto: 'bastos', oro: 'oros', copa: 'copas' };

export function cardIndex(deck) {
  const cards = new Map(
    deck.cards.filter((card) => card.inTrucoDeck).map((card) => [card.id, card]),
  );
  return ({ suit, rank }) => cards.get(`${suits[suit]}_${String(rank).padStart(2, '0')}`);
}

export function scoreLabel(score, target) {
  const malas = `${Math.min(score, 15)} malas`;
  if (target === 15) return malas;
  const buenas = Math.max(0, score - 15);
  return `${malas} · ${buenas} ${buenas === 1 ? 'buena' : 'buenas'}`;
}
