// Los cinco niveles, su condición y lo que se guarda. Sin DOM. Textos: docs/design/hacker.md.
import { HINTS_PER_LEVEL, NULO_RECORD, ROT_SHIFT } from './config.js';

export const RECORD_KEY = 'sma_hack_record';
export const PROGRESS_KEY = 'sma_hack_progress';
export const HACK_KEYS = [RECORD_KEY, PROGRESS_KEY]; // las únicas que se escriben
const NAME_KEY = 'sma_player_name'; // solo lectura

// Recibe una función porque solo acceder a localStorage ya puede lanzar un error.
export function createStore(getStorage) {
  const unsaved = new Map(); // lo que no se pudo guardar vale mientras dure la partida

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
        getStorage().setItem(key, value);
        unsaved.delete(key);
      } catch {
        unsaved.set(key, String(value));
      }
    },
  };
}

// Último nivel superado, de 0 a 5. Dañado o fuera de rango: 0.
export function readProgress(store) {
  const value = store.get(PROGRESS_KEY) ?? '';
  return /^[0-5]$/.test(value) ? Number(value) : 0;
}

export function ensureRecord(store) {
  if (store.get(RECORD_KEY) === null) store.set(RECORD_KEY, String(NULO_RECORD));
}

export function resetGame(store) {
  store.set(PROGRESS_KEY, '0');
  store.set(RECORD_KEY, String(NULO_RECORD));
}

export function playerName(store) {
  return (store.get(NAME_KEY) ?? '').trim() || 'Visitante';
}

// La clave ganada si algún `decodificar` la ha sacado.
const decoded = (events, key) =>
  events.some((event) => event.type === 'decoded' && event.output.includes(key)) ? key : null;

// Lo que ha devuelto el servidor en `field` al pedir `path`.
const answered = (events, path, field) =>
  events.find((event) => event.type === 'api' && event.path === path && event.data[field])?.data[
    field
  ] ?? null;

export const LEVELS = [
  {
    title: 'El récord imposible',
    challenge: 'Mi récord es 999999. Nadie lo supera. Nadie. Bueno, inténtalo.',
    files: {
      'leeme.txt':
        'Aquí guardo mi récord, a salvo en tu navegador.\n' +
        'Se llama sma_hack_record.\n' +
        'Con "storage" veo lo que guardo. No lo toques.',
      'trofeo.txt': 'RÉCORD DE MORRY: 999999\nCertificado por Morry. Testigo: Morry.',
    },
    hints: [
      'No hace falta jugar. Mi récord es solo un dato guardado. Lee leeme.txt.',
      'Escribe storage a secas. Verás mi récord y cómo se llama.',
      'Escribe: storage sma_hack_record 1000000',
    ],
    success: '¿Un millón? Eso es trampa. Trampa de la buena. Toma: SALON{record_falso}',
    solve(events, store) {
      const record = store.get(RECORD_KEY) ?? '';
      return /^\d+$/.test(record) && Number(record) > NULO_RECORD ? 'SALON{record_falso}' : null;
    },
  },
  {
    title: 'La clave olvidada',
    challenge: 'Partí mi clave en dos y la disfracé. Ni yo sé recomponerla.',
    files: {
      'leeme.txt':
        'Clave de mi carpeta, en dos trozos.\n' +
        'Van en Base64: mi disfraz favorito.\n' +
        'Primero parte1.txt y justo detrás parte2.txt, sin espacio.',
      'parte1.txt': 'U0FMT057Y2FycGV0',
      'parte2.txt': 'YV9hYmllcnRhfQ==',
    },
    hints: [
      'Lo que llega a tu navegador se puede leer. Abre todos mis archivos.',
      'Junta los dos trozos, sin espacio, y usa decodificar base64.',
      'Escribe: decodificar base64 U0FMT057Y2FycGV0YV9hYmllcnRhfQ==',
    ],
    success: 'Has entrado en mi carpeta. No mires la subcarpeta de los poemas.',
    solve: (events) => decoded(events, 'SALON{carpeta_abierta}'),
  },
  {
    title: 'El mensaje de la galería',
    challenge: 'Te dejo una nota con doble cifrado. Militar. De la mili de mi primo.',
    files: {
      'leeme.txt':
        'Primero pasé la nota a Base64.\n' +
        'Después giré las letras con ROT. El número está a la vista en el salón.\n' +
        'Para leerla, deshaz los pasos al revés.',
      'nota.txt': 'At90FZIrGZIUi3QflZ4nANLnF2eoktBnGETnB0MTA057G2MzGEQwFC9qhDGfFDYomX==',
    },
    hints: [
      'Codificar no es cifrar. Lee leeme.txt y fíjate en la pegatina de mi rincón.',
      'Deshaz al revés: primero decodificar rot 7 y luego decodificar base64.',
      `Pon decodificar rot ${ROT_SHIFT} y toca la nota. Lo que salga, a decodificar base64.`,
    ],
    success: 'Has roto mi cifrado militar. Mi primo va a estar muy disgustado.',
    solve: (events) => decoded(events, 'SALON{galeria_cifrada}'),
  },
  {
    title: 'Pase de administrador',
    challenge: 'Mi panel solo deja pasar a administradores. Tú eres invitado. Fin.',
    files: {
      'leeme.txt':
        'Pide tu pase:   curl /api/hack/pase\n' +
        'Enseña el pase: curl /api/hack/panel?pase=TU_PASE\n' +
        'El pase no va firmado. Firmar cansa.',
    },
    hints: [
      'El servidor se fía de lo que le enseñas. Pide un pase y mira qué lleva.',
      'Decodifica el pase. Cambia false por true y vuelve a codificarlo en Base64.',
      'codificar base64 {"usuario":"invitado","admin":true} y úsalo en panel?pase=',
    ],
    success: '¿Administrador? Has ascendido más rápido que yo en toda mi vida.',
    solve: (events) => answered(events, '/api/hack/panel', 'clave'),
  },
  {
    title: 'La caja fuerte del jefe',
    challenge: 'La caja del jefe. Pide combinación. Yo nunca la abrí. Por respeto.',
    files: {
      'leeme.txt':
        'Documentos del jefe: curl /api/hack/caja/documentos\n' +
        'Leer uno:            curl /api/hack/caja/documentos?id=1\n' +
        'Abrir la caja:       curl /api/hack/caja/abrir?codigo=NUMERO',
    },
    hints: [
      'Que la lista no enseñe algo no significa que no puedas pedirlo.',
      'Los números de la lista empiezan en 1. Prueba con uno que no salga.',
      'curl /api/hack/caja/documentos?id=0 y haz justo lo que dice.',
    ],
    success: 'La has abierto. El jefe va a despertarse. Yo no estaba aquí.',
    solve: (events) => answered(events, '/api/hack/caja/abrir', 'final'),
  },
];

// Tras la última, se repite la última.
export const hintNumber = (asked) => Math.min(asked, HINTS_PER_LEVEL - 1);

// La clave si el nivel `index` se ha superado; si no, null.
export function solve(index, events, store) {
  return LEVELS[index].solve(events, store);
}
