import assert from 'node:assert/strict';
import { test } from 'node:test';
import { games, hallGames } from '../../games/portal/catalog.js';
import { stations } from '../../games/portal/layout.js';

const ids = stations.map((station) => station.id);
const categoryOf = (id) => games.find((game) => game.id === id)?.category;

test('el pasillo conserva el orden del catálogo salvo la tele del jefe, sin repetir ids', () => {
  const cabinets = stations.filter((station) => station.type === 'cabinet');
  assert.deepEqual(
    cabinets.map((station) => station.id).filter((id) => id !== 'mundial-2026'),
    hallGames().map((game) => game.id).filter((id) => id !== 'mundial-2026'),
  );
  assert.equal(new Set(ids).size, ids.length);
});

test('Mundial 2026 es la única tele junto al jefe y no repite el cartel de Arcade', () => {
  const index = ids.indexOf('mundial-2026');
  assert.deepEqual(stations[index], { type: 'cabinet', id: 'mundial-2026', zoneSign: false });
  assert.equal(ids[index - 1], 'boss');
  assert.equal(categoryOf(ids[index + 1]), 'mesa');
});

test('el jefe separa Puzzle y Mesa, y Nosotros cierra el pasillo', () => {
  const boss = stations.findIndex((station) => station.type === 'boss');
  assert.equal(categoryOf(ids[boss - 1]), 'puzzle');
  assert.equal(categoryOf(ids[boss + 2]), 'mesa');
  assert.deepEqual(stations.at(-1), { type: 'about', id: 'about' });
});

test('Truco y Solitario no tienen máquina: Nosotros va detrás de Batalla naval', () => {
  for (const id of ['truco', 'solitaire']) assert.ok(!ids.includes(id), `${id} sigue en el pasillo`);
  assert.deepEqual(stations.at(-1), { type: 'about', id: 'about' });
  assert.deepEqual(stations.at(-2), { type: 'cabinet', id: 'battleship' });
  assert.equal(ids.filter((id) => id === 'about').length, 1);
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
