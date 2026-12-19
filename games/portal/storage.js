// Datos del portal en este dispositivo. Si el almacenamiento falla, valen durante la visita.
import { NAME_MAX } from './config.js';

const NAME_KEY = 'sma_player_name'; // compartida con games/scores.js
const SOUND_KEY = 'sma_portal_sound';
const MAZE_BEST_KEY = 'sma_portal_maze_best';
const EXTRA_BEST_PREFIX = 'sma_extra_best_'; // la escribe games/extra-games.js

const SCORES_GAMES = ['tetris', 'arcanoel', 'chess', 'go', 'checkers', 'pacman', 'baker-woman'];
const EXTRA_GAMES = ['2048', 'snake'];

// Caracteres visibles. Sin Intl.Segmenter (navegadores antiguos) separa por puntos de código.
let segmenter;
export function splitCharacters(text) {
  if (!Intl.Segmenter) return Array.from(text);
  segmenter ??= new Intl.Segmenter('es', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

// Recibe una función porque solo acceder a localStorage ya puede lanzar un error.
function createStore(getStorage) {
  // Solo contiene lo que no se pudo guardar; mientras esté aquí, gana a lo almacenado.
  const unsaved = new Map();

  return {
    get(key) {
      if (unsaved.has(key)) return unsaved.get(key);
      try {
        return getStorage().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        if (value === null) getStorage().removeItem(key);
        else getStorage().setItem(key, value);
        unsaved.delete(key);
      } catch {
        unsaved.set(key, value === null ? null : String(value));
      }
    },
  };
}

const local = createStore(() => globalThis.localStorage);
const session = createStore(() => globalThis.sessionStorage);

// Corta por letras enteras sin tocar los espacios: sirve para lo que se escribe a medias.
export function clipName(raw) {
  let name = '';
  for (const character of splitCharacters(String(raw ?? ''))) {
    if (name.length + character.length > NAME_MAX) break;
    name += character;
  }
  return name;
}

export function cleanName(raw) {
  return clipName(String(raw ?? '').trim()).trimEnd();
}

export function getName() {
  return cleanName(local.get(NAME_KEY));
}

// Devuelve el nombre limpio. Si queda vacío no se guarda y se conserva el anterior.
export function setName(raw) {
  const name = cleanName(raw);
  if (name) local.set(NAME_KEY, name);
  return name;
}

export function getSession(key) {
  return session.get(key);
}

// Con null se borra la clave.
export function setSession(key, value) {
  session.set(key, value);
}

export function getSound() {
  return local.get(SOUND_KEY) === '1';
}

export function setSound(on) {
  local.set(SOUND_KEY, on ? '1' : '0');
}

// undefined: el juego no guarda récord. null: todavía no hay récord o está dañado.
export function bestScore(gameId) {
  let best;
  if (SCORES_GAMES.includes(gameId)) best = globalThis.Scores?.best(gameId);
  else if (EXTRA_GAMES.includes(gameId)) best = Number(local.get(EXTRA_BEST_PREFIX + gameId));
  else return undefined;
  return Number.isFinite(best) && best > 0 ? best : null;
}

// Mejor tiempo total del laberinto de bolita, en milisegundos. null si no hay o está dañado.
export function getMazeBest() {
  const best = Number(local.get(MAZE_BEST_KEY));
  return Number.isFinite(best) && best > 0 ? best : null;
}

export function setMazeBest(ms) {
  if (Number.isFinite(ms) && ms > 0) local.set(MAZE_BEST_KEY, String(Math.round(ms)));
}
