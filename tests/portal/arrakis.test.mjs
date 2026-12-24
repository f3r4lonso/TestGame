import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, insertTile, movePlayer, previewInsertion, reachableCells, rotateSpare,
} from '../../games/laberinto-arrakis/engine.js';

function openBoard() {
  const game = createGame(2, () => 0.5);
  game.board = game.board.map((tile) => ({ ...tile, exits: 15 }));
  game.spare = { ...game.spare, exits: 15 };
  return game;
}

test('reparte 24 objetivos únicos presentes en el tablero o la loseta sobrante', () => {
  for (const count of [2, 3, 4]) {
    const game = createGame(count);
    const cards = game.players.flatMap((player) => player.cards);
    const tiles = [...game.board, game.spare];
    assert.equal(game.board.length, 49);
    assert.equal(game.board.filter((tile) => tile.fixed).length, 16);
    assert.ok(game.players.every((player) => player.lives === 3 && player.cards.length === 24 / count));
    assert.equal(new Set(cards).size, 24);
    assert.deepEqual(tiles.flatMap((tile) => tile.goal ? [tile.goal] : []).sort(), cards.sort());
  }
});

test('rota la loseta, envuelve fichas expulsadas y bloquea la inserción inversa', () => {
  const game = openBoard();
  game.spare.exits = 3;
  assert.equal(rotateSpare(game).spare.exits, 6);
  game.players[1].cell = 43;
  const shifted = insertTile(game, 'top', 1);
  assert.equal(shifted.players[1].cell, 1);
  const next = movePlayer(shifted, 0);
  assert.equal(previewInsertion(next, 'bottom', 1), null);
});

test('anticipa una captura sin mutar el turno y devuelve al rival a base', () => {
  const game = openBoard();
  game.worm = 24;
  game.players[1].cell = 10;
  game.players[1].completed = 1;
  const snapshot = structuredClone(game);
  const preview = previewInsertion(game, 'top', 1);
  assert.deepEqual(preview.path, [17, 10]);
  assert.equal(preview.captured, 1);
  assert.deepEqual(game, snapshot);

  const next = insertTile(game, 'top', 1);
  assert.equal(next.players[1].cell, 48);
  assert.equal(next.players[1].lives, 2);
  assert.equal(next.players[1].completed, 1);
  assert.equal(next.worm, 10);
});

test('el gusano se acerca por los pasillos aunque no pueda alcanzar la loseta de entrada', () => {
  const game = openBoard();
  assert.deepEqual(previewInsertion(game, 'top', 1).path, [17, 10, 3]);
  game.spare.exits = 0;
  assert.deepEqual(previewInsertion(game, 'top', 1).path, [17, 10, 3]);
  game.board[24].exits = 0;
  assert.deepEqual(previewInsertion(game, 'top', 1).path, []);
});

test('si el gusano se come al jugador activo, pierde la tercera vida y no puede mover', () => {
  const game = openBoard();
  game.players[0].cell = 17;
  game.players[0].lives = 1;
  const next = insertTile(game, 'top', 1);
  assert.equal(next.players[0].lives, 0);
  assert.equal(next.players[0].cell, null);
  assert.equal(next.active, 1);
  assert.equal(next.phase, 'insert');
  assert.equal(next.result, null);
  assert.equal(movePlayer(next, 0), next);
});

test('la base protege a su propio jugador, pero no a una ficha rival en esa casilla', () => {
  const game = openBoard();
  game.worm = 7;
  game.players[1].cell = 0;
  assert.equal(previewInsertion(game, 'top', 1).captured, 1);
});

test('la última carta se cobra en su loseta y solo se gana tras volver a base', () => {
  const game = openBoard();
  const player = game.players[0];
  game.phase = 'move';
  player.completed = player.cards.length - 1;
  game.board[1].goal = player.cards.at(-1);
  assert.ok(reachableCells(game).includes(1));
  const collected = movePlayer(game, 1);
  assert.equal(collected.players[0].completed, player.cards.length);
  assert.equal(collected.result, null);
  const returnTurn = { ...collected, active: 0, phase: 'move' };
  assert.deepEqual(movePlayer(returnTurn, 0).result, { winner: 0 });
});
