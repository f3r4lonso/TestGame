// Cliente OpenCode simulado en memoria: mismas llamadas que usa server.mjs, con un guion fijo.
// Sirve para probar el dashboard (node --test y Playwright) sin servicio ni modelo reales.
const AGENTS = [
  {
    id: 'game-lead',
    name: 'game-lead',
    mode: 'primary',
    color: '#f59e0b',
    description: 'Líder del equipo.',
  },
  {
    id: 'game-designer',
    name: 'game-designer',
    mode: 'subagent',
    color: '#a855f7',
    description: 'Mecánicas y balance.',
  },
  {
    id: 'qa-tester',
    name: 'qa-tester',
    mode: 'subagent',
    color: '#ef4444',
    description: 'Pruebas y bugs.',
  },
  { id: 'compaction', name: 'compaction', mode: 'primary', hidden: true, description: 'interno' },
];

export function makeFakeClient({ delay = 40 } = {}) {
  let n = 0;
  const sessions = new Map();
  const messages = new Map();
  const subscribers = new Set();
  const waiting = new Map();
  const pending = [];
  const id = (p) => `${p}_${String(++n).padStart(4, '0')}`;
  const pause = (ms = delay) => new Promise((r) => setTimeout(r, ms));

  const emit = (type, data) => {
    const event = { id: id('evt'), created: Date.now(), type, data };
    for (const push of subscribers) push(event);
  };

  function create({ agent, title, parentID } = {}) {
    const s = {
      id: id('ses'),
      parentID,
      agent: agent ?? 'game-lead',
      title: title ?? 'Sesión nueva',
      cost: 0,
      tokens: {},
      time: { created: Date.now(), updated: Date.now() },
    };
    sessions.set(s.id, s);
    messages.set(s.id, []);
    emit('session.created', {
      sessionID: s.id,
      location: { directory: fake.root },
      parentID,
      agent: s.agent,
      title: s.title,
    });
    return s;
  }

  function setBusy(s, busy) {
    if (busy) s.time.busy = Date.now();
    else s.time.idle = Date.now() + 1;
    s.time.updated = Date.now();
  }

  async function say(s, text) {
    const mid = id('msg');
    for (const word of text.split(/(?<= )/)) {
      emit('session.text.delta', {
        sessionID: s.id,
        assistantMessageID: mid,
        ordinal: 0,
        delta: word,
      });
      await pause(10);
    }
    messages.get(s.id).push({
      id: mid,
      type: 'assistant',
      agent: s.agent,
      content: [{ type: 'text', text }],
      time: {},
    });
  }

  async function tool(s, name, input, ok = true) {
    const tid = id('tool');
    const mid = id('msg');
    emit('session.tool.input.started', { sessionID: s.id, assistantMessageID: mid, id: tid, name });
    emit('session.tool.called', {
      sessionID: s.id,
      assistantMessageID: mid,
      id: tid,
      input,
      executed: true,
    });
    await pause();
    messages.get(s.id).push({
      id: mid,
      type: 'assistant',
      agent: s.agent,
      time: {},
      content: [
        { type: 'tool', id: tid, name, state: { status: ok ? 'completed' : 'error', input } },
      ],
    });
    if (ok)
      emit('session.tool.success', {
        sessionID: s.id,
        assistantMessageID: mid,
        id: tid,
        content: [],
      });
    else
      emit('session.tool.failed', {
        sessionID: s.id,
        assistantMessageID: mid,
        id: tid,
        error: { message: 'falló' },
      });
  }

  async function script(s, text) {
    setBusy(s, true);
    emit('session.execution.started', { sessionID: s.id });
    await pause();
    if (/\bfall(a|ar)\b/i.test(text)) {
      setBusy(s, false);
      emit('session.execution.failed', {
        sessionID: s.id,
        error: { message: 'El modelo no respondió.' },
      });
      return;
    }
    await tool(s, 'read', { filePath: 'AGENTS.md' });
    if (s.agent === 'game-lead') {
      const kid = create({ agent: 'game-designer', title: 'Diseñar mecánicas', parentID: s.id });
      setBusy(kid, true);
      emit('session.execution.started', { sessionID: kid.id });
      await tool(kid, 'write', { filePath: 'docs/design/pong.md' });
      await say(kid, 'Especificación lista.');
      setBusy(kid, false);
      emit('session.execution.succeeded', { sessionID: kid.id });
      if (/permiso|push/i.test(text)) {
        const req = {
          id: id('perm'),
          sessionID: s.id,
          action: 'shell',
          resources: ['git push origin main'],
        };
        pending.push(req);
        emit('permission.asked', req);
        const decision = await new Promise((resolve) => waiting.set(req.id, resolve));
        await say(s, decision === 'reject' ? 'Entendido, no hago push.' : 'Push realizado.');
        setBusy(s, false);
        emit('session.execution.succeeded', { sessionID: s.id });
        return;
      }
    }
    await say(s, `Hecho: ${text}`);
    setBusy(s, false);
    emit('session.execution.succeeded', { sessionID: s.id });
  }

  const fake = {
    root: '',
    session: {
      async list() {
        return { data: [...sessions.values()] };
      },
      async create(input) {
        return create(input);
      },
      async prompt({ sessionID, text }) {
        const s = sessions.get(sessionID);
        if (!s) throw new Error('sesión inexistente');
        messages.get(sessionID).push({ id: id('msg'), type: 'user', text, time: {} });
        if (s.title === 'Sesión nueva') s.title = text.slice(0, 40);
        emit('session.inbox.delivered', { sessionID });
        script(s, text).catch(() => {});
      },
      async interrupt({ sessionID }) {
        const s = sessions.get(sessionID);
        setBusy(s, false);
        emit('session.execution.interrupted', { sessionID });
        return {};
      },
    },
    message: {
      async list({ sessionID }) {
        return { data: messages.get(sessionID) ?? [], cursor: {} };
      },
    },
    agent: {
      async list() {
        return { data: AGENTS };
      },
    },
    permission: {
      request: {
        async list() {
          return { data: [...pending] };
        },
      },
      async reply({ requestID, decision, sessionID }) {
        const i = pending.findIndex((p) => p.id === requestID);
        if (i >= 0) pending.splice(i, 1);
        waiting.get(requestID)?.(decision);
        emit('permission.replied', { id: requestID, sessionID });
      },
    },
    event: {
      async *subscribe(_input, { signal } = {}) {
        const queue = [];
        let wake;
        const push = (e) => {
          queue.push(e);
          wake?.();
        };
        subscribers.add(push);
        signal?.addEventListener('abort', () => wake?.());
        try {
          yield { type: 'server.connected', data: {} };
          while (!signal?.aborted) {
            if (!queue.length) await new Promise((r) => (wake = r));
            while (queue.length) yield queue.shift();
          }
        } finally {
          subscribers.delete(push);
        }
      },
    },
  };
  return fake;
}
