// Interfaz del dashboard. Todo texto de agentes se inserta con textContent (nunca innerHTML).
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const state = {
  agents: [],
  sessions: new Map(),
  selected: null,
  ownPending: 0, // mensajes enviados desde aquí aún no confirmados por el servicio
  toolNames: new Map(), // id de herramienta -> nombre
  bubbles: new Map(), // assistantMessageID -> elemento (solo la sesión abierta)
  tools: new Map(), // id de herramienta -> elemento
};

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

const agentOf = (id) => state.agents.find((a) => a.id === id);
const colorOf = (id) => agentOf(id)?.color || '#f59e0b';
const sessionAgent = (sid) => state.sessions.get(sid)?.agent || 'agente';
const clock = (t = Date.now()) =>
  new Date(t).toLocaleTimeString('es', { hour12: false }).slice(0, 8);
const short = (s, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function toolSummary(name, input = {}) {
  const hint =
    input.command ??
    input.filePath ??
    input.path ??
    input.pattern ??
    input.description ??
    input.url ??
    input.prompt ??
    '';
  return `${name}${hint ? ` ${short(String(hint), 80)}` : ''}`;
}

/* ---------- Equipo y sesiones ---------- */
function renderTeam() {
  const list = $('team');
  list.replaceChildren();
  const busyAgents = new Set(
    [...state.sessions.values()].filter((s) => s.busy).map((s) => s.agent),
  );
  for (const agent of state.agents) {
    const li = el('li');
    li.style.setProperty('--agent', agent.color || '#f59e0b');
    li.dataset.busy = String(busyAgents.has(agent.id));
    li.append(
      el('span', 'dot'),
      el('b', null, agent.id),
      el('small', null, short(agent.description || '', 70)),
    );
    list.append(li);
  }
}

function renderSessions() {
  const list = $('sessions');
  list.replaceChildren();
  const all = [...state.sessions.values()].sort((a, b) => b.time.updated - a.time.updated);
  const roots = all.filter((s) => !s.parentID || !state.sessions.has(s.parentID));
  const add = (s, child) => {
    const li = el('li', child ? 'child' : '');
    const btn = el('button');
    btn.type = 'button';
    btn.style.setProperty('--agent', colorOf(s.agent));
    if (s.id === state.selected) btn.setAttribute('aria-current', 'true');
    const dot = el('span', 'dot');
    dot.style.background = s.busy ? colorOf(s.agent) : '';
    btn.append(
      dot,
      el('span', 'name', s.title || 'Sesión sin título'),
      el('span', 'who', s.agent || ''),
    );
    btn.addEventListener('click', () => selectSession(s.id));
    li.append(btn);
    list.append(li);
    for (const kid of all.filter((k) => k.parentID === s.id)) add(kid, true);
  };
  for (const s of roots) add(s, false);
}

async function loadSessions() {
  const { sessions } = await api('/api/sessions');
  state.sessions = new Map(sessions.map((s) => [s.id, s]));
  renderTeam();
  renderSessions();
  updateHead();
}

let refreshTimer = 0;
function refreshSoon() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => loadSessions().catch(() => {}), 250);
}

/* ---------- Conversación ---------- */
function updateHead() {
  const s = state.sessions.get(state.selected);
  $('chat-title').textContent = s ? s.title || 'Sesión sin título' : 'Elige o crea una sesión';
  $('chat-agent').textContent = s?.agent ? `@${s.agent}` : '';
  $('chat-head').style.setProperty('--agent', colorOf(s?.agent));
  const busy = Boolean(s?.busy);
  $('chat-state').dataset.state = busy ? 'busy' : 'idle';
  $('chat-state').textContent = s ? (busy ? 'trabajando' : 'en reposo') : '';
  $('stop').hidden = !busy;
}

function scrollDown() {
  const log = $('log');
  log.scrollTop = log.scrollHeight;
}

function setToolState(node, status) {
  node.dataset.status = status;
}

function renderMessage(msg) {
  const log = $('log');
  if (msg.type === 'user') {
    log.append(el('div', 'msg user', msg.text));
  } else if (msg.type === 'assistant') {
    for (const part of msg.content ?? []) {
      if (part.type === 'text' && part.text) {
        const bubble = el('div', 'msg assistant', part.text);
        bubble.style.setProperty('--agent', colorOf(msg.agent));
        log.append(bubble);
      } else if (part.type === 'reasoning' && part.text) {
        const d = el('details', 'think');
        d.append(el('summary', null, 'Razonamiento'), el('pre', null, part.text));
        log.append(d);
      } else if (part.type === 'tool') {
        const name = el('div', 'tool', toolSummary(part.name, part.state?.input));
        setToolState(
          name,
          part.state?.status === 'completed'
            ? 'done'
            : part.state?.status === 'error'
              ? 'fail'
              : 'run',
        );
        state.tools.set(part.id, name);
        log.append(name);
      }
    }
  }
}

async function selectSession(id) {
  state.selected = id;
  state.bubbles.clear();
  state.tools.clear();
  const log = $('log');
  log.replaceChildren();
  renderSessions();
  updateHead();
  const picker = $('agent-pick');
  const agent = state.sessions.get(id)?.agent;
  if (agent && [...picker.options].some((o) => o.value === agent)) picker.value = agent;
  try {
    const { messages } = await api(`/api/sessions/${id}/messages`);
    if (state.selected !== id) return;
    for (const m of messages) renderMessage(m);
    if (!messages.length) log.append(el('p', 'empty', 'Sesión vacía. Escribe el primer mensaje.'));
    scrollDown();
  } catch (error) {
    log.append(el('div', 'msg error', error.message));
  }
}

function clearEmpty() {
  $('log').querySelector('.empty')?.remove();
}

/* ---------- Actividad ---------- */
function pushActivity(sid, text, kind = '') {
  const list = $('activity');
  const li = el('li');
  const who = el('span', 'a', `@${sessionAgent(sid)} `);
  who.style.setProperty('--agent', colorOf(sessionAgent(sid)));
  who.style.color = colorOf(sessionAgent(sid));
  const line = el('span', kind, text);
  const body = el('span');
  body.append(who, line);
  li.append(el('time', null, clock()), body);
  list.append(li);
  while (list.children.length > 300) list.firstChild.remove();
  list.scrollTop = list.scrollHeight;
}

/* ---------- Permisos ---------- */
function renderPerm(p) {
  if ($('perms').querySelector(`[data-id="${p.id}"]`)) return;
  const li = el('li');
  li.dataset.id = p.id;
  const what = el(
    'code',
    null,
    `@${sessionAgent(p.sessionID)} quiere: ${p.action} ${(p.resources || []).join(', ')}`,
  );
  const btns = el('div', 'btns');
  for (const [label, decision, cls] of [
    ['Permitir', 'once', ''],
    ['Siempre', 'always', ''],
    ['Rechazar', 'reject', 'no'],
  ]) {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await api(`/api/permissions/${p.sessionID}/${p.id}`, {
          method: 'POST',
          body: JSON.stringify({ decision }),
        });
        li.remove();
        syncPermBox();
      } catch (error) {
        b.disabled = false;
        pushActivity(p.sessionID, error.message, 'bad');
      }
    });
    btns.append(b);
  }
  li.append(what, btns);
  $('perms').append(li);
  syncPermBox();
}
function syncPermBox() {
  $('perm-box').hidden = $('perms').children.length === 0;
}

/* ---------- Eventos en vivo ---------- */
function onEvent(event) {
  const d = event.data ?? {};
  const sid = d.sessionID;
  const mine = sid && sid === state.selected;
  switch (event.type) {
    case 'session.created':
      // Los eventos del subagente llegan antes de refrescar la lista: se registra ya.
      if (sid && !state.sessions.has(sid)) {
        const now = Date.now();
        state.sessions.set(sid, {
          id: sid,
          parentID: d.parentID ?? null,
          agent: d.agent ?? null,
          title: d.title ?? null,
          busy: false,
          time: { created: now, updated: now },
        });
        renderTeam();
        renderSessions();
      }
      refreshSoon();
      break;
    case 'session.renamed':
    case 'session.agent.selected':
    case 'session.usage.updated':
      refreshSoon();
      break;
    case 'session.execution.started':
      pushActivity(sid, 'empieza a trabajar');
      refreshSoon();
      break;
    case 'session.execution.succeeded':
      pushActivity(sid, 'terminó', 'ok');
      refreshSoon();
      if (mine) refreshMessagesSoon(); // sincronización final con el historial real
      break;
    case 'session.execution.failed':
      pushActivity(sid, `falló: ${d.error?.message ?? 'error'}`, 'bad');
      if (mine) $('log').append(el('div', 'msg error', d.error?.message ?? 'La ejecución falló.'));
      refreshSoon();
      break;
    case 'session.execution.interrupted':
      pushActivity(sid, 'fue detenido', 'bad');
      refreshSoon();
      break;
    case 'session.inbox.delivered':
      // Mensajes propios ya se pintaron al enviar; repintar borraría lo que se escribe en directo.
      // Solo se sincroniza si el mensaje vino de otro cliente (por ejemplo, el TUI).
      if (state.ownPending > 0) state.ownPending -= 1;
      else if (mine) refreshMessagesSoon();
      break;
    case 'session.tool.input.started':
      if (d.id && d.name) state.toolNames.set(d.id, d.name);
      break;
    case 'session.tool.called': {
      const name = state.toolNames.get(d.id) ?? d.name ?? 'herramienta';
      const text = toolSummary(name, d.input);
      pushActivity(sid, text);
      if (mine) {
        clearEmpty();
        const node = el('div', 'tool', text);
        setToolState(node, 'run');
        state.tools.set(d.id, node);
        $('log').append(node);
        scrollDown();
      }
      break;
    }
    case 'session.tool.success':
      if (mine && state.tools.has(d.id)) setToolState(state.tools.get(d.id), 'done');
      break;
    case 'session.tool.failed':
      pushActivity(sid, `herramienta falló: ${d.error?.message ?? ''}`, 'bad');
      if (mine && state.tools.has(d.id)) setToolState(state.tools.get(d.id), 'fail');
      break;
    case 'session.text.delta':
      if (mine) {
        clearEmpty();
        let bubble = state.bubbles.get(d.assistantMessageID + ':' + d.ordinal);
        if (!bubble) {
          bubble = el('div', 'msg assistant', '');
          bubble.style.setProperty('--agent', colorOf(sessionAgent(sid)));
          state.bubbles.set(d.assistantMessageID + ':' + d.ordinal, bubble);
          $('log').append(bubble);
        }
        bubble.textContent += d.delta;
        scrollDown();
      }
      break;
    case 'permission.asked':
      pushActivity(sid, `pide permiso: ${d.action}`, 'bad');
      renderPerm({ id: d.id, sessionID: sid, action: d.action, resources: d.resources });
      break;
    case 'permission.replied':
      $('perms')
        .querySelector(`[data-id="${d.id ?? d.requestID}"]`)
        ?.remove();
      syncPermBox();
      break;
    default:
  }
}

let msgTimer = 0;
function refreshMessagesSoon() {
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => {
    if (state.selected) selectSession(state.selected);
  }, 150);
}

function connect() {
  const source = new EventSource('/api/events');
  const conn = $('conn');
  source.onopen = () => {
    conn.dataset.state = 'ok';
    conn.textContent = 'conectado';
    loadSessions().catch(() => {});
    loadPermissions().catch(() => {});
  };
  source.onmessage = (m) => {
    try {
      const event = JSON.parse(m.data);
      if (event.type === 'dashboard.reconnecting') {
        conn.dataset.state = 'bad';
        conn.textContent = 'reconectando con OpenCode…';
      } else onEvent(event);
    } catch {
      /* evento ilegible: se ignora */
    }
  };
  source.onerror = () => {
    conn.dataset.state = 'bad';
    conn.textContent = 'sin conexión (reintentando)';
  };
}

async function loadPermissions() {
  const { permissions } = await api('/api/permissions');
  for (const p of permissions) renderPerm(p);
}

/* ---------- Acciones ---------- */
async function newSession(agent) {
  const { id } = await api('/api/sessions', { method: 'POST', body: JSON.stringify({ agent }) });
  await loadSessions();
  await selectSession(id);
  return id;
}

async function send(text) {
  const agent = $('agent-pick').value;
  const current = state.sessions.get(state.selected);
  // Si cambias de agente, se abre una sesión nueva: cada sesión pertenece a un solo agente.
  const id = state.selected && current?.agent === agent ? state.selected : await newSession(agent);
  clearEmpty();
  const mine = el('div', 'msg user', text);
  $('log').append(mine);
  scrollDown();
  state.ownPending += 1;
  try {
    await api(`/api/sessions/${id}/prompt`, { method: 'POST', body: JSON.stringify({ text }) });
  } catch (error) {
    state.ownPending = Math.max(0, state.ownPending - 1);
    throw error;
  }
  refreshSoon();
}

$('composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const box = $('prompt');
  const text = box.value.trim();
  if (!text) return;
  $('send').disabled = true;
  try {
    await send(text);
    box.value = '';
  } catch (error) {
    $('log').append(el('div', 'msg error', error.message));
  } finally {
    $('send').disabled = false;
    box.focus();
  }
});
$('prompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('composer').requestSubmit();
  }
});
$('stop').addEventListener('click', async () => {
  if (state.selected)
    await api(`/api/sessions/${state.selected}/interrupt`, { method: 'POST' }).catch(() => {});
});
$('new-session').addEventListener('click', () => {
  state.selected = null;
  $('log').replaceChildren(el('p', 'empty', 'Nueva conversación: elige agente y escribe.'));
  renderSessions();
  updateHead();
  $('prompt').focus();
});
$('clear-feed').addEventListener('click', () => $('activity').replaceChildren());

async function init() {
  try {
    const { agents } = await api('/api/agents');
    // game-lead primero: es la puerta de entrada del equipo
    state.agents = agents.sort(
      (a, b) => (b.id === 'game-lead') - (a.id === 'game-lead') || a.id.localeCompare(b.id),
    );
    const picker = $('agent-pick');
    for (const a of state.agents) picker.append(new Option(a.id, a.id));
    picker.value = state.agents.some((a) => a.id === 'game-lead')
      ? 'game-lead'
      : (state.agents[0]?.id ?? '');
    renderTeam();
    await loadSessions();
  } catch (error) {
    $('conn').dataset.state = 'bad';
    $('conn').textContent = error.message;
  }
  connect();
}
init();
