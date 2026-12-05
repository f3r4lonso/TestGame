// Expedicion del dia y ranking de Senda Eterna. El servidor repite cada partida a partir de su
// registro de acciones y guarda SU puntuacion: la que diga el cliente nunca se usa.
import { seedFrom } from '../games/senda/sim/index.js';
import { MAX_TICKS, simulate } from '../games/senda/sim/replay.js';

const HEROES = new Set(['guardiana', 'invocador']);
const MAX_ACTIONS = 5000;
const BODY_LIMIT = 64 * 1024;
const NAME_MAX = 24;
const TOP = 50;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 3600 * 1000;

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

// Sin controles, recortado a 24 unidades UTF-16 (sin partir un par sustituto) y 'Anonimo' si queda vacio.
export function cleanName(value) {
  let name = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '') : '';
  name = name.trim().slice(0, NAME_MAX);
  if (/[\ud800-\udbff]$/.test(name)) name = name.slice(0, -1);
  return name.trim() || 'Anonimo';
}

export function createSenda(
  db,
  { readBody, reply, RequestError, now = () => Date.now(), maxTicks = MAX_TICKS },
) {
  db.exec(`CREATE TABLE IF NOT EXISTS senda_runs (
    id INTEGER PRIMARY KEY,
    day TEXT NOT NULL, hero TEXT NOT NULL, name TEXT NOT NULL,
    score INTEGER NOT NULL, lap INTEGER NOT NULL, outcome TEXT NOT NULL, created INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS senda_runs_ranking ON senda_runs (day, hero, score DESC, id);`);
  const insert = db.prepare(
    'INSERT INTO senda_runs (day, hero, name, score, lap, outcome, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const top = db.prepare(`SELECT name, score, lap, outcome FROM senda_runs
    WHERE day = ? AND hero = ? ORDER BY score DESC, created ASC, id ASC LIMIT ${TOP}`);
  // Posicion 1-based: delante quedan las de mas puntos y, con los mismos, las anteriores.
  const ahead = db.prepare(`SELECT COUNT(*) AS n FROM senda_runs
    WHERE day = ? AND hero = ? AND (score > ? OR (score = ? AND id < ?))`);

  const checkHero = (hero) => {
    if (typeof hero !== 'string' || !HEROES.has(hero))
      throw new RequestError(400, 'Héroe desconocido.');
  };

  return async function handleSenda(req, res, path) {
    const url = new URL(req.url, 'http://localhost');

    if (path === '/api/senda/daily' && req.method === 'GET') {
      const day = dayOf(now());
      return reply(res, 200, { day, seed: seedFrom('senda:' + day) });
    }

    if (path === '/api/senda/ranking' && req.method === 'GET') {
      const day = url.searchParams.get('day');
      const hero = url.searchParams.get('hero');
      if (!day || !DAY_PATTERN.test(day)) throw new RequestError(400, 'Día inválido.');
      checkHero(hero);
      return reply(res, 200, { entries: top.all(day, hero) });
    }

    if (path === '/api/senda/runs' && req.method === 'POST') {
      const data = await readBody(req, BODY_LIMIT);
      const today = dayOf(now());
      const yesterday = dayOf(now() - DAY_MS);
      if (data.day !== today && data.day !== yesterday) {
        throw new RequestError(400, 'Solo se aceptan expediciones de hoy o de ayer.');
      }
      checkHero(data.hero);
      if (!Array.isArray(data.actions) || data.actions.length > MAX_ACTIONS) {
        throw new RequestError(400, 'Registro de acciones inválido.');
      }
      let result;
      try {
        result = simulate({
          seed: seedFrom('senda:' + data.day),
          hero: data.hero,
          actions: data.actions,
          maxTicks,
        });
      } catch (error) {
        console.error(error);
        throw new RequestError(500, 'No se pudo comprobar la partida.');
      }
      if (result.error) throw new RequestError(422, result.error);
      const { state, score } = result;
      // Si se agota el tiempo, simulate la da por perdida en el tick limite: no estaba terminada.
      if (state.status === 'running' || (state.status === 'dead' && state.tick >= maxTicks)) {
        throw new RequestError(422, 'La partida no está terminada.');
      }
      if (!score) throw new RequestError(422, 'La partida no tiene puntuación.');
      const created = now();
      const { lastInsertRowid } = insert.run(
        data.day,
        data.hero,
        cleanName(data.name),
        score.score,
        state.lap,
        state.status,
        created,
      );
      const { n } = ahead.get(data.day, data.hero, score.score, score.score, lastInsertRowid);
      return reply(res, 201, { score: score.score, rank: Number(n) + 1 });
    }

    throw new RequestError(
      path.startsWith('/api/senda/') ? 404 : 405,
      'Ruta de Senda no encontrada.',
    );
  };
}
