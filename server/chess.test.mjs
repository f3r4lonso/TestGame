import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { makeChessServer } from './chess.mjs';

async function open(dbPath = ':memory:', options = {}) {
  const server = await makeChessServer({ dbPath, ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
    async send(path, data, token) {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      if (data) headers['Content-Type'] = 'application/json';
      const response = await fetch(base + path, {
        method: data ? 'POST' : 'GET',
        headers,
        body: data && JSON.stringify(data),
      });
      return { status: response.status, ...(await response.json()) };
    },
  };
}
const rooms = '/api/chess/rooms';

test('descarga de la baraja de Truco', async (t) => {
  const server = await open();
  t.after(server.close);
  const res = await fetch(`${server.base}/games/truco/assets/baraja-espanola.zip`, {
    method: 'HEAD',
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/zip');
});

test('dos asientos, validación de jugadas, mate y resultado tras reiniciar', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'sma-chess-'));
  const db = join(folder, 'chess.sqlite');
  let server = await open(db);
  try {
    const white = await server.send(rooms, {});
    assert.equal(white.status, 201);
    const path = `${rooms}/${white.room.id}`;
    assert.equal(
      (await server.send(`${path}/moves`, { from: 'f2', to: 'f3', version: 0 }, white.token))
        .status,
      409,
    );
    const joins = await Promise.all([
      server.send(`${path}/join`, {}),
      server.send(`${path}/join`, {}),
    ]);
    assert.deepEqual(joins.map((x) => x.status).sort(), [200, 409]);
    const black = joins.find((x) => x.status === 200);
    assert.equal(black.room.color, 'b');
    assert.equal(black.room.version, 1);
    assert.equal((await server.send(`${path}/join`, {}, white.token)).room.color, 'w');
    assert.equal((await server.send(path)).status, 401);
    assert.equal(
      (await server.send(`${path}/moves`, { from: 'e7', to: 'e5', version: 1 }, black.token))
        .status,
      409,
    );
    assert.equal(
      (await server.send(`${path}/moves`, { from: 'f2', to: 'f5', version: 1 }, white.token))
        .status,
      422,
    );
    const play = async (from, to, version, player) => {
      const state = await server.send(`${path}/moves`, { from, to, version }, player.token);
      assert.equal(state.status, 200);
      return state.room;
    };
    await play('f2', 'f3', 1, white);
    assert.equal(
      (await server.send(`${path}/moves`, { from: 'e7', to: 'e5', version: 1 }, black.token))
        .status,
      409,
    );
    assert.equal((await server.send(path, undefined, black.token)).room.last.san, 'f3');
    await play('e7', 'e5', 2, black);
    await play('g2', 'g4', 3, white);
    const mate = await play('d8', 'h4', 4, black);
    assert.deepEqual(mate.result, { winner: 'b', reason: 'Jaque mate' });
    assert.equal((await server.send(`${path}/resign`, { version: 5 }, white.token)).status, 409);
    await server.close();
    server = await open(db);
    for (const player of [white, black]) {
      const restored = await server.send(path, undefined, player.token);
      assert.equal(restored.room.color, player.room.color);
      assert.deepEqual(restored.room.result, mate.result);
      assert.equal(restored.room.fen, mate.fen);
    }
  } finally {
    await server.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test('triple repetición se calcula con el historial completo', async () => {
  const server = await open();
  try {
    const w = await server.send(rooms, {});
    const path = `${rooms}/${w.room.id}`;
    const b = await server.send(`${path}/join`, {});
    const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    let updated;
    for (const [i, move] of [...cycle, ...cycle].entries()) {
      updated = await server.send(
        `${path}/moves`,
        { from: move.slice(0, 2), to: move.slice(2), version: i + 1 },
        (i % 2 ? b : w).token,
      );
      assert.equal(updated.status, 200);
    }
    assert.deepEqual(updated.room.result, { winner: null, reason: 'Triple repetición' });
  } finally {
    await server.close();
  }
});

test('el chat se comparte entre los miembros de una sola sala y persiste al reiniciar', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'sma-chat-'));
  const db = join(folder, 'chess.sqlite');
  let server = await open(db);
  try {
    const white = await server.send(rooms, {});
    const other = await server.send(rooms, {});
    const id = white.room.id;
    const path = `/api/chat/chess/${id}/messages`;
    const black = await server.send(`${rooms}/${id}/join`, {});
    assert.equal((await server.send(path)).status, 401);
    assert.equal((await server.send(path, { text: 'hola' }, other.token)).status, 401);
    assert.equal(
      (await server.send(`/api/chat/connect4/${id}/messages`, undefined, white.token)).status,
      404,
    );
    for (const text of ['', ' ', 'x'.repeat(241), 'hola\nadiós']) {
      assert.equal((await server.send(path, { text }, white.token)).status, 400);
    }
    const sent = await server.send(
      path,
      { text: ' <b>Buena partida</b> ', sender: 'b' },
      white.token,
    );
    assert.equal(sent.status, 201);
    assert.deepEqual(
      sent.messages.map(({ label, mine, text }) => [label, mine, text]),
      [['Blancas', true, '<b>Buena partida</b>']],
    );
    assert.equal((await server.send(path, { text: 'otro' }, white.token)).status, 429);
    assert.equal((await server.send(path, { text: '¡Igualmente!' }, black.token)).status, 201);
    const peek = await server.send(path, undefined, black.token);
    assert.deepEqual(
      peek.messages.map(({ label, mine }) => [label, mine]),
      [
        ['Blancas', false],
        ['Negras', true],
      ],
    );
    assert.deepEqual(
      (await server.send(`/api/chat/chess/${other.room.id}/messages`, undefined, other.token))
        .messages,
      [],
    );
    await server.close();
    server = await open(db);
    assert.deepEqual((await server.send(path, undefined, black.token)).messages, peek.messages);
  } finally {
    await server.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test('estáticos: .ogg, .md y LICENSE con su tipo; fuera de /games sigue en 404', async () => {
  const app = await open();
  try {
    const get = async (path) => fetch(app.base + path);
    const cases = [
      ['/games/baker-woman/sound/game.ogg', 'audio/ogg'],
      ['/games/pacman/CREDITS.md', 'text/markdown; charset=utf-8'],
      ['/games/pacman/LICENSE', 'text/plain; charset=utf-8'],
    ];
    for (const [path, type] of cases) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('content-type'), type, path);
      await response.arrayBuffer();
    }
    for (const path of [
      '/LICENSE',
      '/README.md',
      '/package.json',
      '/server/chess.mjs',
      '/server/data/chess.sqlite',
      '/games/%2e%2e/README.md',
      '/games/..%2fLICENSE',
      '/games/pacman/NOPE',
    ]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      await response.arrayBuffer();
    }
  } finally {
    await app.close();
  }
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// Los t.after corren en orden de registro: la carpeta se borra al final, con el servidor ya cerrado.
async function withTempDb(run) {
  const folder = await mkdtemp(join(tmpdir(), 'sma-rooms-'));
  try {
    await run(join(folder, 'chess.sqlite'));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

function query(path, sql, ...values) {
  const db = new DatabaseSync(path);
  try {
    return db.prepare(sql).all(...values);
  } finally {
    db.close();
  }
}

function railway(t, value) {
  const before = process.env.RAILWAY_ENVIRONMENT;
  const set = (v) => {
    if (v === undefined) delete process.env.RAILWAY_ENVIRONMENT;
    else process.env.RAILWAY_ENVIRONMENT = v;
  };
  set(value);
  t.after(() => set(before));
}

async function createFrom(app, forwarded) {
  const response = await fetch(app.base + rooms, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(forwarded ? { 'X-Forwarded-For': forwarded } : {}),
    },
    body: '{}',
  });
  return { status: response.status, ...(await response.json()) };
}

test('la dirección // responde 400', async (t) => {
  const app = await open();
  t.after(app.close);
  const status = await new Promise((resolve, reject) => {
    request(app.base, { path: '//' }, (res) => {
      res.resume();
      resolve(res.statusCode);
    })
      .on('error', reject)
      .end();
  });
  assert.equal(status, 400);
});

test('30 salas nuevas por cliente y hora; en local X-Forwarded-For no cuenta', async (t) => {
  railway(t, undefined);
  let time = 1_000_000;
  const app = await open(':memory:', { now: () => time });
  t.after(app.close);
  for (let i = 0; i < 30; i++) assert.equal((await createFrom(app, `10.0.0.${i}`)).status, 201);
  const blocked = await createFrom(app, '10.0.1.1');
  assert.equal(blocked.status, 429);
  assert.match(blocked.error, /salas/);
  time += HOUR - 1;
  assert.equal((await createFrom(app)).status, 429);
  time += 1;
  assert.equal((await createFrom(app)).status, 201);
});

test('en Railway el cliente es la última IP de X-Forwarded-For', async (t) => {
  railway(t, 'production');
  const app = await open();
  t.after(app.close);
  for (let i = 0; i < 30; i++) {
    assert.equal((await createFrom(app, `10.0.0.${i}, 203.0.113.7`)).status, 201);
  }
  assert.equal((await createFrom(app, '198.51.100.1, 203.0.113.7')).status, 429);
  assert.equal((await createFrom(app, '203.0.113.7, 203.0.113.8')).status, 201);
  assert.equal((await createFrom(app)).status, 201);
});

test('una base antigua gana la columna updated con la fecha actual', async () =>
  withTempDb(async (path) => {
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE chess_rooms (
      id TEXT PRIMARY KEY, white TEXT NOT NULL, black TEXT, fen TEXT NOT NULL,
      moves TEXT NOT NULL DEFAULT '[]', version INTEGER NOT NULL DEFAULT 0, result TEXT
    );
    INSERT INTO chess_rooms (id, white, fen) VALUES ('antigua', 'w', 'fen');`);
    old.close();
    let app = await open(path, { now: () => 5 * DAY });
    await app.close();
    app = await open(path, { now: () => 5 * DAY + 1 });
    try {
      assert.equal((await app.send(rooms, {})).status, 201);
    } finally {
      await app.close();
    }
    assert.deepEqual(
      query(path, 'SELECT updated FROM chess_rooms ORDER BY updated').map((row) => row.updated),
      [5 * DAY, 5 * DAY + 1],
    );
  }));

test('updated cambia al unirse, mover, escribir en el chat y abandonar', async () =>
  withTempDb(async (path) => {
    let time = 1000;
    const app = await open(path, { now: () => time });
    try {
      const white = await app.send(rooms, {});
      const { id } = white.room;
      const updated = () =>
        query(path, 'SELECT updated FROM chess_rooms WHERE id = ?', id)[0].updated;
      const chat = `/api/chat/chess/${id}/messages`;
      assert.equal(updated(), 1000);
      // Sin rival el chat no alarga la vida de la sala: las 24 horas cuentan desde que se creó.
      time = 1500;
      assert.equal((await app.send(chat, { text: 'hola' }, white.token)).status, 201);
      assert.equal(updated(), 1000);
      time = 2000;
      const black = await app.send(`${rooms}/${id}/join`, {});
      assert.equal(updated(), 2000);
      time = 3000;
      await app.send(`${rooms}/${id}/moves`, { from: 'e2', to: 'e4', version: 1 }, white.token);
      assert.equal(updated(), 3000);
      time = 4000;
      assert.equal((await app.send(chat, { text: 'bien' }, black.token)).status, 201);
      assert.equal(updated(), 4000);
      time = 5000;
      await app.send(`${rooms}/${id}/resign`, { version: 2 }, black.token);
      assert.equal(updated(), 5000);
    } finally {
      await app.close();
    }
  }));

test('al arrancar y cada día se borran las salas viejas y su chat', async (t) =>
  withTempDb(async (path) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    let time = 100 * DAY;
    const clock = { now: () => time };
    let app = await open(path, clock);
    try {
      const create = async (joined) => {
        const white = await app.send(rooms, {});
        const { id } = white.room;
        if (joined) await app.send(`${rooms}/${id}/join`, {});
        const sent = await app.send(
          `/api/chat/chess/${id}/messages`,
          { text: 'hola' },
          white.token,
        );
        assert.equal(sent.status, 201);
        return id;
      };
      const ids = (table, column) =>
        query(path, `SELECT ${column} AS id FROM ${table}`)
          .map((row) => row.id)
          .sort();
      const lonely = await create(false);
      const played = await create(true);
      await app.close();

      time += DAY;
      app = await open(path, clock);
      assert.deepEqual(ids('chess_rooms', 'id'), [lonely, played].sort());
      await app.close();

      time += 1;
      app = await open(path, clock);
      assert.deepEqual(ids('chess_rooms', 'id'), [played]);
      assert.deepEqual(ids('room_chat', 'room'), [played]);

      const fresh = await create(false);
      time += 29 * DAY - 1;
      t.mock.timers.tick(DAY);
      assert.deepEqual(ids('chess_rooms', 'id'), [played]);
      assert.ok(!ids('room_chat', 'room').includes(fresh));

      time += 1;
      t.mock.timers.tick(DAY);
      assert.deepEqual(ids('chess_rooms', 'id'), []);
      assert.deepEqual(ids('room_chat', 'room'), []);
    } finally {
      await app.close();
    }
  }));

test('en Railway manda X-Real-IP sobre la última de X-Forwarded-For', async (t) => {
  railway(t, 'production');
  const app = await open();
  t.after(app.close);
  const create = async (ip) => {
    const response = await fetch(app.base + rooms, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Real-IP': ip,
        'X-Forwarded-For': `${ip}, 203.0.113.7`,
      },
      body: '{}',
    });
    return response.status;
  };
  for (let i = 0; i < 30; i++) assert.equal(await create('198.51.100.1'), 201);
  assert.equal(await create('198.51.100.1'), 429);
  assert.equal(await create('198.51.100.2'), 201);
});
