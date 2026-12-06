// Senda Eterna 3D: bucle de paso fijo, entrada e interfaz DOM sobre la simulación pura.
import {
  createRun,
  tick,
  applyAction,
  validCells,
  heroStats,
  drainEvents,
  CARDS,
  SLOTS,
  BACKPACK_MAX,
} from './sim/index.js';
import { createClock } from './clock.js';
import { createRenderer } from './render3d.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Semilla (la fija solo se admite en local, para las pruebas) ----
function pickSeed() {
  const local = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(location.hostname);
  if (local) {
    const raw = new URLSearchParams(location.search).get('seed');
    if (raw !== null && /^\d+$/.test(raw)) return { seed: Number(raw) >>> 0, fixed: true };
  }
  return { seed: crypto.getRandomValues(new Uint32Array(1))[0], fixed: false };
}
const seedInfo = pickSeed();

const CARD_ICONS = { montana: '⛰️', pradera: '🌼', bosque: '🌲', cementerio: '🪦', nido: '🕸️' };
const CARD_TYPE = { paisaje: 'Paisaje', camino: 'Camino' };
const SLOT_INFO = {
  arma: { name: 'Arma', icon: '⚔️' },
  escudo: { name: 'Escudo', icon: '🛡️' },
  casco: { name: 'Casco', icon: '🪖' },
  armadura: { name: 'Armadura', icon: '🥋' },
  guantes: { name: 'Guantes', icon: '🧤' },
  botas: { name: 'Botas', icon: '👢' },
  anillo: { name: 'Anillo', icon: '💍' },
  amuleto: { name: 'Amuleto', icon: '📿' },
};
const RARITY = { comun: 'Común', rara: 'Rara', epica: 'Épica' };
const STAT_LABEL = {
  damage: 'Daño',
  maxHp: 'Vida máx.',
  armor: 'Armadura',
  attackSpeed: 'Vel. de ataque',
  regen: 'Regeneración',
};

const fmt = (v, d = 1) => v.toLocaleString('es-ES', { maximumFractionDigits: d });
function fmtStat(stat, v, sign = true) {
  const s = sign && v > 0 ? '+' : '';
  if (stat === 'attackSpeed') return `${s}${fmt(v * 100, 0)} %`;
  if (stat === 'regen') return `${s}${fmt(v, 1)} /s`;
  return `${s}${fmt(v, 0)}`;
}

// ---- Estado ----
let state = createRun({ seed: seedInfo.seed });
let selected = null; // índice de la carta elegida en la mano
let selectedId = null; // id de esa carta (para seguirla si la mano se desplaza)
let cells = []; // casillas válidas de la carta elegida
let userPaused = false;
let lootOpen = false;
let lootNew = 0;
let endAt = 0; // marca de tiempo (ms) en que se enseña la pantalla final
let endShown = false;
let selItem = null; // { from: 'pack'|'equip', key }

let renderer = null;
try {
  renderer = createRenderer({ canvas, fxEl: $('fx'), reducedMotion: reduced });
} catch (err) {
  console.warn('WebGL no disponible', err);
  $('noGl').hidden = false;
}

const clock = createClock({ step: 0.05, maxTicks: 10 });
let alpha = 1;
let last = null;
let fpsEma = 60;

// ---- Utilidades de UI ----
let toastTimer = 0;
function toast(msg, warn = false, ms = 1900) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.toggle('warn', warn);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

const isPaused = () => userPaused || lootOpen || endShown || document.hidden || !renderer;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// ---- Mano ----
let handKey = '';
let freshFrom = -1;
function renderHand() {
  const key = state.hand.join(',') + '|' + selected;
  if (key === handKey) return;
  handKey = key;
  const root = $('hand');
  root.replaceChildren();
  if (!state.hand.length) {
    root.appendChild(el('div', 'hand-empty', 'Sin cartas: derrota criaturas para conseguir más.'));
  }
  state.hand.forEach((id, i) => {
    const def = CARDS[id];
    const b = el('button', 'card');
    b.type = 'button';
    b.dataset.card = id;
    b.dataset.i = String(i);
    b.setAttribute('aria-pressed', String(selected === i));
    b.setAttribute('aria-label', `${def.name}: ${def.text}`);
    b.append(el('span', 'ico', CARD_ICONS[id]), el('span', 'nm', def.name));
    if (freshFrom >= 0 && i >= freshFrom) b.classList.add('fresh');
    b.addEventListener('click', () => selectCard(selected === i ? null : i));
    root.appendChild(b);
  });
  freshFrom = -1;
  const eff = $('effect');
  eff.replaceChildren();
  if (selected !== null && state.hand[selected]) {
    const def = CARDS[state.hand[selected]];
    eff.append(
      el('b', '', `${def.name} (${CARD_TYPE[def.type]}): `),
      document.createTextNode(def.text),
    );
  } else {
    eff.textContent = state.hand.length ? 'Elige una carta y toca una casilla resaltada.' : '';
  }
  syncPadding();
}

function selectCard(i) {
  if (state.status !== 'running') return;
  selected = i !== null && state.hand[i] ? i : null;
  selectedId = selected !== null ? state.hand[selected] : null;
  refreshCells();
  renderHand();
}

function refreshCells() {
  cells = selected !== null ? validCells(state, selected) : [];
  renderer?.setHighlights(selected !== null ? cells : null);
}

function placeAt(cell) {
  const card = state.hand[selected];
  const res = applyAction(state, { type: 'place', card: selected, x: cell.x, y: cell.y });
  if (!res.ok) {
    toast('No se puede colocar ahí.', true);
    return;
  }
  toast(`${CARDS[card].name} colocada.`);
  selected = null;
  selectedId = null;
  refreshCells();
  renderHand();
}

function explainInvalid() {
  const def = CARDS[state.hand[selected]];
  toast(
    def.type === 'camino'
      ? 'Esa carta va en una casilla libre del camino (no la hoguera).'
      : 'Esa carta va en una casilla libre junto al camino.',
    true,
  );
}

// ---- Entrada sobre el mapa ----
canvas.addEventListener('pointermove', (e) => {
  if (!renderer || e.pointerType !== 'mouse' || selected === null || isPaused()) {
    renderer?.hover(null);
    return;
  }
  renderer.hover(e.clientX, e.clientY, cells);
});
canvas.addEventListener('pointerleave', () => renderer?.hover(null));
canvas.addEventListener('pointerup', (e) => {
  if (!renderer || selected === null || isPaused() || e.button > 0) return;
  const { cell } = renderer.pick(e.clientX, e.clientY, cells, e.pointerType !== 'mouse');
  if (cell) placeAt(cell);
  else explainInvalid();
});

// ---- Barra superior ----
let hudKey = '';
function updateHud() {
  const st = heroStats(state);
  const hp = Math.max(0, state.hero.hp);
  const key = [
    state.lap,
    state.day,
    state.stats.kills,
    Math.ceil(hp),
    st.maxHp,
    userPaused,
    lootNew,
  ].join('|');
  if (key === hudKey) return;
  hudKey = key;
  $('lap').textContent = String(state.lap);
  $('day').textContent = String(state.day);
  $('kills').textContent = String(state.stats.kills);
  const ratio = Math.max(0, Math.min(1, hp / st.maxHp));
  $('hpFill').style.width = `${ratio * 100}%`;
  $('hpFill').classList.toggle('low', ratio < 0.3);
  $('hpText').textContent = `${Math.ceil(hp)} / ${st.maxHp}`;
  const wrap = $('hpWrap');
  wrap.setAttribute('aria-valuemin', '0');
  wrap.setAttribute('aria-valuemax', String(st.maxHp));
  wrap.setAttribute('aria-valuenow', String(Math.ceil(hp)));
  $('pauseBtn').textContent = userPaused ? 'Seguir' : 'Pausa';
  $('pausedTag').hidden = !userPaused || lootOpen;
  const badge = $('lootBadge');
  badge.hidden = lootNew === 0;
  badge.textContent = String(lootNew);
}

// ---- Botín e inventario ----
function itemStat(item, stat) {
  const p = item?.props.find((q) => q.stat === stat);
  return p ? p.value : 0;
}

function slotButton(item, slotName, pressed) {
  const b = el('button', 'slot' + (item ? '' : ' empty'));
  b.type = 'button';
  if (item) b.dataset.rarity = item.rarity;
  b.setAttribute('aria-pressed', String(pressed));
  b.append(el('span', 'ico', SLOT_INFO[item ? item.slot : slotName].icon));
  b.append(el('span', 'sub', item ? item.name : SLOT_INFO[slotName].name));
  if (item) b.append(el('span', 'lv', `N${item.level}`));
  return b;
}

function renderLoot() {
  const eq = $('equipGrid');
  eq.replaceChildren();
  for (const slot of SLOTS) {
    const item = state.equipment[slot];
    const pressed = selItem?.from === 'equip' && selItem.key === slot;
    const b = slotButton(item, slot, pressed);
    b.setAttribute(
      'aria-label',
      item ? `${SLOT_INFO[slot].name}: ${item.name}` : `${SLOT_INFO[slot].name}: vacío`,
    );
    b.dataset.slot = slot;
    b.addEventListener('click', () => {
      selItem = item ? { from: 'equip', key: slot } : null;
      renderLoot();
    });
    eq.appendChild(b);
  }
  const pk = $('packGrid');
  pk.replaceChildren();
  $('packCount').textContent = `(${state.backpack.length}/${BACKPACK_MAX})`;
  for (let i = 0; i < BACKPACK_MAX; i++) {
    const item = state.backpack[i];
    if (!item) {
      const v = el('div', 'slot void');
      v.setAttribute('aria-hidden', 'true');
      pk.appendChild(v);
      continue;
    }
    const pressed = selItem?.from === 'pack' && selItem.key === i;
    const b = slotButton(item, item.slot, pressed);
    b.dataset.pack = String(i);
    b.setAttribute('aria-label', `${item.name}, ${RARITY[item.rarity]}, nivel ${item.level}`);
    b.addEventListener('click', () => {
      selItem = { from: 'pack', key: i };
      renderLoot();
    });
    pk.appendChild(b);
  }

  const st = heroStats(state);
  const hs = $('heroStats');
  hs.replaceChildren();
  const rows = [
    ['Vida', `${Math.ceil(state.hero.hp)} / ${st.maxHp}`],
    ['Daño', fmt(st.damage, 0)],
    ['Armadura', fmt(st.armor, 0)],
    ['Ataques por segundo', fmt(st.attacksPerSecond, 2)],
    ['Velocidad', `${fmt(st.moveSpeed, 1)} casillas/s`],
    ['Regeneración', `${fmt(st.regen, 1)} /s`],
  ];
  for (const [k, v] of rows) {
    const d = el('div');
    d.append(el('dt', '', k), el('dd', '', v));
    hs.appendChild(d);
  }
  renderDetail();
}

function renderDetail() {
  const box = $('detail');
  box.replaceChildren();
  delete box.dataset.rarity;
  let item = null;
  if (selItem)
    item = selItem.from === 'pack' ? state.backpack[selItem.key] : state.equipment[selItem.key];
  if (!item) {
    selItem = null;
    box.appendChild(el('p', 'muted', 'Toca un objeto para ver sus propiedades.'));
    return;
  }
  box.dataset.rarity = item.rarity;
  box.append(el('div', 'nm', item.name));
  box.append(
    el(
      'div',
      'meta',
      `${RARITY[item.rarity]} · Nivel ${item.level} · ${SLOT_INFO[item.slot].name}`,
    ),
  );
  const ul = el('ul');
  if (selItem.from === 'pack') {
    const cur = state.equipment[item.slot];
    const stats = [
      ...new Set([...item.props.map((p) => p.stat), ...(cur ? cur.props.map((p) => p.stat) : [])]),
    ];
    for (const stat of stats) {
      const nv = itemStat(item, stat);
      const ov = itemStat(cur, stat);
      const diff = nv - ov;
      const cls = diff > 1e-9 ? 'better' : diff < -1e-9 ? 'worse' : 'same';
      const li = el('li', cls);
      li.append(
        el('span', '', `${STAT_LABEL[stat]} ${fmtStat(stat, nv, nv > 0)}`),
        el(
          'span',
          '',
          cur
            ? `${diff > 1e-9 ? '▲' : diff < -1e-9 ? '▼' : '='} ${fmtStat(stat, diff)}`
            : '▲ nuevo',
        ),
      );
      ul.appendChild(li);
    }
    box.appendChild(ul);
    if (cur) box.appendChild(el('div', 'meta', `Equipado: ${cur.name}`));
    const act = el('div', 'actions');
    const b = el('button', 'btn btn-primary', 'Equipar');
    b.style.fontSize = '15px';
    b.style.minHeight = '44px';
    b.type = 'button';
    b.addEventListener('click', () => {
      const res = applyAction(state, { type: 'equip', item: selItem.key });
      selItem = null;
      if (!res.ok) toast('No se pudo equipar.', true);
      renderLoot();
    });
    act.appendChild(b);
    box.appendChild(act);
  } else {
    for (const p of item.props) {
      const li = el('li');
      li.append(el('span', '', STAT_LABEL[p.stat]), el('span', '', fmtStat(p.stat, p.value)));
      ul.appendChild(li);
    }
    box.appendChild(ul);
    const act = el('div', 'actions');
    const b = el('button', 'btn', 'Quitar');
    b.type = 'button';
    b.addEventListener('click', () => {
      applyAction(state, { type: 'unequip', slot: selItem.key });
      selItem = null;
      renderLoot();
    });
    act.appendChild(b);
    box.appendChild(act);
  }
}

function openLoot() {
  if (endShown) return;
  lootOpen = true;
  lootNew = 0;
  selItem = null;
  $('lootPanel').hidden = false;
  renderLoot();
  $('lootClose').focus();
}
function closeLoot() {
  lootOpen = false;
  $('lootPanel').hidden = true;
  clock.reset();
  $('lootBtn').focus();
}

$('lootBtn').addEventListener('click', () => (lootOpen ? closeLoot() : openLoot()));
$('lootClose').addEventListener('click', closeLoot);
$('lootPanel').addEventListener('pointerdown', (e) => {
  if (e.target === $('lootPanel')) closeLoot();
});
$('pauseBtn').addEventListener('click', () => togglePause());

function togglePause() {
  if (lootOpen || endShown) return;
  userPaused = !userPaused;
  clock.reset();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    // Solo con el foco en el cuerpo o el lienzo: en botones, enlaces o diálogos Espacio activa el control
    const t = e.target;
    if (t !== document.body && t !== document.documentElement && t !== canvas) return;
    e.preventDefault();
    if (!e.repeat) togglePause();
  } else if (e.key === 'Escape') {
    if (lootOpen) closeLoot();
    else if (selected !== null) selectCard(null);
  }
});
window.addEventListener('keyup', (e) => {
  const t = e.target;
  if (e.code === 'Space' && (t === document.body || t === document.documentElement || t === canvas))
    e.preventDefault();
});

// ---- Final de partida ----
function showEnd() {
  endShown = true;
  selected = null;
  selectedId = null;
  refreshCells();
  $('endLaps').textContent = String(state.stats.laps);
  $('endKills').textContent = String(state.stats.kills);
  $('endDays').textContent = String(state.day);
  $('lootPanel').hidden = true;
  lootOpen = false;
  $('endScreen').hidden = false;
  $('againBtn').focus();
}

function restart() {
  const seed = seedInfo.fixed ? seedInfo.seed : crypto.getRandomValues(new Uint32Array(1))[0];
  state = createRun({ seed });
  selected = null;
  selectedId = null;
  selItem = null;
  lootNew = 0;
  endShown = false;
  endAt = 0;
  userPaused = false;
  handKey = '';
  hudKey = '';
  $('endScreen').hidden = true;
  clock.reset();
  alpha = 1;
  renderer?.loadRun(state);
  refreshCells();
  renderHand();
}
$('againBtn').addEventListener('click', restart);

// ---- Eventos de la simulación hacia la interfaz ----
function uiEvents(events) {
  for (const ev of events) {
    switch (ev.type) {
      case 'loot':
        lootNew++;
        toast(`Botín: ${ev.item.name} (${RARITY[ev.item.rarity]})`);
        break;
      case 'card':
        freshFrom = state.hand.length - 1;
        handKey = '';
        toast(`Carta nueva: ${CARDS[ev.card].name}`);
        break;
      case 'discard':
        if (ev.kind === 'card') handKey = '';
        else toast(`Mochila llena: se descarta ${ev.item.name}`, true);
        break;
      case 'lap':
        toast(`Vuelta ${ev.lap}: la hoguera te cura`);
        break;
      case 'heroDeath':
        endAt = performance.now() + 1700;
        break;
      default:
    }
  }
  if (
    selected !== null &&
    (!state.hand[selected] || events.some((e) => e.type === 'card' || e.type === 'discard'))
  ) {
    // La mano se desplaza al descartar: seguir la carta por identidad o soltarla
    if (state.hand[selected] !== selectedId) {
      const idx = state.hand.indexOf(selectedId);
      selected = idx >= 0 ? idx : null;
      if (selected === null) selectedId = null;
    }
    refreshCells();
    handKey = '';
  } else if (selected !== null && events.some((e) => e.type === 'place')) {
    refreshCells();
  }
  renderHand();
}

// ---- Tamaño ----
function syncPadding() {
  if (!renderer) return;
  const top = $('topbar').getBoundingClientRect().bottom;
  const bottom = innerHeight - $('handbar').getBoundingClientRect().top;
  renderer.setPadding(top + 4, bottom + 4);
  document.documentElement.style.setProperty('--toast-top', `${top + 10}px`);
}
function resizeAll() {
  if (!renderer) return;
  renderer.resize(canvas.clientWidth, canvas.clientHeight);
  syncPadding();
}
window.addEventListener('resize', resizeAll);
new ResizeObserver(syncPadding).observe($('handbar'));
new ResizeObserver(syncPadding).observe($('topbar'));

document.addEventListener('visibilitychange', () => {
  last = null;
  clock.reset();
});

// ---- Bucle ----
function frame(now) {
  requestAnimationFrame(frame);
  const dt = last === null ? 0 : Math.min(0.25, (now - last) / 1000);
  last = now;
  if (dt > 0) fpsEma += (1 / dt - fpsEma) * 0.05;

  if (!isPaused() && state.status === 'running') {
    const r = clock.advance(dt);
    alpha = r.alpha;
    for (let i = 0; i < r.ticks; i++) {
      renderer.beforeTick(state);
      tick(state);
      if (state.status !== 'running') break;
    }
  }
  const events = drainEvents(state);
  if (events.length) {
    renderer.handle(events);
    uiEvents(events);
  }
  if (endAt && !endShown && now >= endAt) showEnd();
  updateHud();
  renderer.render(alpha, dt, heroStats(state).maxHp);
}

// ---- Arranque ----
window.Senda3D = {
  get state() {
    return state;
  },
  get paused() {
    return isPaused();
  },
  get fps() {
    return fpsEma;
  },
  get selected() {
    return selected;
  },
  validCells: (i) => validCells(state, i),
  cellToScreen: (x, y) => renderer.cellToScreen(x, y),
  info: () => renderer?.info(),
};

if (renderer) {
  renderer.loadRun(state);
  resizeAll();
  renderHand();
  updateHud();
  requestAnimationFrame(frame);
}
