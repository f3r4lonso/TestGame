import assert from 'node:assert/strict';
import { test } from 'node:test';
import { games, hallGames } from '../../games/portal/catalog.js';
import { stations } from '../../games/portal/layout.js';

const ids = stations.map((station) => station.id);
const categoryOf = (id) => games.find((game) => game.id === id)?.category;

test('las máquinas siguen el orden del pasillo y ningún id se repite', () => {
  const cabinets = stations.filter((station) => station.type === 'cabinet');
  assert.deepEqual(
    cabinets.map((station) => station.id),
    hallGames().map((game) => game.id),
  );
  assert.equal(new Set(ids).size, ids.length);
});

test('Mundial 2026 cierra Arcade antes de Puzzle', () => {
  const index = ids.indexOf('mundial-2026');
  assert.equal(stations[index]?.type, 'cabinet');
  assert.equal(categoryOf(ids[index - 1]), 'arcade');
  assert.equal(categoryOf(ids[index + 1]), 'puzzle');
});

test('el jefe separa Puzzle y Mesa, y Nosotros cierra el pasillo', () => {
  const boss = stations.findIndex((station) => station.type === 'boss');
  assert.equal(categoryOf(ids[boss - 1]), 'puzzle');
  assert.equal(categoryOf(ids[boss + 1]), 'mesa');
  assert.deepEqual(stations.at(-1), { type: 'about', id: 'about' });
});

test('cada juguete está entre dos máquinas de su zona', () => {
  for (const [toy, zone] of [
    ['bubbles', 'arcade'],
    ['forbidden', 'puzzle'],
    ['cans', 'mesa'],
  ]) {
    const index = ids.indexOf(toy);
    assert.equal(stations[index].type, 'toy');
    assert.equal(categoryOf(ids[index - 1]), zone, toy);
    assert.equal(categoryOf(ids[index + 1]), zone, toy);
  }
});
