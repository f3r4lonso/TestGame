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

test('el catálogo tiene 23 juegos únicos, sin icono y con categoría conocida', () => {
  assert.equal(games.length, 23);
  assert.equal(new Set(ids(games)).size, 23);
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

test('Bastión de los Seis aparece como juego Arcade para hasta cuatro personas', () => {
  const [game] = searchGames({ filter: 'arcade', query: 'bastion de los seis' });
  assert.ok(game, 'debe aparecer en una búsqueda dentro de Arcade');
  assert.equal(game.id, 'element-td');
  assert.equal(game.players, '1-4');
  assert.equal(game.external, true);
});

test('Mundial 2026 aparece en Arcade por fútbol y avisa del modo móvil', () => {
  const [game] = searchGames({ filter: 'arcade', query: 'futbol mundial' });
  assert.equal(game?.id, 'mundial-2026');
  assert.equal(game.title, 'Mundial 2026');
  assert.equal(game.players, '1-2');
  assert.equal(game.path, 'https://f3r4lonso.github.io/mundial-2026/');
  assert.match(game.desc, /móvil.*horizontal.*solo contra el bot/i);
});

test('Dungeons Loop es local, está en Arcade y se juega en solitario', () => {
  const [game] = searchGames({ filter: 'arcade', query: 'roguelite jefes' });
  assert.equal(game?.id, 'dungeons-loop');
  assert.equal(game.players, '1');
  assert.equal(game.external, false);
  assert.equal(game.path, 'games/dungeons-loop/index.html');
});

test('Laberinto de Arrakis es local, está en Mesa antes de Go y se puede jugar en solitario', () => {
  const found = searchGames({ filter: 'mesa', query: 'ARRÁKIS 1-4 jugadores' });
  assert.deepEqual(ids(found), ['laberinto-arrakis']);
  const [game] = found;
  assert.equal(game.title, 'Laberinto de Arrakis');
  assert.equal(game.path, 'games/laberinto-arrakis/index.html');
  assert.equal(game.external, false);
  assert.deepEqual(ids(searchGames({ filter: 'arcade', query: 'arrakis' })), []);
  const index = games.indexOf(game);
  assert.equal(games[index + 1]?.id, 'go');
  assert.deepEqual(ids(hallGames().filter(({ category }) => category === 'mesa')), [
    'chess', 'laberinto-arrakis', 'go', 'checkers', 'tictactoe', 'connect4', 'battleship',
  ]);
});

test('los siete juegos externos tienen una dirección https y los demás una ruta del portal', () => {
  const external = games.filter((game) => game.external).map((game) => game.id);
  assert.deepEqual(external.sort(), [
    'bad-education', 'chess', 'element-td', 'fruitninja', 'mago', 'memory', 'mundial-2026',
  ]);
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
  const inHall = games.filter((g) => g.place !== 'lost');
  assert.deepEqual(CATEGORY_ORDER, ['arcade', 'puzzle', 'mesa', 'cartas']);
  // Las zonas sin máquinas (Cartas, desde que sus juegos están en la caja) no aparecen.
  assert.deepEqual(
    [...new Set(hall.map((g) => g.category))],
    CATEGORY_ORDER.filter((category) => inHall.some((g) => g.category === category)),
  );
  assert.deepEqual(
    ids(hall),
    CATEGORY_ORDER.flatMap((category) => ids(inHall.filter((g) => g.category === category))),
  );
  assert.deepEqual(ids(games), before);
});

test('Truco y Solitario viven en la caja de objetos perdidos, no en el pasillo', () => {
  const hall = ids(hallGames());
  for (const id of ['truco', 'solitaire']) {
    assert.ok(!hall.includes(id), `${id} sigue en el pasillo`);
    const game = games.find((g) => g.id === id);
    assert.ok(game, `${id} desapareció del catálogo`);
    assert.equal(game.place, 'lost', id);
  }
  assert.deepEqual(ids(games.filter((g) => g.place === 'lost')).sort(), ['solitaire', 'truco']);
  assert.equal(hall.length, games.length - 2);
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
  assert.deepEqual(ids(searchGames({ query: '1-4 jugadores' })), ['element-td', 'laberinto-arrakis']);
  assert.deepEqual(ids(searchGames({ query: 'nigromante 1 jugador' })), ['mago']);
});

test('filtra por categoría y combina filtro con búsqueda', () => {
  assert.equal(searchGames({ filter: 'arcade' }).length, 10);
  assert.equal(searchGames({ filter: 'mesa' }).length, 7);
  assert.equal(searchGames({ filter: 'arcade', query: 'logica' }).length, 0);
  assert.equal(searchGames({}).length, 23);
  assert.equal(searchGames().length, 23);
});

test('etiqueta de jugadores en singular y plural', () => {
  assert.equal(playersLabel('1'), '1 jugador');
  assert.equal(playersLabel('1-2'), '1-2 jugadores');
});
