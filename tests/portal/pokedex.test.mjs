import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { searchSpecies } from '../../games/portal/pokedex/search.js';

const dataUrl = (name) => new URL(`../../games/portal/pokedex/data/${name}`, import.meta.url);
const load = (name) => JSON.parse(readFileSync(dataUrl(name), 'utf8'));

const index = load('index.json');
const gens = { 0: null };
for (let g = 1; g <= 9; g++) gens[g] = load(`gen-${g}.json`);

// Cuántas especies hay por generación según PokéAPI (2026-12-03).
const GEN_COUNTS = [151, 100, 135, 107, 156, 72, 88, 96, 120];
const find = (query, extra = {}) => searchSpecies(index.species, { query, ...extra });

test('el índice tiene las 1025 especies consecutivas', () => {
  assert.equal(index.total, 1025);
  assert.deepEqual(
    index.species.map((s) => s.n),
    Array.from({ length: 1025 }, (_, i) => i + 1),
  );
  assert.equal(Object.keys(index.types).length, 18);
  assert.deepEqual(index.species[24], { n: 25, name: 'Pikachu', types: ['electric'], gen: 1 });
  assert.equal(index.types.electric, 'Eléctrico');
});

test('cada especie tiene su ficha en su generación y no sobra ninguna', () => {
  for (let g = 1; g <= 9; g++) {
    const expected = index.species.filter((s) => s.gen === g).map((s) => String(s.n));
    assert.deepEqual(Object.keys(gens[g]), expected, `gen-${g}`);
    assert.equal(expected.length, GEN_COUNTS[g - 1], `especies de la generación ${g}`);
  }
});

test('los campos de índice son válidos', () => {
  const slugs = new Set(Object.keys(index.types));
  for (const s of index.species) {
    assert.equal(typeof s.name, 'string');
    assert.ok(s.name.trim().length > 0, `nombre vacío en ${s.n}`);
    assert.ok(s.types.length >= 1 && s.types.length <= 2, `tipos de ${s.n}`);
    for (const t of s.types) assert.ok(slugs.has(t), `tipo ${t} de ${s.n}`);
    assert.ok(Number.isInteger(s.gen) && s.gen >= 1 && s.gen <= 9);
  }
});

test('las fichas son válidas: medidas, texto y evoluciones', () => {
  const numbers = new Set(index.species.map((s) => s.n));
  for (let g = 1; g <= 9; g++) {
    for (const [key, d] of Object.entries(gens[g])) {
      assert.ok(typeof d.h === 'number' && d.h > 0, `h de ${key}`);
      assert.ok(typeof d.w === 'number' && d.w > 0, `w de ${key}`);
      if ('text' in d) {
        assert.equal(typeof d.text, 'string');
        assert.ok(d.text.length > 0, `texto vacío en ${key}`);
        assert.ok(!/[\n\r\f­]/.test(d.text), `salto o guion blando en ${key}`);
        assert.ok(!/ {2}/.test(d.text), `doble espacio en ${key}`);
        assert.equal(d.text, d.text.trim());
      }
      if ('genus' in d) assert.ok(d.genus.trim().length > 0, `genus vacío en ${key}`);
      assert.ok(Array.isArray(d.abilities));
      assert.ok(d.abilities.every((a) => typeof a === 'string' && a.length > 0));
      assert.ok(d.evo.length >= 1);
      assert.ok(d.evo.flat().includes(Number(key)), `evo de ${key} no contiene la especie`);
      for (const n of d.evo.flat()) assert.ok(numbers.has(n), `evo ${n} de ${key} no existe`);
    }
  }
});

test('Pikachu y Eevee tienen sus datos', () => {
  assert.deepEqual(gens[1]['25'].evo, [[172], [25], [26]]);
  assert.equal(gens[1]['25'].h, 0.4);
  assert.equal(gens[1]['25'].w, 6);
  const eevee = gens[1]['133'].evo;
  assert.deepEqual(eevee[0], [133]);
  assert.deepEqual(eevee[1], [134, 135, 136, 196, 197, 470, 471, 700]);
  assert.deepEqual(gens[1]['1'].evo, [[1], [2], [3]]);
});

test('búsqueda por número', () => {
  for (const q of ['25', '025', '#25', ' #025 ']) assert.equal(find(q)[0].n, 25, q);
  assert.equal(find('1')[0].n, 1);
  assert.deepEqual(find('9999'), []);
});

test('búsqueda por nombre sin tildes, mayúsculas ni signos', () => {
  assert.equal(find('flabebe')[0].n, 669);
  assert.equal(find('FLABÉBÉ')[0].n, 669);
  assert.equal(find('mrmime')[0].n, 122);
  assert.equal(find('mr mime')[0].n, 122);
  assert.equal(find('Mr. Mime')[0].n, 122);
  assert.deepEqual(
    find('nidoran').map((s) => s.n),
    [29, 32],
  );
  assert.equal(find('farfetchd')[0].n, 83);
  assert.equal(find('hooh')[0].n, 250);
  assert.equal(find('porygonz')[0].n, 474);
  assert.equal(find('pikachu').length, 1);
});

test('varias palabras se combinan con Y y el orden es numérico', () => {
  const r = find('mr mime');
  assert.ok(r.every((s) => /mr/i.test(s.name) && /mime/i.test(s.name)));
  const porygon = find('porygon').map((s) => s.n);
  assert.deepEqual(
    porygon,
    [...porygon].sort((a, b) => a - b),
  );
  assert.deepEqual(find('zzzz qqqq'), []);
});

test('filtros por tipo y generación', () => {
  assert.equal(searchSpecies(index.species, { gen: 1 }).length, 151);
  for (let g = 1; g <= 9; g++) {
    assert.equal(searchSpecies(index.species, { gen: g }).length, GEN_COUNTS[g - 1]);
  }
  assert.equal(searchSpecies(index.species, {}).length, 1025);
  assert.equal(searchSpecies(index.species, { query: '', type: 'all', gen: 'all' }).length, 1025);
  const electric = searchSpecies(index.species, { type: 'electric' });
  assert.ok(electric.length > 20 && electric.every((s) => s.types.includes('electric')));
  assert.ok(searchSpecies(index.species, { type: 'electric', gen: 1 }).every((s) => s.gen === 1));
  assert.deepEqual(find('25', { gen: 2 }), []);
  assert.equal(find('pika', { type: 'electric' })[0].n, 25);
});

test('un número exacto va primero y luego las coincidencias de nombre', () => {
  const species = [
    { n: 1, name: 'Uno 2', types: ['grass'], gen: 1 },
    { n: 2, name: 'Dos', types: ['grass'], gen: 1 },
    { n: 3, name: 'Tres 2', types: ['grass'], gen: 1 },
  ];
  assert.deepEqual(
    searchSpecies(species, { query: '2' }).map((s) => s.n),
    [2, 1, 3],
  );
});

test('un tipo o una generación vacíos, nulos o sin definir valen como "todos"', () => {
  for (const empty of ['', null, undefined, 'all']) {
    assert.equal(searchSpecies(index.species, { type: empty }).length, 1025, `tipo ${empty}`);
    assert.equal(searchSpecies(index.species, { gen: empty }).length, 1025, `gen ${empty}`);
    assert.equal(searchSpecies(index.species, { type: empty, gen: empty }).length, 1025);
    assert.equal(
      searchSpecies(index.species, { query: 'pika', type: empty, gen: empty }).length,
      1,
    );
  }
  // Lo que sí filtra sigue filtrando, también junto a un valor vacío.
  assert.equal(searchSpecies(index.species, { type: '', gen: 1 }).length, 151);
  assert.ok(searchSpecies(index.species, { type: 'electric', gen: '' }).length > 20);
});

test('searchSpecies no modifica su entrada', () => {
  const copy = structuredClone(index.species);
  const frozen = Object.freeze(index.species.map((s) => Object.freeze({ ...s })));
  searchSpecies(frozen, { query: '25' });
  searchSpecies(frozen, { query: 'mr mime', type: 'psychic', gen: 1 });
  searchSpecies(frozen, { gen: 3 });
  assert.deepEqual(index.species, copy);
  const r = searchSpecies(index.species, {});
  assert.notEqual(r, index.species);
  r.reverse();
  assert.deepEqual(index.species, copy);
});
