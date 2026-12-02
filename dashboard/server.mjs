// Dashboard del equipo de agentes: puente HTTP/SSE entre el navegador y el servicio de OpenCode.
//
// Seguridad: este servidor da control total sobre los agentes (que pueden ejecutar comandos),
// así que solo escucha en 127.0.0.1 y rechaza peticiones con Host u Origin ajenos
// (protección contra DNS rebinding y CSRF desde otras webs).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, extname, sep } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(here, 'public');
const MAX_BODY = 64 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const rows = (out) => (Array.isArray(out) ? out : (out?.data ?? []));

export function makeDashboardServer({ client, root, port }) {
  const location = { directory: root };
  const sessionIds = new Set(); // sesiones de ESTE proyecto: filtra eventos de otros proyectos
  const listeners = new Set();
  let closed = false;
  let abort = new AbortController();

  async function refreshSessions() {
    const list = rows(await client.session.list({ location }));
    for (const s of list) sessionIds.add(s.id);
    return list;
  }

  function broadcast(event) {
    const line = `data: ${JSON.stringify(event)}\n\n`;
    for (const res of listeners) res.write(line);
  }

  // Una única suscripción al servicio, repartida a todos los navegadores abiertos.
  // Las suscripciones no se reconectan solas, así que se reintenta con espera.
  async function pump() {
    let wait = 500;
    while (!closed) {
      try {
        await refreshSessions().catch(() => {});
        for await (const event of client.event.subscribe(undefined, { signal: abort.signal })) {
          wait = 500;
          const data = event.data ?? {};
          if (event.type === 'session.created' && same(data.location?.directory ?? '', root)) {
            sessionIds.add(data.sessionID);
          }
          const mine = data.sessionID && sessionIds.has(data.sessionID);
          if (
            event.type === 'server.connected' ||
            (mine && /^(session|permission)\./.test(event.type))
          ) {
            broadcast(event);
          }
        }
      } catch {
        if (closed) return;
      }
      if (closed) return;
      broadcast({ type: 'dashboard.reconnecting' });
      await new Promise((r) => setTimeout(r, wait));
      wait = Math.min(wait * 2, 8000);
    }
  }

  async function body(req) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) throw new HttpError(413, 'Cuerpo demasiado grande.');
      chunks.push(chunk);
    }
    if (!chunks.length) return {};
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new HttpError(400, 'JSON inválido.');
    }
  }

  const reply = (res, status, payload) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(payload));
  };

  const needText = (v, max = 20000) => {
    if (typeof v !== 'string' || !v.trim() || v.length > max)
      throw new HttpError(422, 'Texto inválido.');
    return v;
  };
  const needId = (v) => {
    if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{3,80}$/.test(v))
      throw new HttpError(422, 'Identificador inválido.');
    return v;
  };

  async function api(req, res, path) {
    const m = (re) => path.match(re);
    if (req.method === 'GET' && path === '/api/agents') {
      const list = rows(await client.agent.list({ location })).filter((a) => !a.hidden);
      return reply(res, 200, {
        agents: list.map(({ id, name, description, mode, color }) => ({
          id,
          name,
          description,
          mode,
          color,
        })),
      });
    }
    if (req.method === 'GET' && path === '/api/sessions') {
      const list = await refreshSessions();
      return reply(res, 200, {
        sessions: list.map((s) => ({
          id: s.id,
          parentID: s.parentID ?? null,
          agent: s.agent ?? null,
          title: s.title ?? null,
          outcome: s.outcome ?? null,
          cost: s.cost ?? 0,
          time: s.time,
          busy: Boolean(s.time?.busy && (!s.time?.idle || s.time.busy > s.time.idle)),
        })),
      });
    }
    if (req.method === 'POST' && path === '/api/sessions') {
      const data = await body(req);
      const agent = data.agent == null ? undefined : needId(data.agent);
      const session = await client.session.create({
        agent,
        title: data.title ? String(data.title).slice(0, 120) : undefined,
        location,
      });
      sessionIds.add(session.id);
      return reply(res, 201, { id: session.id });
    }
    let hit;
    if ((hit = m(/^\/api\/sessions\/([^/]+)\/(prompt|interrupt|messages)$/))) {
      const sessionID = needId(hit[1]);
      if (!sessionIds.has(sessionID)) throw new HttpError(404, 'Sesión desconocida.');
      if (hit[2] === 'messages' && req.method === 'GET') {
        const out = await client.message.list({ sessionID, order: 'asc', limit: 200 });
        return reply(res, 200, { messages: rows(out) });
      }
      if (hit[2] === 'prompt' && req.method === 'POST') {
        const data = await body(req);
        await client.session.prompt({ sessionID, text: needText(data.text) });
        return reply(res, 202, { ok: true });
      }
      if (hit[2] === 'interrupt' && req.method === 'POST') {
        await client.session.interrupt({ sessionID });
        return reply(res, 200, { ok: true });
      }
    }
    if (req.method === 'GET' && path === '/api/permissions') {
      const out = await client.permission.request.list({ location });
      const pending = rows(out).filter((p) => sessionIds.has(p.sessionID));
      return reply(res, 200, { permissions: pending });
    }
    if ((hit = m(/^\/api\/permissions\/([^/]+)\/([^/]+)$/)) && req.method === 'POST') {
      const sessionID = needId(hit[1]);
      const requestID = needId(hit[2]);
      if (!sessionIds.has(sessionID)) throw new HttpError(404, 'Sesión desconocida.');
      const data = await body(req);
      if (!['once', 'always', 'reject'].includes(data.decision))
        throw new HttpError(422, 'Decisión inválida.');
      await client.permission.reply({ sessionID, requestID, decision: data.decision });
      return reply(res, 200, { ok: true });
    }
    throw new HttpError(404, 'Ruta no encontrada.');
  }

  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
    );
    try {
      const actual = server.address()?.port ?? port;
      const host = req.headers.host ?? '';
      if (!same(host, `127.0.0.1:${actual}`) && !same(host, `localhost:${actual}`)) {
        throw new HttpError(403, 'Host no permitido.');
      }
      const origin = req.headers.origin;
      if (origin && !same(origin, `http://${host}`))
        throw new HttpError(403, 'Origen no permitido.');
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

      if (path === '/api/events' && req.method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive',
        });
        res.write(': conectado\n\n');
        listeners.add(res);
        const beat = setInterval(() => res.write(': latido\n\n'), 20000);
        req.on('close', () => {
          clearInterval(beat);
          listeners.delete(res);
        });
        return;
      }
      if (path.startsWith('/api/')) return await api(req, res, path);
      if (req.method !== 'GET' && req.method !== 'HEAD')
        throw new HttpError(405, 'Método no permitido.');

      const name = path === '/' ? '/index.html' : path;
      const file = resolve(publicDir, `.${name}`);
      const type = TYPES[extname(file)];
      if (!type || !file.startsWith(publicDir + sep)) throw new HttpError(404, 'No encontrado.');
      const content = await readFile(file).catch(() => null);
      if (!content) throw new HttpError(404, 'No encontrado.');
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      if (error instanceof HttpError) return reply(res, error.status, { error: error.message });
      if (error instanceof URIError) return reply(res, 400, { error: 'Dirección inválida.' });
      console.error(error);
      reply(res, 502, { error: 'El servicio de OpenCode no pudo completar la operación.' });
    }
  });

  server.on('listening', () => void pump());
  server.on('close', () => {
    closed = true;
    abort.abort();
    for (const res of listeners) res.end();
  });
  return server;
}

async function connectReal() {
  const { OpenCode } = await import('@opencode/client');
  const { Service } = await import('@opencode/client/service');
  const endpoint = await Service.ensure();
  return OpenCode.make({ baseUrl: endpoint.url, headers: Service.headers(endpoint) });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(here, '..');
  const port = Number(process.env.DASHBOARD_PORT || 4200);
  const client = await connectReal();
  const server = makeDashboardServer({ client, root, port });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Dashboard de agentes en http://127.0.0.1:${port}`);
  });
}
