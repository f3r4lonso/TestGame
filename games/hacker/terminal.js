// La terminal de Morry: texto de entrada -> líneas de salida y sucesos. Sin DOM y sin `eval`.
import { REQUEST_TIMEOUT_MS, ROT_SHIFT } from './config.js';
import { ensureRecord, HACK_KEYS, PROGRESS_KEY, RECORD_KEY } from './levels.js';

const API = '/api/hack/';
const OFF = 'El servidor está apagado';

const HELP = [
  'ayuda                          esta lista',
  'ls                             ver mis archivos',
  'cat archivo                    leer un archivo',
  'storage [clave valor]          ver o cambiar lo que guardo',
  'decodificar base64 texto       deshacer un Base64',
  'decodificar rot numero texto   girar las letras hacia atrás',
  'codificar base64 texto         pasar algo a Base64',
  `curl ${API}...              pedir algo a mi servidor`,
];

// Las comillas de los teclados móviles se convierten en rectas.
const straighten = (text) => text.replace(/[“”„]/g, '"').replace(/[‘’´`]/g, "'");

// Separa la primera palabra del resto.
function split(text) {
  const [, word, rest] = /^(\S*)\s*([\s\S]*)$/.exec(text.trim());
  return [word, rest];
}

function toBase64(text) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

// null si no es Base64.
function fromBase64(text) {
  const clean = text.replace(/\s+/g, '');
  if (!clean || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(clean), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

function rotate(text, shift) {
  return text.replace(/[a-z]/gi, (c) => {
    const first = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - first - (shift % 26) + 26) % 26) + first);
  });
}

// Parte un texto en trozos; los codificados (`paste`) se pueden tocar. Se reconocen por largos y
// por mezclar mayúsculas dentro de la palabra, para no marcar palabras ni rutas.
export function segments(text) {
  return text
    .split(/([A-Za-z0-9+/]{12,}={0,2})/)
    .map((part, i) => ({ text: part, paste: i % 2 === 1 && /[a-z0-9+/][A-Z]/.test(part) }))
    .filter((part) => part.text);
}

// Añade un trozo tocado a lo ya escrito, sin separar dos trozos de Base64.
export function pasteInto(value, token) {
  const needsSpace = /(^|\s)(base64|rot\s+\d+)$/i.test(value);
  return `${value}${needsSpace ? ' ' : ''}${token}`;
}

// `base`: origen del servidor de mentira ('' el propio, null ninguno).
export function createTerminal({ store, fetch, base }) {
  const out = (...texts) => ({ lines: texts.map((text) => ({ text })), events: [] });
  const fail = (...texts) => ({
    lines: texts.map((text) => ({ text, kind: 'error' })),
    events: [],
    error: true,
  });

  function storage(rest) {
    ensureRecord(store);
    const [key, value] = split(rest);
    const show = (name) => `${name} = ${store.get(name) ?? (name === PROGRESS_KEY ? '0' : '')}`;
    if (!key) return out(...HACK_KEYS.map(show));
    if (!HACK_KEYS.includes(key)) return fail('Eso no es mío. No lo toco.');
    if (!value) return out(show(key));
    store.set(key, value);
    const result = out(show(key));
    if (key === RECORD_KEY && !/^\d+$/.test(value)) {
      result.lines.push({ text: 'Eso no es un número. Creo.', kind: 'morry' });
    }
    return result;
  }

  function decode(rest) {
    const [method, args] = split(rest);
    let output = null;
    if (method.toLowerCase() === 'base64' && args) {
      output = fromBase64(args);
      if (output === null) return fail('Eso no es Base64. Cópialo entero.');
    } else if (method.toLowerCase() === 'rot') {
      const [shift, text] = split(args);
      if (/^\d+$/.test(shift) && text) output = rotate(text, Number(shift));
    }
    if (output === null) {
      return fail('Uso: decodificar base64 texto', `Uso: decodificar rot numero texto`);
    }
    const result = out(output);
    // Un objeto decodificado también se puede tocar, para retocarlo y volver a codificarlo.
    if (/^\{.*\}$/.test(output)) result.lines[0].paste = true;
    result.events.push({ type: 'decoded', output });
    return result;
  }

  function encode(rest) {
    const [method, text] = split(rest);
    if (method.toLowerCase() !== 'base64' || !text) return fail('Uso: codificar base64 texto');
    return out(toBase64(text));
  }

  async function curl(rest) {
    const usage = () => fail(`Uso: curl ${API}... (solo mi servidor)`);
    if (!rest.startsWith(API)) return usage();
    // Un "+" en la URL sería un espacio al llegar.
    const url = new URL(rest.replaceAll('+', '%2B'), 'http://servidor');
    if (!url.pathname.startsWith(API)) return usage();
    if (base === null) return fail(OFF);
    let response, data;
    try {
      response = await fetch(`${base}${url.pathname}${url.search}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      data = await response.json();
    } catch {
      return fail(OFF);
    }
    if (!data || typeof data !== 'object') return fail(OFF);
    const body = JSON.stringify(data);
    if (!response.ok) return fail(`${response.status} ${body}`);
    const result = out(body);
    result.events.push({ type: 'api', path: url.pathname, data });
    return result;
  }

  const commands = new Map([
    ['ayuda', () => out(...HELP, `Las letras de rot se giran, por ejemplo, ${ROT_SHIFT} puestos.`)],
    ['ls', (rest, files) => out(Object.keys(files).join('  '))],
    [
      'cat',
      (name, files) =>
        Object.hasOwn(files, name)
          ? out(...files[name].split('\n'))
          : fail(name ? `No tengo ${name}. Escribe ls.` : 'Uso: cat archivo. Con ls ves cuáles.'),
    ],
    ['storage', storage],
    ['decodificar', decode],
    ['codificar', encode],
    ['curl', curl],
  ]);

  return {
    // `files`: los archivos del nivel. Devuelve { lines, events, error }.
    async run(input, files) {
      const [name, rest] = split(straighten(input));
      if (!name) return out();
      const command = commands.get(name.toLowerCase());
      if (!command) return fail(`No conozco "${name}". Escribe ayuda.`);
      return command(rest, files);
    },
  };
}
