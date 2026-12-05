// Cliente de la expedición del día y su ranking. Cada función lanza un Error si el servidor
// no responde o rechaza la petición: la interfaz lo captura y sigue siendo jugable.
const BASE = '/api/senda';
const TIMEOUT_MS = 6000;

async function call(path, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(BASE + path, { ...options, signal: controller.signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Error ${response.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

// -> { day: 'YYYY-MM-DD', seed }
export const getDaily = () => call('/daily');

// payload: { day, hero, name, actions } -> { score, rank }
export const submitRun = (payload) =>
  call('/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

// -> { entries: [{ name, score, lap, outcome }] }
export const getRanking = (day, hero) =>
  call(`/ranking?day=${encodeURIComponent(day)}&hero=${encodeURIComponent(hero)}`);

export const NAME_MAX = 24;

// Nombre guardado por games/scores.js (mismo almacenamiento que el resto de juegos).
export function playerName() {
  try {
    return localStorage.getItem('sma_player_name') || '';
  } catch {
    return '';
  }
}

// Guarda el nombre en la misma clave que games/scores.js.
export function savePlayerName(name) {
  try {
    localStorage.setItem('sma_player_name', name);
  } catch {
    // Sin almacenamiento: el nombre vale solo para este envío.
  }
}