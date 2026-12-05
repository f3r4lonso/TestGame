// Expedicion del dia y ranking de Senda Eterna. El servidor repite cada partida a partir de su
// registro de acciones y guarda SU puntuacion: la que diga el cliente nunca se usa.
//
// Defensas: (1) un mismo registro (dia + heroe + hash de las acciones) solo puntua una vez y se
// detecta ANTES de simular; (2) limite por IP en el POST; (3) la repeticion corre en un Worker con
// cola acotada, para que una partida larga no bloquee al resto del servidor.
import { createHash } from 'node:crypto';
import { HEROES, seedFrom } from '../games/senda/sim/index.js';
import { MAX_ACTIONS, MAX_TICKS } from '../games/senda/sim/replay.js';
import { createWorkerReplay } from './senda-replay.mjs';

const BODY_LIMIT = 64 * 1024;
const NAME_MAX = 24;
const TOP = 50;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 3600 * 1000;
const PRUNE_ABOVE = 256; // a partir de aqui se barren las IP caducadas en cada peticion

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

// Sin controles, recortado a 24 unidades UTF-16 (sin partir un par sustituto) y 'Anonimo' si queda vacio.
export function cleanName(value) {
  let name = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '') : '';
  name = name.trim().slice(0, NAME_MAX);
  if (/[\ud800-\udbff]$/.test(name)) name = name.slice(0, -1);
  return name.trim() || 'Anonimo';
}

// Únicos campos que puede llevar una acción; el hash se calcula en este orden fijo.
const ACTION_FIELDS = ['t', 'type', 'card', 'x', 'y', 'item'];

export function createSenda(
  db,
  {
    readBody,
    reply,
    RequestError,
    now = () => Date.now(),
    maxTicks = MAX_TICKS,
    rateLimit = 5, // POST /runs por IP y ventana
    rateWindowMs = 60_000,
    maxQueue = 8, // repeticiones en espera (sin contar la que se ejecuta)
    replay, // inyectable en tests: (input) => Promise<resumen>
  } = {},
) {
  db.exec(`CREATE TABLE IF NOT EXISTS senda_runs (
    id INTEGER PRIMARY KEY,
    day TEXT NOT NULL, hero TEXT NOT NULL, name TEXT NOT NULL,
    score INTEGER NOT NULL, lap INTEGER NOT NULL, outcome TEXT NOT NULL, created INTEGER NOT NULL,
    actions_hash TEXT
  );
  CREATE INDEX IF NOT EXISTS senda_runs_ranking ON senda_runs (day, hero, score DESC, id);`);
  // Bases creadas antes de existir el hash: se anade la columna (las filas viejas quedan en NULL,
  // que SQLite no considera duplicadas entre si).
  if (
    !db
      .prepare('PRAGMA table_info(senda_runs)')
      .all()
      .some((c) => c.name === 'actions_hash')
  ) {
    db.exec('ALTER TABLE senda_runs ADD COLUMN actions_hash TEXT');
  }
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS senda_runs_unique ON senda_runs (day, hero, actions_hash)',
  );
  const insert = db.prepare(
    'INSERT INTO senda_runs (day, hero, name, score, lap, outcome, created, actions_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const existing = db.prepare(
    'SELECT id, score FROM senda_runs WHERE day = ? AND hero = ? AND actions_hash = ?',
  );
  const top = db.prepare(`SELECT name, score, lap, outcome FROM senda_runs
    WHERE day = ? AND hero = ? ORDER BY score DESC, created ASC, id ASC LIMIT ${TOP}`);
  // Posicion 1-based: delante quedan las de mas puntos y, con los mismos, las anteriores.
  const ahead = db.prepare(`SELECT COUNT(*) AS n FROM senda_runs
    WHERE day = ? AND hero = ? AND (score > ? OR (score = ? AND id < ?))`);
  const rankOf = (day, hero, score, id) => Number(ahead.get(day, hero, score, score, id).n) + 1;

  const checkHero = (hero) => {
    if (typeof hero !== 'string' || !Object.hasOwn(HEROES, hero))
      throw new RequestError(400, 'Héroe desconocido.');
  };

  // ---- Limite por IP (en memoria; solo req.socket.remoteAddress, nunca X-Forwarded-For) ----
  const hits = new Map(); // ip -> marcas de tiempo dentro de la ventana
  function throttle(ip) {
    const t = now();
    if (hits.size > PRUNE_ABOVE) {
      for (const [key, marks] of hits) if (t - marks.at(-1) >= rateWindowMs) hits.delete(key);
    }
    const marks = (hits.get(ip) ?? []).filter((m) => t - m < rateWindowMs);
    if (marks.length >= rateLimit) {
      hits.set(ip, marks);
      throw new RequestError(429, 'Demasiados envíos seguidos. Espera un momento.');
    }
    marks.push(t);
    hits.set(ip, marks);
  }

  // ---- Cola de repeticiones: una a la vez, max `maxQueue` esperando ----
  const worker = replay ? null : createWorkerReplay();
  const run = replay ?? ((input) => worker.run(input));
  const waiting = [];
  let busy = false;
  let closed = false;
  function pump() {
    if (busy || waiting.length === 0) return;
    busy = true;
    const { input, resolve, reject } = waiting.shift();
    Promise.resolve()
      .then(() => run(input))
      .then(resolve, reject)
      .finally(() => {
        busy = false;
        pump();
      });
  }
  function schedule(input) {
    if (busy && waiting.length >= maxQueue) {
      throw new RequestError(503, 'El servidor está ocupado. Inténtalo de nuevo en unos segundos.');
    }
    return new Promise((resolve, reject) => {
      waiting.push({ input, resolve, reject });
      pump();
    });
  }

  async function handleSenda(req, res, path) {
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
      throttle(req.socket.remoteAddress ?? 'desconocida');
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
      // Solo campos conocidos y valores simples: un campo de más no puede crear filas nuevas.
      const normalized = data.actions.map((a) => {
        if (!a || typeof a !== 'object' || Array.isArray(a)) {
          throw new RequestError(400, 'Registro de acciones inválido.');
        }
        if (Object.keys(a).some((k) => !ACTION_FIELDS.includes(k))) {
          throw new RequestError(400, 'Las acciones tienen campos desconocidos.');
        }
        return ACTION_FIELDS.map((k) => {
          const v = a[k];
          if (v === undefined) return null;
          if (typeof v !== 'number' && typeof v !== 'string') {
            throw new RequestError(400, 'Registro de acciones inválido.');
          }
          return v;
        });
      });
      const hash = createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
      // Duplicado: se responde con la fila existente sin gastar CPU en simular.
      const duplicate = (row) =>
        reply(res, 200, {
          score: row.score,
          rank: rankOf(data.day, data.hero, row.score, row.id),
          duplicate: true,
        });
      const seen = existing.get(data.day, data.hero, hash);
      if (seen) return duplicate(seen);

      let result;
      try {
        result = await schedule({
          seed: seedFrom('senda:' + data.day),
          hero: data.hero,
          actions: data.actions,
          maxTicks,
        });
      } catch (error) {
        if (error instanceof RequestError) throw error;
        console.error(error);
        throw new RequestError(500, 'No se pudo comprobar la partida.');
      }
      if (closed) throw new RequestError(503, 'El servidor se está cerrando.');
      if (result.error) throw new RequestError(422, result.error);
      const { status, tick, lap, score } = result;
      // Si se agota el tiempo, simulate la da por perdida en el tick limite: no estaba terminada.
      if (status === 'running' || (status === 'dead' && tick >= maxTicks)) {
        throw new RequestError(422, 'La partida no está terminada.');
      }
      if (!score) throw new RequestError(422, 'La partida no tiene puntuación.');
      let id;
      try {
        id = insert.run(
          data.day,
          data.hero,
          cleanName(data.name),
          score.score,
          lap,
          status,
          now(),
          hash,
        ).lastInsertRowid;
      } catch (error) {
        // Dos envios identicos a la vez: gana el primero y el segundo es un duplicado.
        const row =
          /UNIQUE/i.test(String(error?.message)) && existing.get(data.day, data.hero, hash);
        if (row) return duplicate(row);
        throw error;
      }
      return reply(res, 201, {
        score: score.score,
        rank: rankOf(data.day, data.hero, score.score, id),
      });
    }

    throw new RequestError(
      path.startsWith('/api/senda/') ? 404 : 405,
      'Ruta de Senda no encontrada.',
    );
  }
  handleSenda.close = () => {
    closed = true;
    // Lo que espera en la cola no llega a ejecutarse: se rechaza igual que lo que ya corre.
    for (const { reject } of waiting.splice(0)) reject(new Error('Servidor cerrado.'));
    return worker?.close();
  };
  return handleSenda;
}
