import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { handle } from './core.mjs';
import worker from './worker.mjs';

const env = { HACK_FINAL: 'final-de-prueba' };
const call = (path, vars = env) => handle(new URL(path, 'http://localhost'), vars);
const encode = (value) => Buffer.from(value).toString('base64');
const panel = (pase) => call(`/api/hack/panel?pase=${encodeURIComponent(pase)}`);

test('pase: entrega un pase de invitado sin firma', () => {
  const { status, body } = call('/api/hack/pase');
  assert.equal(status, 200);
  assert.deepEqual(JSON.parse(atob(body.pase)), { usuario: 'invitado', admin: false });
});

test('panel: el pase de invitado no entra', () => {
  const result = panel(call('/api/hack/pase').body.pase);
  assert.equal(result.status, 403);
  assert.equal(typeof result.body.error, 'string');
  assert.equal(result.body.clave, undefined);
});

test('panel: un pase manipulado con admin true da la clave', () => {
  const result = panel(encode('{"usuario":"invitado","admin":true}'));
  assert.equal(result.status, 200);
  assert.match(result.body.clave, /^SALON\{[^{}]+\}$/);
});

test('panel: admite el "+" del Base64 aunque llegue sin codificar', () => {
  const pase = encode('{"admin":true,"x":">>>"}');
  assert.ok(pase.includes('+'));
  assert.equal(call(`/api/hack/panel?pase=${pase}`).status, 200);
});

test('panel: rechaza pases ilegibles, ausentes, enormes o sin admin booleano', () => {
  const bad = [
    '',
    '%%%',
    'no-es-base64!',
    encode('no es json'),
    encode('null'),
    encode('true'),
    encode('[true]'),
    encode('{"admin":"true"}'),
    encode('{"admin":1}'),
    encode('{"__proto__":{"admin":true}}'),
    encode(`{"admin":true,"relleno":"${'a'.repeat(2000)}"}`),
  ];
  for (const pase of bad) assert.equal(panel(pase).status, 403, pase.slice(0, 40));
  assert.equal(call('/api/hack/panel').status, 403);
});

test('documentos: la lista solo enseña los ids 1, 2 y 3', () => {
  const { status, body } = call('/api/hack/caja/documentos');
  assert.equal(status, 200);
  assert.deepEqual(
    body.documentos.map((doc) => doc.id),
    [1, 2, 3],
  );
  for (const doc of body.documentos) {
    assert.equal(typeof doc.titulo, 'string');
    const read = call(`/api/hack/caja/documentos?id=${doc.id}`);
    assert.equal(read.status, 200);
    assert.ok(read.body.texto.length > 0);
  }
});

test('documentos: el 0 se puede leer y explica la combinación sin revelarla', () => {
  const { status, body } = call('/api/hack/caja/documentos?id=0');
  assert.equal(status, 200);
  assert.match(body.texto, /combinación/i);
  assert.doesNotMatch(body.texto, /73212/);
});

test('documentos: id inexistente o basura da 404', () => {
  const ids = ['', '4', '-1', '00', '1.0', ' 1', 'abc', '__proto__', 'constructor', 'toString'];
  for (const id of [...ids, '9'.repeat(5000)]) {
    const result = call(`/api/hack/caja/documentos?id=${encodeURIComponent(id)}`);
    assert.equal(result.status, 404, id.slice(0, 20));
    assert.equal(typeof result.body.error, 'string');
  }
});

test('abrir: la combinación que sale de los documentos da la clave final', () => {
  const text = (id) => call(`/api/hack/caja/documentos?id=${id}`).body.texto;
  const palancas = text(1).match(/(\d+) palancas/)[1];
  const botones = text(1).match(/(\d+) botones/)[1];
  const precio = text(2).match(/cuesta (\d+) fichas/)[1];
  const cafes = text(2).match(/tomado (\d+) cafés/)[1];
  const puesto = text(3).match(/(\d+)\.º Morry/)[1];
  const code = `${palancas}${precio}${puesto}${precio * cafes}`;
  assert.equal(code, '73212');
  assert.ok(botones);
  assert.deepEqual(call(`/api/hack/caja/abrir?codigo=${code}`), {
    status: 200,
    body: { final: 'final-de-prueba' },
  });
});

test('abrir: un código erróneo, ausente o enorme da 403', () => {
  for (const query of ['', '?codigo=', '?codigo=00000', `?codigo=${'7'.repeat(5000)}`]) {
    const result = call(`/api/hack/caja/abrir${query}`);
    assert.equal(result.status, 403);
    assert.equal(result.body.final, undefined);
  }
});

test('abrir: sin HACK_FINAL responde 503', () => {
  for (const vars of [{}, { HACK_FINAL: '' }, undefined]) {
    const url = new URL('http://localhost/api/hack/caja/abrir?codigo=73212');
    assert.equal(handle(url, vars).status, 503);
  }
});

test('rutas desconocidas dan 404', () => {
  for (const path of ['/', '/api/hack', '/api/hack/', '/api/hack/pase/', '/api/hack/toString']) {
    const result = call(path);
    assert.equal(result.status, 404, path);
    assert.equal(typeof result.body.error, 'string');
  }
});

const request = (origin, { method = 'GET', path = '/api/hack/pase', vars = env } = {}) =>
  worker.fetch(
    new Request(`https://hack.example.workers.dev${path}`, {
      method,
      headers: origin ? { Origin: origin } : {},
    }),
    vars,
  );

test('worker: responde JSON y pone CORS solo a los orígenes permitidos', async () => {
  const vars = { ...env, ORIGINS: 'https://uno.up.railway.app, https://dos.example' };
  const allowed = [
    'https://f3r4lonso.github.io',
    'https://sorrymyaididit.com',
    'https://www.sorrymyaididit.com',
    'https://uno.up.railway.app',
    'https://dos.example',
  ];
  for (const origin of allowed) {
    const response = await request(origin, { vars });
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.equal(response.headers.get('vary'), 'Origin');
  }
  for (const origin of [
    'https://evil.example',
    'http://f3r4lonso.github.io',
    'https://f3r4lonso.github.io.evil.example',
    'null',
    undefined,
  ]) {
    const response = await request(origin, { vars });
    assert.equal(response.headers.get('access-control-allow-origin'), null, String(origin));
  }
  const response = await request(undefined);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(typeof (await response.json()).pase, 'string');
});

test('worker: solo GET', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD']) {
    const response = await request('https://sorrymyaididit.com', { method });
    assert.equal(response.status, 405, method);
    assert.equal(response.headers.get('allow'), 'GET');
  }
});

test('worker: conserva los códigos de error del núcleo', async () => {
  assert.equal((await request(undefined, { path: '/nada' })).status, 404);
  const closed = await request(undefined, {
    path: '/api/hack/caja/abrir?codigo=73212',
    vars: {},
  });
  assert.equal(closed.status, 503);
  assert.equal(typeof (await closed.json()).error, 'string');
});

test('wrangler.toml no contiene la clave final', async () => {
  const toml = await readFile(new URL('./wrangler.toml', import.meta.url), 'utf8');
  assert.doesNotMatch(toml, /^\s*HACK_FINAL\s*=/m);
});
