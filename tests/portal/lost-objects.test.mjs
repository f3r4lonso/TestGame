// Datos de la caja de objetos perdidos y las frases del jefe al abrirla y sacar cada objeto.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bossLines } from '../../games/portal/boss-lines.js';
import { assertCleanLine, assertNoSpelledOrState, LOST_SOURCES } from './boss-rules.mjs';

// Importación dinámica: si falta el módulo, fallan sus tests, no el de las frases.
const load = () => import('../../games/portal/lost/objects.js');

const EXPECTED = [
  { id: 'truco', name: 'Mazo de truco', owner: 'el Tato', kind: 'game', gameId: 'truco' },
  { id: 'solitaire', name: 'Baraja francesa', owner: 'la abuela Beba', kind: 'game', gameId: 'solitaire' },
  { id: 'cubo', name: 'Cubo del gaspacho', owner: 'el gaspacho', kind: 'game', gameId: 'cubo' },
  { id: 'pokedex', name: 'Pokédex', owner: 'Pablo', kind: 'toy' },
  { id: 'eight', name: 'Bola 8 mágica', owner: 'Madame Zulema', kind: 'toy' },
  { id: 'maze', name: 'Laberinto de bolita', owner: 'el Minotauro', kind: 'toy' },
  { id: 'walkman', name: 'Walkman', owner: 'el Morry', kind: 'toy' },
];

test('la caja tiene los 7 objetos, en orden, con sus nombres y dueños', async () => {
  const { lostObjects } = await load();
  assert.equal(lostObjects.length, 7);
  assert.deepEqual(lostObjects, EXPECTED);
});

test('los tres juegos llevan gameId y los juguetes no', async () => {
  const { lostObjects } = await load();
  assert.deepEqual(
    lostObjects.filter((o) => o.kind === 'game').map((o) => o.id),
    ['truco', 'solitaire', 'cubo'],
  );
  for (const object of lostObjects) {
    assert.equal('gameId' in object, object.kind === 'game', object.id);
  }
});

test('sin Pokédex quedan 6 objetos; con ella, los 7', async () => {
  const { availableObjects, lostObjects } = await load();
  const without = availableObjects({ pokedex: false });
  assert.equal(without.length, 6);
  assert.ok(!without.some((o) => o.id === 'pokedex'), 'la Pokédex sigue en la caja');
  assert.deepEqual(
    without.map((o) => o.id),
    lostObjects.map((o) => o.id).filter((id) => id !== 'pokedex'),
  );
  assert.deepEqual(
    availableObjects({ pokedex: true }).map((o) => o.id),
    lostObjects.map((o) => o.id),
  );
});

test('availableObjects no altera la lista original', async () => {
  const { availableObjects, lostObjects } = await load();
  availableObjects({ pokedex: false });
  assert.equal(lostObjects.length, 7);
});

test('speechSource: la Pokédex usa su fuente y el resto lost-{id}', async () => {
  const { speechSource, lostObjects } = await load();
  assert.equal(speechSource('pokedex'), 'pokedex');
  assert.equal(speechSource('maze'), 'lost-maze');
  for (const { id } of lostObjects) {
    const source = speechSource(id);
    assert.ok(bossLines[source]?.length, `${id}: el jefe no tiene frases para ${source}`);
  }
});

test('cada fuente lost-* tiene al menos 5 frases cortas, limpias y sin onomatopeyas', () => {
  for (const source of LOST_SOURCES) {
    const lines = bossLines[source];
    assert.ok(Array.isArray(lines), `falta la fuente ${source} en bossLines`);
    assert.ok(lines.length >= 5, `${source}: solo ${lines.length} frases`);
    assert.equal(new Set(lines).size, lines.length, `${source}: frases repetidas`);
    for (const line of lines) {
      assertCleanLine(source, line);
      assertNoSpelledOrState(source, line);
    }
  }
});
