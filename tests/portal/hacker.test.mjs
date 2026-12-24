// El ordenador de Morry: terminal, niveles y frases, con el servidor de mentira como `fetch`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiBase } from '../../games/hacker/config.js';
import {
  createStore,
  hintNumber,
  LEVELS,
  playerName,
  PROGRESS_KEY,
  readProgress,
  RECORD_KEY,
  resetGame,
  solve,
} from '../../games/hacker/levels.js';
import { createTerminal, pasteInto, segments } from '../../games/hacker/terminal.js';
import { hackerLines } from '../../games/portal/hacker-lines.js';
import { handle } from '../../server/hack/core.mjs';

const FINAL = 'SALON{final_de_test}';
const OFF = 'El servidor está apagado';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  const touched = [];
  return {
    data,
    touched,
    getItem(key) {
      touched.push(['get', key]);
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      touched.push(['set', key]);
      data.set(key, String(value));
    },
  };
}

function setup({ initial, base = '', fetch } = {}) {
  const storage = fakeStorage(initial);
  const store = createStore(() => storage);
  const requests = [];
  const fakeFetch = async (url) => {
    requests.push(url);
    const { status, body } = handle(new URL(url, 'http://localhost'), { HACK_FINAL: FINAL });
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  const terminal = createTerminal({ store, fetch: fetch ?? fakeFetch, base });
  // Ejecuta un comando en el nivel `index` y devuelve también la clave ganada (o null).
  const run = async (index, command) => {
    const result = await terminal.run(command, LEVELS[index].files);
    return {
      ...result,
      text: result.lines.map((l) => l.text).join('\n'),
      key: solve(index, result.events, store),
    };
  };
  return { storage, store, terminal, requests, run };
}

test('nivel 1: solo gana un entero mayor que 999999', async () => {
  const { run } = setup();
  for (const command of ['ayuda', 'ls', 'cat leeme.txt', 'cat trofeo.txt', 'storage']) {
    assert.equal((await run(0, command)).key, null, command);
  }
  for (const value of [
    '999999',
    '5',
    '-1000000',
    '1000000.5',
    '1e9',
    'mucho',
    '1000000x',
    '0x1000000',
    'Infinity',
  ]) {
    assert.equal((await run(0, `storage sma_hack_record ${value}`)).key, null, value);
  }
  assert.match((await run(0, 'storage sma_hack_record abc')).text, /Eso no es un número\. Creo\./);
  assert.equal((await run(0, 'storage sma_hack_record 1000000')).key, 'SALON{record_falso}');
});

test('storage no lee ni escribe claves ajenas', async () => {
  const real = { sma_player_name: 'Lola', sma_scores: '{"snake":5}', sma_portal_sound: '1' };
  const { run, storage } = setup({ initial: real });
  for (const command of [
    'storage',
    'storage sma_player_name',
    'storage sma_player_name Otro',
    'storage sma_scores 0',
    'storage __proto__ 1',
    'storage SMA_HACK_RECORD 2000000',
    'storage sma_hack_otra 1',
    'storage sma_hack_record',
    'storage sma_hack_progress 2',
  ]) {
    await run(0, command);
  }
  for (const [, key] of storage.touched) {
    assert.ok([RECORD_KEY, PROGRESS_KEY].includes(key), `tocada: ${key}`);
  }
  for (const [key, value] of Object.entries(real)) assert.equal(storage.data.get(key), value, key);
  assert.equal((await run(0, 'storage sma_scores')).text, 'Eso no es mío. No lo toco.');
});

test('nivel 2: la clave sale al juntar los dos trozos, no antes', async () => {
  const { run } = setup();
  const { files } = LEVELS[1];
  for (const command of [
    'cat leeme.txt',
    'cat parte1.txt',
    'cat parte2.txt',
    `decodificar base64 ${files['parte1.txt']}`,
    `decodificar base64 ${files['parte2.txt']}`,
    `decodificar base64 ${files['parte2.txt']}${files['parte1.txt']}`,
  ]) {
    assert.equal((await run(1, command)).key, null, command);
  }
  const solved = await run(1, `decodificar base64 ${files['parte1.txt']}${files['parte2.txt']}`);
  assert.equal(solved.key, 'SALON{carpeta_abierta}');
});

test('nivel 3: rot 7 y después base64', async () => {
  const { run } = setup();
  const note = LEVELS[2].files['nota.txt'];
  assert.equal((await run(2, `decodificar base64 ${note}`)).key, null);
  assert.equal((await run(2, `decodificar rot 6 ${note}`)).key, null);
  const rotated = await run(2, `decodificar rot 7 ${note}`);
  assert.equal(rotated.key, null);
  const plain = await run(2, `decodificar base64 ${rotated.text}`);
  assert.match(plain.text, /La clave es SALON\{galeria_cifrada\}$/);
  assert.equal(plain.key, 'SALON{galeria_cifrada}');
});

test('nivel 4: el pase de invitado no entra; el retocado sí', async () => {
  const { run } = setup();
  const pass = JSON.parse((await run(3, 'curl /api/hack/pase')).text).pase;
  const denied = await run(3, `curl /api/hack/panel?pase=${pass}`);
  assert.equal(denied.key, null);
  assert.ok(denied.error && denied.text.startsWith('403 '));
  const decoded = (await run(3, `decodificar base64 ${pass}`)).text;
  const forged = (await run(3, `codificar base64 ${decoded.replace('false', 'true')}`)).text;
  const opened = await run(3, `curl /api/hack/panel?pase=${forged}`);
  assert.equal(opened.key, 'SALON{nunca_te_fies_del_cliente}');
});

test('nivel 5: documento 0, combinación y clave final del servidor', async () => {
  const { run } = setup();
  for (const command of [
    'curl /api/hack/caja/documentos',
    'curl /api/hack/caja/documentos?id=1',
    'curl /api/hack/caja/documentos?id=0',
    'curl /api/hack/caja/abrir',
    'curl /api/hack/caja/abrir?codigo=NUMERO',
    'curl /api/hack/caja/abrir?codigo=73213',
    'curl /api/hack/pase',
  ]) {
    assert.equal((await run(4, command)).key, null, command);
  }
  assert.equal((await run(4, 'curl /api/hack/caja/abrir?codigo=73212')).key, FINAL);
});

test('curl conserva + e = y no sale de /api/hack/', async () => {
  const { run, requests } = setup();
  await run(3, 'curl /api/hack/panel?pase=ab+c/d==');
  assert.equal(new URL(requests[0], 'http://x').searchParams.get('pase'), 'ab+c/d==');
  requests.length = 0;
  for (const target of [
    '/api/chess/rooms',
    '/api/hack/../chess/rooms',
    '/api/hack/%2e%2e/chess/rooms',
    '/api/hack/..\\chess/rooms',
    'http://example.com/api/hack/pase',
    '//example.com/api/hack/pase',
    '',
  ]) {
    assert.ok((await run(3, `curl ${target}`)).error, target);
  }
  assert.deepEqual(requests, []);
  await run(3, 'curl /api/hack/..%2fchess%2frooms');
  assert.ok(requests[0].startsWith('/api/hack/'));
});

test('sin servidor: base null, error de red y respuesta que no es JSON', async () => {
  const cases = [
    { base: null },
    { fetch: async () => Promise.reject(new TypeError('Failed to fetch')) },
    { fetch: async () => ({ ok: false, status: 404, json: async () => JSON.parse('<html>') }) },
    { fetch: async () => ({ ok: true, status: 200, json: async () => null }) },
  ];
  for (const options of cases) {
    const { run, requests } = setup(options);
    const result = await run(3, 'curl /api/hack/pase');
    assert.equal(result.text, OFF);
    assert.equal(result.key, null);
    assert.deepEqual(requests, []);
  }
});

test('progreso dañado se lee como 0', () => {
  for (const value of ['6', '-1', '2.5', ' 3', 'abc', '', '05', 'NaN']) {
    assert.equal(readProgress(createStore(() => fakeStorage({ [PROGRESS_KEY]: value }))), 0, value);
  }
  assert.equal(readProgress(createStore(() => fakeStorage())), 0);
  assert.equal(readProgress(createStore(() => fakeStorage({ [PROGRESS_KEY]: '5' }))), 5);
});

test('con el almacenamiento bloqueado se juega en memoria', async () => {
  for (const getStorage of [
    () => {
      throw new Error('SecurityError');
    },
    () => ({
      getItem: () => null,
      setItem() {
        throw new Error('QuotaExceededError');
      },
    }),
  ]) {
    const store = createStore(getStorage);
    const terminal = createTerminal({ store, fetch: null, base: null });
    const result = await terminal.run('storage sma_hack_record 1000000', LEVELS[0].files);
    assert.equal(solve(0, result.events, store), 'SALON{record_falso}');
    store.set(PROGRESS_KEY, '3');
    assert.equal(readProgress(store), 3);
    resetGame(store);
    assert.equal(readProgress(store), 0);
    assert.equal(playerName(store), 'Visitante');
  }
});

test('segments marca solo lo codificado y no pierde texto', () => {
  const pasted = (text) => {
    const parts = segments(text);
    assert.equal(parts.map((p) => p.text).join(''), text);
    return parts.filter((p) => p.paste).map((p) => p.text);
  };
  for (const text of [
    LEVELS[1].files['parte1.txt'],
    LEVELS[1].files['parte2.txt'],
    LEVELS[2].files['nota.txt'],
  ]) {
    assert.deepEqual(pasted(text), [text]);
  }
  assert.deepEqual(pasted('{"pase":"eyJ1c3VhcmlvIjoiaW52aXRhZG8ifQ=="}'), [
    'eyJ1c3VhcmlvIjoiaW52aXRhZG8ifQ==',
  ]);
  for (const level of [0, 3, 4]) {
    for (const text of Object.values(LEVELS[level].files)) assert.deepEqual(pasted(text), []);
  }
});

test('pasteInto separa del comando pero no dos trozos', () => {
  assert.equal(pasteInto('', 'AB'), 'AB');
  assert.equal(pasteInto('decodificar base64 ', 'AB'), 'decodificar base64 AB');
  assert.equal(pasteInto('decodificar base64', 'AB'), 'decodificar base64 AB');
  assert.equal(pasteInto('decodificar rot 7', 'AB'), 'decodificar rot 7 AB');
  assert.equal(pasteInto('decodificar base64 AB', 'CD=='), 'decodificar base64 ABCD==');
  assert.equal(pasteInto('curl /api/hack/panel?pase=', 'AB'), 'curl /api/hack/panel?pase=AB');
});

test('apiBase: local, Worker o nada', () => {
  assert.equal(apiBase('localhost', 'https://w.example'), '');
  assert.equal(apiBase('127.0.0.1', ''), '');
  assert.equal(apiBase('f3r4lonso.github.io', ''), null);
  assert.equal(apiBase('f3r4lonso.github.io', 'https://w.example//'), 'https://w.example');
});

test('frases de Morry: como máximo 80 caracteres y tres pistas por nivel', () => {
  for (const [group, lines] of Object.entries(hackerLines)) {
    assert.ok(lines.length > 0, group);
    for (const line of lines) assert.ok(line.length <= 80, `${group}: ${line.length} ${line}`);
  }
  for (const level of LEVELS) assert.equal(level.hints.length, 3, level.title);
  assert.deepEqual([0, 1, 2, 3, 9].map(hintNumber), [0, 1, 2, 2, 2]);
});

test('la nota descifrada firma como Morry', async () => {
  const { run } = setup();
  const rotated = await run(2, `decodificar rot 7 ${LEVELS[2].files['nota.txt']}`);
  const plain = await run(2, `decodificar base64 ${rotated.text}`);
  assert.equal(plain.text, 'Nota de Morry. La clave es SALON{galeria_cifrada}');
});
