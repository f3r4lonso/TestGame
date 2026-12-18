import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cardIndex, scoreLabel } from '../../games/truco/cards.js';
import { cardPower, createDeck, envidoPoints } from '../../games/truco/truquito/engine/cards.js';
import {
  actorOf,
  applyAction,
  createGame,
  legalActions,
  roundWinner,
  viewFor,
} from '../../games/truco/truquito/engine/game.js';
import { mediumBot } from '../../games/truco/truquito/bots/medium.js';

test('cada carta del motor resuelve una carta local con la misma fuerza y tanto', () => {
  const deck = JSON.parse(
    readFileSync(new URL('../../games/truco/data/deck.json', import.meta.url)),
  );
  const localCard = cardIndex(deck);
  const engineCards = createDeck();
  const matches = engineCards.map(localCard);
  assert.equal(new Set(matches.map((card) => card.id)).size, 40);
  for (const [index, card] of engineCards.entries()) {
    assert.equal(matches[index].trucoRank, cardPower(card));
    assert.equal(matches[index].envido, envidoPoints([card]));
  }
  assert.equal(localCard({ suit: 'espada', rank: 7 }).id, 'espadas_07');
});

test('el marcador distingue el paso de malas a buenas', () => {
  assert.equal(scoreLabel(14, 15), '14 malas');
  assert.equal(scoreLabel(14, 30), '14 malas · 0 buenas');
  assert.equal(scoreLabel(15, 30), '15 malas · 0 buenas');
  assert.equal(scoreLabel(16, 30), '15 malas · 1 buena');
});

test('el bot puede actuar con su vista privada y ambas metas cierran la partida', () => {
  for (const target of [15, 30]) {
    const game = createGame({ target, flor: false }, 22);
    const rival = actorOf(game);
    const view = viewFor(game, rival);
    assert.equal(view.round.dealt[1 - rival], null);
    assert.equal(Object.hasOwn(view, 'seed'), false);
    assert.equal(
      applyAction(
        game,
        rival,
        mediumBot(view, legalActions(view, rival), () => 0.5),
      ).ok,
      true,
    );

    game.scores[1 - rival] = target - 1;
    const result = applyAction(game, rival, { type: 'mazo' });
    assert.equal(result.state.winner, 1 - rival);
    assert.equal(result.state.scores[1 - rival], target);
  }
});

test('la tercera parda da la mano a quien ganó la primera baza', () => {
  assert.equal(roundWinner({ mano: 0, tricks: [1, 0, 'parda'].map((winner) => ({ winner })) }), 1);
});
