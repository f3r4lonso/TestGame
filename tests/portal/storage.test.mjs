import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { games } from '../../games/portal/catalog.js';
import {
  bestScore,
  cleanName,
  getName,
  getSession,
  getSound,
  setName,
  setSession,
  setSound,
} from '../../games/portal/storage.js';
// Con el espacio de nombres, si faltan las funciones del laberinto solo fallan sus tests.
import * as storage from '../../games/portal/storage.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
  };
}

function fail() {
  throw new Error('almacenamiento bloqueado');
}

const brokenStorage = { getItem: fail, setItem: fail, removeItem: fail };

// Node define sus propios localStorage y sessionStorage: se sustituyen siempre.
function useStorage(name, value) {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

beforeEach(() => {
  useStorage('localStorage', memoryStorage());
  useStorage('sessionStorage', memoryStorage());
  delete globalThis.Scores;
});

test('cleanName recorta espacios y limita a 14 unidades sin partir caracteres', () => {
  assert.equal(cleanName('  Lola  '), 'Lola');
  assert.equal(cleanName('   '), '');
  assert.equal(cleanName(null), '');
  assert.equal(cleanName('abcdefghijklmnop'), 'abcdefghijklmn');
  assert.equal(cleanName('abcdefghijklm😀'), 'abcdefghijklm'); // 13 + 2 unidades: no se parte
  assert.equal(cleanName('abcdefghijkl😀'), 'abcdefghijkl😀');
  assert.equal(cleanName('abcdefghijklm nop'), 'abcdefghijklm'); // sin espacio final tras cortar
  assert.equal(cleanName('abcdefghijklme\u0301'), 'abcdefghijklm'); // letra y tilde van juntas
  assert.equal(cleanName('abcdefghijkl👩‍🚀'), 'abcdefghijkl'); // emoji compuesto
});

test('cleanName funciona sin Intl.Segmenter', async (t) => {
  const { Segmenter } = Intl;
  t.after(() => {
    Intl.Segmenter = Segmenter;
  });
  Intl.Segmenter = undefined;
  // La consulta obliga a Node a evaluar otra copia del módulo.
  const old = await import('../../games/portal/storage.js?sin-segmenter');
  assert.equal(old.cleanName('  abcdefghijklmnop'), 'abcdefghijklmn');
  assert.equal(old.cleanName('abcdefghijklm\u{1f984}'), 'abcdefghijklm'); // no parte el emoji
});

test('el nombre se guarda en la clave de scores.js y un nombre vacío no lo borra', () => {
  assert.equal(getName(), '');
  assert.equal(setName('  Lola '), 'Lola');
  assert.equal(localStorage.getItem('sma_player_name'), 'Lola');
  assert.equal(setName('   '), '');
  assert.equal(getName(), 'Lola');
  localStorage.setItem('sma_player_name', 'Pepe'); // lo cambia un juego
  assert.equal(getName(), 'Pepe');
});

test('el sonido empieza apagado y se recuerda', () => {
  assert.equal(getSound(), false);
  setSound(true);
  assert.equal(localStorage.getItem('sma_portal_sound'), '1');
  assert.equal(getSound(), true);
  setSound(false);
  assert.equal(localStorage.getItem('sma_portal_sound'), '0');
  assert.equal(getSound(), false);
});

test('la sesión guarda, lee y borra con null', () => {
  assert.equal(getSession('sma_portal_spot'), null);
  setSession('sma_portal_spot', '320');
  assert.equal(sessionStorage.getItem('sma_portal_spot'), '320');
  assert.equal(getSession('sma_portal_spot'), '320');
  setSession('sma_portal_spot', null);
  assert.equal(sessionStorage.getItem('sma_portal_spot'), null);
  assert.equal(getSession('sma_portal_spot'), null);
});

test('bestScore distingue entre no guardar récord y no tenerlo', () => {
  assert.equal(bestScore('solitaire'), undefined);
  assert.equal(bestScore('snake'), null);
  for (const damaged of ['roto', '', '0', '-5', 'Infinity']) {
    localStorage.setItem('sma_extra_best_snake', damaged);
    assert.equal(bestScore('snake'), null, damaged);
  }
  localStorage.setItem('sma_extra_best_snake', '120');
  assert.equal(bestScore('snake'), 120);
});

test('bestScore pide a Scores justo los siete juegos que comparten tabla', () => {
  const shared = {
    tetris: 10,
    arcanoel: 20,
    chess: 40,
    go: 50,
    checkers: 60,
    pacman: 70,
    'baker-woman': 80,
  };
  const extra = { 2048: 2048, snake: 120 };
  assert.equal(bestScore('tetris'), null); // scores.js no ha cargado
  globalThis.Scores = { best: (id) => shared[id] ?? 999 };
  for (const [id, best] of Object.entries(extra)) {
    localStorage.setItem(`sma_extra_best_${id}`, String(best));
  }
  const expected = { ...shared, ...extra };
  assert.equal(bestScore('fruitninja'), undefined); // su récord vive en otro origen
  for (const { id } of games) assert.equal(bestScore(id), expected[id], id);
  assert.equal(bestScore('element-td'), undefined);
  assert.equal(bestScore('truco'), undefined);
  assert.equal(bestScore('mundial-2026'), undefined);
  assert.equal(bestScore('laberinto-arrakis'), undefined);
  assert.equal(bestScore('dungeons-loop'), undefined);
  assert.equal(games.filter(({ id }) => bestScore(id) === undefined).length, 14);
  globalThis.Scores = { best: () => 0 };
  assert.equal(bestScore('tetris'), null);
});

test('el mejor tiempo del laberinto se guarda en su clave y se recupera', () => {
  assert.equal(typeof storage.getMazeBest, 'function', 'falta getMazeBest');
  assert.equal(typeof storage.setMazeBest, 'function', 'falta setMazeBest');
  assert.equal(storage.getMazeBest(), null);
  storage.setMazeBest(12345);
  assert.equal(storage.getMazeBest(), 12345);
  assert.equal(localStorage.getItem('sma_portal_maze_best'), '12345');
});

test('un mejor tiempo dañado del laberinto se lee como null', () => {
  assert.equal(typeof storage.getMazeBest, 'function', 'falta getMazeBest');
  for (const damaged of ['roto', '', '0', '-5', 'Infinity', 'NaN']) {
    localStorage.setItem('sma_portal_maze_best', damaged);
    assert.equal(storage.getMazeBest(), null, damaged);
  }
});

test('si el almacenamiento falla, todo vale durante la visita', () => {
  useStorage('localStorage', brokenStorage);
  useStorage('sessionStorage', brokenStorage);
  assert.equal(setName('Lola'), 'Lola');
  assert.equal(getName(), 'Lola'); // copia en memoria
  setSound(true);
  assert.equal(getSound(), true);
  setSession('sma_portal_inside', '1');
  assert.equal(getSession('sma_portal_inside'), '1');
  setSession('sma_portal_inside', null);
  assert.equal(getSession('sma_portal_inside'), null);
  assert.equal(bestScore('snake'), null);
});

test('si solo falla la escritura, gana la copia en memoria hasta poder guardar', () => {
  const storage = memoryStorage();
  storage.setItem('sma_player_name', 'Pepe');
  useStorage('localStorage', { ...storage, setItem: fail });
  setName('Lola');
  assert.equal(getName(), 'Lola');
  useStorage('localStorage', storage);
  setName('Ana');
  assert.equal(storage.getItem('sma_player_name'), 'Ana');
  storage.setItem('sma_player_name', 'Pepe');
  assert.equal(getName(), 'Pepe');
});
