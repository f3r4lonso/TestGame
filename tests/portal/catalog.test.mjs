import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  games,
  hallGames,
  normalize,
  playersLabel,
  searchGames,
} from '../../games/portal/catalog.js';

const ids = (list) => list.map((game) => game.id);

test('el catálogo tiene 19 juegos únicos, sin icono y con categoría conocida', () => {
  assert.equal(games.length, 19);
  assert.equal(new Set(ids(games)).size, 19);
  const local = (id) => games.find((game) => game.id === id);
  assert.equal(local('pacman')?.path, 'games/pacman/index.html');
  assert.equal(local('baker-woman')?.path, 'games/baker-woman/index.html');
  assert.equal(local('pacman').category, 'arcade');
  assert.equal(local('baker-woman').category, 'arcade');
  assert.equal(local('truco').path, 'games/truco/index.html');
  assert.equal(local('truco').category, 'cartas');
  for (const game of games) {
    assert.equal('icon' in game, false, game.id);
    assert.ok(CATEGORY_LABELS[game.category], game.id);
  }
});

test('Element TD aparece como juego Arcade para hasta cuatro personas', () => {
  const [game] = searchGames({ filter: 'arcade', query: 'element td' });
  assert.ok(game, 'debe aparecer en una búsqueda dentro de Arcade');
  assert.equal(game.id, 'element-td');
  assert.equal(game.players, '1-4');
  assert.equal(game.external, true);
});

test('los cinco juegos externos tienen una dirección https y los demás una ruta del portal', () => {
  const external = games.filter((game) => game.external).map((game) => game.id);
  assert.deepEqual(external.sort(), ['chess', 'element-td', 'fruitninja', 'mago', 'memory']);
  for (const game of games) {
    assert.equal(/^https:\/\//.test(game.path), !!game.external, game.id);
  }
  assert.equal(
    games.find((game) => game.id === 'fruitninja').path,
    'https://f3r4lonso.github.io/fruit-ninja/',
  );
});

test('el pasillo agrupa por zona, conserva el orden interno y no altera el catálogo', () => {
  const before = ids(games);
  const hall = hallGames();
  assert.deepEqual(CATEGORY_ORDER, ['arcade', 'puzzle', 'mesa', 'cartas']);
  assert.deepEqual([...new Set(hall.map((g) => g.category))], CATEGORY_ORDER);
  assert.deepEqual(
    ids(hall),
    CATEGORY_ORDER.flatMap((category) => ids(games.filter((g) => g.category === category))),
  );
  assert.deepEqual(ids(games), before);
});

test('busca sin distinguir tildes ni mayúsculas y exige todos los términos', () => {
  assert.equal(normalize('  LÓGICA '), 'logica');
  assert.deepEqual(ids(searchGames({ query: 'logica' })), ['minesweeper']);
  assert.deepEqual(ids(searchGames({ query: 'LÓGICA' })), ['minesweeper']);
  assert.deepEqual(ids(searchGames({ query: 'minas logica' })), ['minesweeper']);
  assert.equal(searchGames({ query: 'logica solitario' }).length, 0);
  assert.equal(searchGames({ query: 'zzzz' }).length, 0);
});

test('busca en título, descripción, categoría y jugadores', () => {
  assert.deepEqual(ids(searchGames({ query: 'conecta 4' })), ['connect4']);
  assert.deepEqual(ids(searchGames({ query: 'bombas' })), ['fruitninja']);
  assert.ok(ids(searchGames({ query: 'mesa' })).includes('go'));
  assert.deepEqual(ids(searchGames({ query: '1-4 jugadores' })), ['mago', 'element-td']);
});

test('filtra por categoría y combina filtro con búsqueda', () => {
  assert.equal(searchGames({ filter: 'arcade' }).length, 7);
  assert.equal(searchGames({ filter: 'arcade', query: 'logica' }).length, 0);
  assert.equal(searchGames({}).length, 19);
  assert.equal(searchGames().length, 19);
});

test('etiqueta de jugadores en singular y plural', () => {
  assert.equal(playersLabel('1'), '1 jugador');
  assert.equal(playersLabel('1-2'), '1-2 jugadores');
});
