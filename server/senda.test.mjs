import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { makeChessServer } from './chess.mjs';
import { createWorkerReplay, summarize } from './senda-replay.mjs';
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  applyAction,
  createRun,
  finalScore,
  seedFrom,
  simulate,
  tick,
} from '../games/senda/sim/index.js';

const DAY = Date.UTC(2026, 11, 5, 12, 0, 0); // 2026-12-05 UTC
const TODAY = '2026-12-05';

async function open({ now = () => DAY, maxTicks, dbPath = ':memory:', ...extra } = {}) {
  const senda = { now, rateLimit: 1000, ...(maxTicks ? { maxTicks } : {}), ...extra };
  const server = await makeChessServer({ dbPath, senda });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    close: () => new Promise((resolve) => server.close(resolve)),
    async get(path) {
      const response = await fetch(base + path);
      return { status: response.status, ...(await response.json()) };
    },
    async post(path, data, raw) {
      const response = await fetch(base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: raw ?? JSON.stringify(data),
      });
      return { status: response.status, ...(await response.json()) };
    },
  };
}

// Una expedicion real, jugada como lo hace el cliente (createRun + ticks + acciones): coloca la
// primera carta de la mano inicial (accion `place`) y se retira en la hoguera. Devuelve el registro.
function playReal(seed, hero) {
  const state = createRun({ seed, hero });
  const actions = [];
  const act = (action) => {
    const t = state.tick;
    const res = applyAction(state, action);
    if (res.ok) actions.push({ t, ...action });
    return res;
  };
  let placed = false;
  for (let i = 0; i < 20000 && state.status === 'running'; i++) {
    if (!placed && state.hand.length > 0) {
      search: for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          const probe = structuredClone(state);
          if (applyAction(probe, { type: 'place', card: 0, x, y }).ok) {
            placed = act({ type: 'place', card: 0, x, y }).ok;
            break search;
          }
        }
      }
    }
    if (state.inventory.length > 0) act({ type: 'equip', item: 0 });
    if (state.lap > 2 && act({ type: 'retreat' }).ok) break;
    tick(state);
  }
  assert.equal(state.status, 'retreated', 'la partida de prueba debe terminar retirandose');
  assert.ok(actions.length >= 1);
  assert.equal(actions[0].type, 'place', 'la primera accion coloca una carta de la mano inicial');
  assert.equal(actions[0].t, 0, 'se coloca desde el primer tick, con la mano inicial');
  return actions;
}

test('daily da la misma semilla todo el dia y otra al dia siguiente', async () => {
  let clock = DAY;
  const server = await open({ now: () => clock });
  try {
    const a = await server.get('/api/senda/daily');
    clock += 3 * 3600 * 1000; // 15:00 del mismo dia UTC
    const b = await server.get('/api/senda/daily');
    assert.equal(a.status, 200);
    assert.equal(a.day, TODAY);
    assert.equal(a.seed, seedFrom('senda:' + TODAY));
    assert.deepEqual(b, a);
    clock = Date.UTC(2026, 11, 6, 0, 0, 1);
    const c = await server.get('/api/senda/daily');
    assert.equal(c.day, '2026-12-06');
    assert.notEqual(c.seed, a.seed);
  } finally {
    await server.close();
  }
});

test('un registro real puntua lo que dice el servidor, no el cliente, y coincide con la repeticion local', async () => {
  const server = await open();
  try {
    const seed = seedFrom('senda:' + TODAY);
    const actions = playReal(seed, 'guardiana');
    const local = simulate({ seed, hero: 'guardiana', actions });
    assert.ok(!local.error, local.error);
    const expected = finalScore(local.state);
    const res = await server.post('/api/senda/runs', {
      day: TODAY,
      hero: 'guardiana',
      name: 'Ana',
      actions,
      score: 999999,
    });
    assert.equal(res.status, 201);
    assert.equal(res.score, expected.score);
    assert.notEqual(res.score, 999999);
    assert.equal(res.rank, 1);
    const ranking = await server.get(`/api/senda/ranking?day=${TODAY}&hero=guardiana`);
    assert.equal(ranking.entries.length, 1);
    assert.deepEqual(ranking.entries[0], {
      name: 'Ana',
      score: expected.score,
      lap: local.state.lap,
      outcome: 'retreated',
    });
  } finally {
    await server.close();
  }
});

test('registro manipulado o sin terminar -> 422', async () => {
  const server = await open({ maxTicks: 50 });
  try {
    const send = (actions) =>
      server.post('/api/senda/runs', { day: TODAY, hero: 'guardiana', name: 'X', actions });
    const bad = [
      [{ t: 1, type: 'equip', item: 3 }],
      [{ t: 1, type: 'place', card: 0, x: 1, y: 1 }],
      [
        { t: 5, type: 'skill' },
        { t: 2, type: 'skill' },
      ],
      [{ t: 1, type: 'teletransporte' }],
    ];
    for (const actions of bad) {
      const res = await send(actions);
      assert.equal(res.status, 422, JSON.stringify(actions));
      assert.equal(typeof res.error, 'string');
      assert.ok(!/at |\.js:/.test(res.error), 'sin trazas');
    }
    // Sin retirada ni muerte antes del limite de ticks: partida sin terminar.
    const unfinished = await send([]);
    assert.equal(unfinished.status, 422);
    assert.match(unfinished.error, /terminar|terminada|sin terminar/i);
  } finally {
    await server.close();
  }
});

test('dia antiguo o futuro, heroe o cuerpo invalidos -> 400', async () => {
  const server = await open();
  try {
    const ok = [{ t: 3, type: 'retreat' }];
    const post = (data) => server.post('/api/senda/runs', data);
    assert.equal((await post({ day: '2026-12-03', hero: 'guardiana', actions: ok })).status, 400);
    assert.equal((await post({ day: '2026-12-06', hero: 'guardiana', actions: ok })).status, 400);
    assert.equal((await post({ day: 'hoy', hero: 'guardiana', actions: ok })).status, 400);
    assert.equal((await post({ day: TODAY, hero: 'constructor', actions: ok })).status, 400);
    assert.equal((await post({ day: TODAY, hero: 'guardiana', actions: 'x' })).status, 400);
    const many = Array.from({ length: 5001 }, () => ({}));
    assert.equal((await post({ day: TODAY, hero: 'guardiana', actions: many })).status, 400);
    // Ayer si se acepta (misma semilla de ayer).
    const yesterday = await post({ day: '2026-12-04', hero: 'guardiana', actions: ok });
    assert.equal(yesterday.status, 201);
    assert.equal((await server.get('/api/senda/ranking?day=hoy&hero=guardiana')).status, 400);
    assert.equal((await server.get('/api/senda/nada')).status, 404);
  } finally {
    await server.close();
  }
});

test('cuerpo mayor de 64 KB -> 413; las rutas de ajedrez conservan los 4 KB', async () => {
  const server = await open();
  try {
    const big = JSON.stringify({
      day: TODAY,
      hero: 'guardiana',
      actions: [],
      pad: 'x'.repeat(70000),
    });
    assert.equal((await server.post('/api/senda/runs', null, big)).status, 413);
    // 10 KB cabe en Senda (la validacion falla despues, pero no por tamano)...
    const mid = JSON.stringify({
      day: TODAY,
      hero: 'guardiana',
      actions: [],
      pad: 'x'.repeat(10000),
    });
    assert.notEqual((await server.post('/api/senda/runs', null, mid)).status, 413);
    // ...y en ajedrez no.
    assert.equal((await server.post('/api/chess/rooms', null, mid)).status, 413);
    assert.equal((await server.post('/api/chess/rooms', {})).status, 201);
  } finally {
    await server.close();
  }
});

test('nombre limpio: recorta a 24, quita controles y usa Anonimo si queda vacio', async () => {
  const server = await open();
  try {
    const names = [
      '  ' + 'A'.repeat(40) + '  ',
      'Lu\u0000i\u001fs\n',
      '   ',
      '\u0007\u0008',
      42,
      undefined,
    ];
    for (const [i, name] of names.entries()) {
      const res = await server.post('/api/senda/runs', {
        day: TODAY,
        hero: 'invocador',
        name,
        actions: [{ t: 3 + i, type: 'retreat' }], // registros distintos: no son duplicados
      });
      assert.equal(res.status, 201, String(name));
    }
    const { entries } = await server.get(`/api/senda/ranking?day=${TODAY}&hero=invocador`);
    const got = entries.map((e) => e.name).sort();
    assert.deepEqual(
      got,
      ['A'.repeat(24), 'Anonimo', 'Anonimo', 'Anonimo', 'Anonimo', 'Luis'].sort(),
    );
  } finally {
    await server.close();
  }
});

test('ranking ordenado, limitado a 50 y con rank por desempate de antiguedad', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'sma-senda-'));
  const dbPath = join(folder, 'senda.sqlite');
  const server = await open({ dbPath });
  const side = new DatabaseSync(dbPath);
  try {
    const insert = side.prepare(
      'INSERT INTO senda_runs (day, hero, name, score, lap, outcome, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    for (let i = 0; i < 55; i++)
      insert.run(TODAY, 'guardiana', 'J' + i, 1000 + i, 2, 'dead', 1000 + i);
    insert.run(TODAY, 'invocador', 'Otro', 99999, 2, 'dead', 1);
    insert.run('2026-12-04', 'guardiana', 'Ayer', 99999, 2, 'dead', 1);
    const ranking = await server.get(`/api/senda/ranking?day=${TODAY}&hero=guardiana`);
    assert.equal(ranking.status, 200);
    assert.equal(ranking.entries.length, 50);
    assert.equal(ranking.entries[0].name, 'J54');
    assert.deepEqual(
      ranking.entries.map((e) => e.score),
      ranking.entries.map((e) => e.score).sort((a, b) => b - a),
    );
    assert.deepEqual(Object.keys(ranking.entries[0]).sort(), ['lap', 'name', 'outcome', 'score']);
    // Puntua menos que todos los insertados a mano.
    const res = await server.post('/api/senda/runs', {
      day: TODAY,
      hero: 'guardiana',
      name: 'Nuevo',
      actions: [{ t: 3, type: 'retreat' }],
    });
    assert.equal(res.status, 201);
    assert.equal(res.rank, 56, 'puntua menos que todos los de prueba');
    // Rank con empate: otro del mismo dia y heroe con la misma puntuacion queda detras.
    const again = await server.post('/api/senda/runs', {
      day: TODAY,
      hero: 'guardiana',
      name: 'Nuevo2',
      actions: [{ t: 4, type: 'retreat' }], // otro registro: el mismo seria un duplicado
    });
    assert.equal(again.score, res.score);
    assert.equal(again.rank, 57);
  } finally {
    side.close();
    await server.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test('un registro repetido devuelve duplicate:true y el ranking conserva una sola fila', async () => {
  let replays = 0;
  const server = await open({
    replay: async (input) => {
      replays++;
      return summarize(input);
    },
  });
  try {
    const actions = [{ t: 3, type: 'retreat' }];
    const body = { day: TODAY, hero: 'guardiana', name: 'Ana', actions };
    const first = await server.post('/api/senda/runs', body);
    assert.equal(first.status, 201);
    assert.equal(first.duplicate, undefined);
    // Mismo registro con las claves en otro orden y otro nombre: sigue siendo el mismo.
    const again = await server.post('/api/senda/runs', {
      ...body,
      name: 'Otra',
      actions: [{ type: 'retreat', t: 3 }],
    });
    assert.equal(again.status, 200);
    assert.equal(again.duplicate, true);
    assert.equal(again.score, first.score);
    assert.equal(again.rank, first.rank);
    assert.equal(replays, 1, 'el duplicado no se simula');
    const { entries } = await server.get(`/api/senda/ranking?day=${TODAY}&hero=guardiana`);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].name, 'Ana');
    // Otro heroe o otro registro si puntuan aparte.
    const other = await server.post('/api/senda/runs', { ...body, hero: 'invocador' });
    assert.equal(other.status, 201);
    const moved = await server.post('/api/senda/runs', {
      ...body,
      actions: [{ t: 4, type: 'retreat' }],
    });
    assert.equal(moved.status, 201);
  } finally {
    await server.close();
  }
});

test('el sexto POST dentro de la ventana -> 429, y la ventana vuelve a abrirse', async () => {
  let clock = DAY;
  const server = await open({ now: () => clock, rateLimit: 5, rateWindowMs: 60_000 });
  try {
    const send = (t) =>
      server.post('/api/senda/runs', {
        day: TODAY,
        hero: 'guardiana',
        actions: [{ t, type: 'retreat' }],
      });
    for (let t = 1; t <= 5; t++) assert.equal((await send(t)).status, 201, 'envio ' + t);
    const blocked = await send(6);
    assert.equal(blocked.status, 429);
    assert.equal(typeof blocked.error, 'string');
    // Las lecturas no cuentan.
    assert.equal((await server.get('/api/senda/daily')).status, 200);
    clock += 60_001;
    assert.equal((await send(6)).status, 201);
  } finally {
    await server.close();
  }
});

test('cola de repeticiones llena -> 503 y el resto termina', async () => {
  const gates = [];
  const server = await open({
    maxQueue: 2,
    replay: (input) => new Promise((resolve) => gates.push(() => resolve(summarize(input)))),
  });
  try {
    const send = (t) =>
      server.post('/api/senda/runs', {
        day: TODAY,
        hero: 'guardiana',
        actions: [{ t, type: 'retreat' }],
      });
    const wait = async (cond) => {
      for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 10));
      assert.ok(cond());
    };
    const first = send(1); // en ejecucion
    await wait(() => gates.length === 1);
    const queued = [send(2), send(3)]; // en espera
    await new Promise((r) => setTimeout(r, 100));
    const full = await send(4);
    assert.equal(full.status, 503);
    for (let i = 0; i < 3; i++) {
      await wait(() => gates.length > i);
      gates[i]();
    }
    const done = await Promise.all([first, ...queued]);
    assert.deepEqual(
      done.map((r) => r.status),
      [201, 201, 201],
    );
  } finally {
    await server.close();
  }
});

test('una excepcion inesperada al repetir -> 500 generico y se registra con console.error', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const server = await open({
    replay: async () => {
      throw new Error('fallo interno con pila');
    },
  });
  try {
    const res = await server.post('/api/senda/runs', {
      day: TODAY,
      hero: 'guardiana',
      actions: [{ t: 3, type: 'retreat' }],
    });
    assert.equal(res.status, 500);
    assert.ok(!/fallo interno|at /.test(res.error));
    assert.equal(logged.mock.callCount(), 1);
  } finally {
    await server.close();
  }
});

test('un campo desconocido en una accion -> 400 y no crea filas nuevas', async () => {
  const server = await open({ replay: async (input) => summarize(input) });
  try {
    const body = { day: TODAY, hero: 'guardiana', name: 'Ana' };
    const ok = await server.post('/api/senda/runs', { ...body, actions: [{ t: 3, type: 'retreat' }] });
    assert.equal(ok.status, 201);
    for (const junk of [{ junk: 1 }, { extra: 'x' }, { card: { a: 1 } }]) {
      const bad = await server.post('/api/senda/runs', {
        ...body,
        actions: [{ t: 3, type: 'retreat', ...junk }],
      });
      assert.equal(bad.status, 400);
      assert.equal(typeof bad.error, 'string');
    }
    const again = await server.post('/api/senda/runs', { ...body, actions: [{ t: 3, type: 'retreat' }] });
    assert.equal(again.status, 200);
    assert.equal(again.duplicate, true);
    const { entries } = await server.get(`/api/senda/ranking?day=${TODAY}&hero=guardiana`);
    assert.equal(entries.length, 1);
  } finally {
    await server.close();
  }
});

test('cerrar el worker rechaza lo pendiente y no acepta mas trabajo', async () => {
  const worker = createWorkerReplay();
  const seed = seedFrom('senda:' + TODAY);
  const first = worker.run({ seed, hero: 'guardiana', actions: [] }); // partida larga en curso
  const settled = first.then(
    () => 'ok',
    () => 'rechazada',
  );
  await worker.close();
  assert.equal(await settled, 'rechazada');
  await assert.rejects(worker.run({ seed, hero: 'guardiana', actions: [] }));
});
