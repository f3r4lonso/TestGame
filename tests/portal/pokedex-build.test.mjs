import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  buildData,
  cleanText,
  createFetcher,
  evolutionStages,
  idFromUrl,
  toKilograms,
  toMetres,
  writeFilesAtomic,
} from '../../games/portal/tools/build-pokedex.mjs';

const tempDir = () => mkdtempSync(join(tmpdir(), 'pokedex-test-'));
const BASE = 'https://pokeapi.co/api/v2';
const url = (kind, id) => `${BASE}/${kind}/${id}/`;

test('cleanText quita saltos, saltos de página y guiones blandos', () => {
  assert.equal(cleanText('Hola\nmundo\fdel­ante.  '), 'Hola mundo del ante.');
  assert.equal(cleanText('  a \n\n b­­  c '), 'a b c');
  assert.equal(cleanText('con­tinuo'), 'con tinuo');
});

test('unidades: decímetros y hectogramos a metros y kilos', () => {
  assert.equal(toMetres(4), 0.4);
  assert.equal(toMetres(145), 14.5);
  assert.equal(toKilograms(60), 6);
  assert.equal(toKilograms(69), 6.9);
});

test('idFromUrl lee el número de la dirección', () => {
  assert.equal(idFromUrl(url('pokemon-species', 25)), 25);
  assert.equal(idFromUrl(`${BASE}/pokemon-species/133`), 133);
  assert.throws(() => idFromUrl('https://pokeapi.co/api/v2/pokemon-species/'));
});

test('evolutionStages agrupa por profundidad en el orden de la cadena', () => {
  const node = (id, evolves = []) => ({
    species: { url: url('pokemon-species', id) },
    evolves_to: evolves,
  });
  assert.deepEqual(evolutionStages({ chain: node(172, [node(25, [node(26)])]) }), [
    [172],
    [25],
    [26],
  ]);
  assert.deepEqual(evolutionStages({ chain: node(133, [node(134), node(135), node(136)]) }), [
    [133],
    [134, 135, 136],
  ]);
  assert.deepEqual(evolutionStages({ chain: node(132) }), [[132]]);
  // Ramas con distinta profundidad: la etapa 2 junta ambas ramas.
  assert.deepEqual(
    evolutionStages({ chain: node(1, [node(2, [node(3)]), node(4, [node(5), node(6)])]) }),
    [[1], [2, 4], [3, 5, 6]],
  );
});

const response = (status, body, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  json: async () => body,
});

test('el descargador usa la caché y no repite peticiones', async () => {
  const cacheDir = tempDir();
  const calls = [];
  const fetchImpl = async (u, opts) => {
    calls.push({ u, opts });
    return response(200, { ok: 1 });
  };
  const sleep = async () => {};
  const a = createFetcher({ cacheDir, fetchImpl, sleep });
  assert.deepEqual(await a.get('type/fire'), { ok: 1 });
  assert.deepEqual(await a.get('type/fire'), { ok: 1 });
  assert.equal(a.stats.requests, 1);
  const b = createFetcher({ cacheDir, fetchImpl, sleep });
  assert.deepEqual(await b.get('type/fire'), { ok: 1 });
  assert.equal(b.stats.requests, 0);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].u, `${BASE}/type/fire`);
  const headers = Object.keys(calls[0].opts.headers).map((h) => h.toLowerCase());
  assert.deepEqual(headers.sort(), ['accept', 'user-agent']);
  assert.match(calls[0].opts.headers['User-Agent'], /^salon-pokedex-build/);
});

test('el descargador reintenta ante 5xx y 429 con esperas crecientes', async () => {
  const waits = [];
  const queue = [
    response(503),
    response(429, null, { 'retry-after': '2' }),
    response(200, { a: 1 }),
  ];
  const f = createFetcher({
    cacheDir: tempDir(),
    fetchImpl: async () => queue.shift(),
    sleep: async (ms) => waits.push(ms),
  });
  assert.deepEqual(await f.get('x/1'), { a: 1 });
  assert.equal(f.stats.requests, 3);
  assert.equal(f.stats.retries, 2);
  assert.ok(waits.length >= 2);
  assert.ok(Math.max(...waits) >= 2000, 'respeta Retry-After');
  assert.ok(waits.includes(1000), 'la primera espera es de 1 s');
});

test('el descargador se rinde tras 3 reintentos y no reintenta un 404', async () => {
  let n = 0;
  const f = createFetcher({
    cacheDir: tempDir(),
    fetchImpl: async () => (n++, response(500)),
    sleep: async () => {},
  });
  await assert.rejects(f.get('x/1'), /500/);
  assert.equal(n, 4);
  let m = 0;
  const g = createFetcher({
    cacheDir: tempDir(),
    fetchImpl: async () => (m++, response(404)),
    sleep: async () => {},
  });
  await assert.rejects(g.get('x/9'), /404/);
  assert.equal(m, 1);
});

test('el descargador no pasa de 8 peticiones a la vez', async () => {
  let open = 0;
  let peak = 0;
  const f = createFetcher({
    cacheDir: tempDir(),
    fetchImpl: async () => {
      open++;
      peak = Math.max(peak, open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return response(200, {});
    },
    sleep: async () => {},
  });
  await Promise.all(Array.from({ length: 30 }, (_, i) => f.get(`x/${i}`)));
  assert.equal(peak, 8);
});

test('el descargador rechaza direcciones fuera de la API', async () => {
  const f = createFetcher({ cacheDir: tempDir(), fetchImpl: async () => response(200, {}) });
  await assert.rejects(f.get('https://example.com/x'));
  await assert.rejects(f.get('../etc'));
});

// --- Datos falsos de 3 especies: 1 -> 2 -> 3 (cadena), 3 sin texto ni nombre español.
const SLUGS = [
  'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel',
  'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy',
]; // prettier-ignore

function fakeApi({ break: what } = {}) {
  const es = (name) => ({ name, language: { name: 'es' } });
  const en = (name) => ({ name, language: { name: 'en' } });
  const data = new Map();
  for (const s of SLUGS) data.set(`type/${s}`, { names: [en(s), es(`T-${s}`)] });
  data.set('ability/overgrow', { names: [en('Overgrow'), es('Espesura')] });
  data.set('ability/no-es', { names: [en('Nothing')] });
  data.set('evolution-chain/1', {
    chain: {
      species: { url: url('pokemon-species', 1) },
      evolves_to: [
        {
          species: { url: url('pokemon-species', 2) },
          evolves_to: [{ species: { url: url('pokemon-species', 3) }, evolves_to: [] }],
        },
      ],
    },
  });
  const species = (n, extra = {}) => ({
    names: [en(`En${n}`), es(`Es${n}`)],
    genera: [{ genus: `Genus ${n}`, language: { name: 'es' } }],
    flavor_text_entries: [
      { flavor_text: 'viejo', language: { name: 'es' } },
      { flavor_text: 'english', language: { name: 'en' } },
      { flavor_text: `nuevo\n${n}­x\f`, language: { name: 'es' } },
      { flavor_text: 'later english', language: { name: 'en' } },
    ],
    generation: { url: url('generation', n === 3 ? 2 : 1) },
    evolution_chain: { url: url('evolution-chain', 1) },
    varieties: [
      { is_default: false, pokemon: { url: url('pokemon', 10000 + n) } },
      { is_default: true, pokemon: { url: url('pokemon', n) } },
    ],
    ...extra,
  });
  data.set('pokemon-species/1', species(1));
  data.set('pokemon-species/2', species(2));
  data.set(
    'pokemon-species/3',
    species(3, { names: [en('En3')], genera: [], flavor_text_entries: [] }),
  );
  const pokemon = (n) => ({
    id: n,
    height: 4 * n,
    weight: 60 * n,
    types: [
      { slot: 2, type: { name: 'poison' } },
      { slot: 1, type: { name: 'grass' } },
    ],
    abilities: [
      { ability: { name: 'overgrow' }, slot: 1 },
      { ability: { name: 'no-es' }, slot: 2 },
    ],
  });
  for (const n of [1, 2, 3]) data.set(`pokemon/${n}`, pokemon(n));
  if (what === 'badid') data.set('pokemon/2', { ...pokemon(2), id: 77 });
  if (what === 'zero') data.set('pokemon/2', { ...pokemon(2), weight: 0 });
  if (what === 'missing') data.delete('pokemon-species/2');
  if (what === 'badtype')
    data.set('pokemon/1', { ...pokemon(1), types: [{ slot: 1, type: { name: 'cosmic' } }] });
  return {
    get: async (path) => {
      if (!data.has(path)) throw new Error(`HTTP 404 ${path}`);
      return structuredClone(data.get(path));
    },
  };
}

test('buildData arma índice y fichas con datos falsos', async () => {
  const { files, counters } = await buildData(fakeApi(), { total: 3 });
  const index = JSON.parse(files['index.json']);
  assert.equal(index.total, 3);
  assert.equal(Object.keys(index.types).length, 18);
  assert.equal(index.types.fire, 'T-fire');
  assert.deepEqual(index.species[0], { n: 1, name: 'Es1', types: ['grass', 'poison'], gen: 1 });
  assert.equal(index.species[2].name, 'En3');
  assert.equal(index.species[2].gen, 2);
  const g1 = JSON.parse(files['gen-1.json']);
  assert.deepEqual(g1['1'], {
    genus: 'Genus 1',
    h: 0.4,
    w: 6,
    text: 'nuevo 1 x',
    abilities: ['Espesura'],
    evo: [[1], [2], [3]],
  });
  const g2 = JSON.parse(files['gen-2.json']);
  assert.deepEqual(Object.keys(g2['3']).sort(), ['abilities', 'evo', 'h', 'w']);
  assert.equal(JSON.parse(files['gen-9.json']) instanceof Object, true);
  assert.equal(counters.missingSpanishName, 1);
  assert.equal(counters.missingGenus, 1);
  assert.equal(counters.missingText, 1);
  assert.equal(counters.missingAbility, 3);
  assert.equal(
    await buildData(fakeApi(), { total: 3 }).then((r) => r.files['index.json']),
    files['index.json'],
  );
});

for (const [what, pattern] of [
  ['badid', /77/],
  ['zero', /w/],
  ['missing', /404/],
  ['badtype', /cosmic/],
]) {
  test(`buildData falla con datos incoherentes: ${what}`, async () => {
    await assert.rejects(buildData(fakeApi({ break: what }), { total: 3 }), pattern);
  });
}

test('writeFilesAtomic escribe todo y no deja temporales', () => {
  const dir = tempDir();
  writeFilesAtomic(dir, { 'a.json': '{"a":1}\n', 'b.json': '{"b":2}\n' });
  assert.equal(readFileSync(join(dir, 'a.json'), 'utf8'), '{"a":1}\n');
  assert.deepEqual(readdirSync(dir).sort(), ['a.json', 'b.json']);
});

test('writeFilesAtomic ante un fallo no toca los datos existentes', () => {
  const dir = tempDir();
  writeFileSync(join(dir, 'a.json'), 'viejo');
  // El segundo nombre apunta a un directorio inexistente: falla al escribir.
  assert.throws(() => writeFilesAtomic(dir, { 'a.json': 'nuevo', 'x/y/b.json': 'z' }));
  assert.equal(readFileSync(join(dir, 'a.json'), 'utf8'), 'viejo');
  assert.deepEqual(readdirSync(dir), ['a.json']);
  assert.ok(!existsSync(join(dir, 'x')));
});
