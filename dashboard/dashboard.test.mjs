import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeDashboardServer } from './server.mjs';
import { makeFakeClient } from './fake-client.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function start() {
  const client = makeFakeClient({ delay: 5 });
  client.root = root;
  const server = makeDashboardServer({ client, root, port: 0 });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, init = {}) =>
    fetch(base + path, {
      ...init,
      headers: init.body ? { 'Content-Type': 'application/json', ...init.headers } : init.headers,
    });
  return {
    server,
    base,
    call,
    close: () => new Promise((r) => (server.closeAllConnections(), server.close(r))),
  };
}

test('lista solo agentes visibles y sirve la interfaz', async () => {
  const { call, close } = await start();
  try {
    const agents = (await (await call('/api/agents')).json()).agents.map((a) => a.id);
    assert.deepEqual(agents, ['game-lead', 'game-designer', 'qa-tester']);
    const page = await call('/');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Sala de control/);
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  } finally {
    await close();
  }
});

test('crea sesión, envía mensaje y se puede leer el historial', async () => {
  const { call, close } = await start();
  try {
    const created = await call('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ agent: 'game-lead' }),
    });
    assert.equal(created.status, 201);
    const { id } = await created.json();
    const sent = await call(`/api/sessions/${id}/prompt`, {
      method: 'POST',
      body: JSON.stringify({ text: 'hola' }),
    });
    assert.equal(sent.status, 202);
    const { messages } = await (await call(`/api/sessions/${id}/messages`)).json();
    assert.equal(messages[0].type, 'user');
    assert.equal(messages[0].text, 'hola');
  } finally {
    await close();
  }
});

test('rechaza entradas inválidas y sesiones desconocidas', async () => {
  const { call, close } = await start();
  try {
    const { id } = await (await call('/api/sessions', { method: 'POST', body: '{}' })).json();
    const empty = await call(`/api/sessions/${id}/prompt`, {
      method: 'POST',
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(empty.status, 422);
    const bad = await call('/api/sessions', { method: 'POST', body: '{no json' });
    assert.equal(bad.status, 400);
    const badAgent = await call('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ agent: '../x y' }),
    });
    assert.equal(badAgent.status, 422);
    const unknown = await call('/api/sessions/ses_9999/messages');
    assert.equal(unknown.status, 404);
    const decision = await call(`/api/permissions/${id}/perm_1`, {
      method: 'POST',
      body: JSON.stringify({ decision: 'quizas' }),
    });
    assert.equal(decision.status, 422);
    const huge = await call(`/api/sessions/${id}/prompt`, {
      method: 'POST',
      body: JSON.stringify({ text: 'x'.repeat(70000) }),
    });
    assert.equal(huge.status, 413);
  } finally {
    await close();
  }
});

test('bloquea Host y Origin ajenos (DNS rebinding y CSRF)', async () => {
  const { base, close } = await start();
  try {
    const port = new URL(base).port;
    // fetch ignora la cabecera Host; http.request sí permite falsearla
    const status = await new Promise((resolveStatus, reject) => {
      const req = request(
        { host: '127.0.0.1', port, path: '/api/agents', headers: { Host: `evil.test:${port}` } },
        (res) => {
          res.resume();
          resolveStatus(res.statusCode);
        },
      );
      req.on('error', reject);
      req.end();
    });
    assert.equal(status, 403);
    const evilOrigin = await fetch(base + '/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' },
      body: '{}',
    });
    assert.equal(evilOrigin.status, 403);
  } finally {
    await close();
  }
});

test('no sirve archivos fuera de public/', async () => {
  const { call, close } = await start();
  try {
    for (const path of ['/..%2Fserver.mjs', '/%2e%2e/server.mjs', '/server.mjs']) {
      assert.equal((await call(path)).status, 404, path);
    }
  } finally {
    await close();
  }
});

test('reparte eventos de la sesión por SSE, con subagentes y permisos', async () => {
  const { base, call, close } = await start();
  const abort = new AbortController();
  try {
    const stream = await fetch(base + '/api/events', { signal: abort.signal });
    assert.equal(stream.headers.get('content-type'), 'text/event-stream');
    const { id } = await (
      await call('/api/sessions', { method: 'POST', body: JSON.stringify({ agent: 'game-lead' }) })
    ).json();
    await call(`/api/sessions/${id}/prompt`, {
      method: 'POST',
      body: JSON.stringify({ text: 'pide permiso para push' }),
    });

    const decoder = new TextDecoder();
    let buffer = '';
    const seen = new Set();
    let permission;
    for await (const chunk of stream.body) {
      buffer += decoder.decode(chunk, { stream: true });
      for (const block of buffer.split('\n\n').slice(0, -1)) {
        const line = block.split('\n').find((l) => l.startsWith('data: '));
        if (!line) continue;
        const event = JSON.parse(line.slice(6));
        seen.add(event.type);
        if (event.type === 'permission.asked') permission = event.data;
      }
      buffer = buffer.slice(buffer.lastIndexOf('\n\n') + 2);
      if (permission) break;
    }
    assert.ok(seen.has('session.tool.called'));
    assert.ok(seen.has('session.created'));
    const pending = (await (await call('/api/permissions')).json()).permissions;
    assert.equal(pending[0].id, permission.id);
    const reply = await call(`/api/permissions/${id}/${permission.id}`, {
      method: 'POST',
      body: JSON.stringify({ decision: 'reject' }),
    });
    assert.equal(reply.status, 200);
    assert.equal((await (await call('/api/permissions')).json()).permissions.length, 0);
  } finally {
    abort.abort();
    await close();
  }
});
