// Ajustes del ordenador de Morry (docs/design/hacker.md).

// Origen del Worker de Cloudflare, sin ruta: por ejemplo 'https://hack.cuenta.workers.dev'.
// Vacío: fuera de localhost los niveles 4 y 5 dicen que el servidor está apagado.
export const WORKER_URL = 'https://salon-hack.alonso-fernando-morry.workers.dev';

export const NULO_RECORD = 999999;
export const ROT_SHIFT = 7;
export const HINTS_PER_LEVEL = 3;
export const TOUCH_MIN_PX = 44;
export const REQUEST_TIMEOUT_MS = 8000;

export const LINE_REVEAL_MS = 30;
export const KEY_LETTER_MS = 40;
export const SHAKE_PX = 4;
export const SHAKE_MS = 150;
export const FLASH_MS = 250;
export const RAIN_MS = 2000;

// En local se usa el mismo origen (`/api/hack/` lo monta server/chess.mjs). null: no hay servidor.
export function apiBase(hostname, worker = WORKER_URL) {
  if (hostname === 'localhost' || hostname === '127.0.0.1') return '';
  return worker.replace(/\/+$/, '') || null;
}
