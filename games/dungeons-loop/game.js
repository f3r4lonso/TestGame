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
  backpackMax,
  TRAITS,
  xpForNext,
} from './sim/index.js';
import { gainXp } from './sim/hero.js';
import { duelFoe } from './sim/stats.js';
import { spawnCreature } from './sim/combat.js';
import { createClock } from './clock.js';
import { createRenderer } from './render3d.js';
import { initCity, loadSavedCity } from './city-ui.js';
import { cityBonuses } from './sim/city.js';
import { WORLD_LOOPS } from './sim/data.js';
import { loopOf } from './sim/loop.js';
import { initAdmin } from './admin.js';
import { initBossUi } from './boss-ui.js';
import { adminEnabled, isLocalHost } from './admin-access.js';
import { cardArt } from './card-art.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Semilla (la fija solo se admite en local, para las pruebas) ----
function pickSeed() {
  if (isLocalHost(location.hostname)) {
    const raw = new URLSearchParams(location.search).get('seed');
    if (raw !== null && /^\d+$/.test(raw)) return { seed: Number(raw) >>> 0, fixed: true };
  }
  return { seed: crypto.getRandomValues(new Uint32Array(1))[0], fixed: false };
}
const seedInfo = pickSeed();

const CARD_TYPE = {
  camino: 'Camino',
  junto: 'Junto al camino',
  paisaje: 'Paisaje',
  especial: 'Especial',
  dorada: 'Dorada',
};
const TRAIT_ICONS = {
  giratorio: '🌀',
  piel: '🛡️',
  sed: '🩸',
  grito: '📣',
  furia: '😡',
  contra: '↩️',
  aliento: '💨',
  carga: '🐗',
};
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
let state = createRun({ seed: seedInfo.seed, bonuses: cityBonuses(loadSavedCity()) });
let selected = null; // índice de la carta elegida en la mano
let selectedId = null; // id de esa carta (para seguirla si la mano se desplaza)
let cells = []; // casillas válidas de la carta elegida
let userPaused = false;
let lootOpen = false;
let lootNew = 0;
let endAt = 0; // marca de tiempo (ms) en que se enseña la pantalla final
let endShown = false;
let selItem = null; // { from: 'pack'|'equip', key }
let worldOpen = false; // vista general del mundo (la partida espera)
let speed = 1; // ticks de la simulación por cada tick de reloj (panel de administrador)
let admin = null;
let cityOpen = false; // vista de la ciudad (la expedición espera)
let city = null;

let renderer = null;
try {
  renderer = createRenderer({
    canvas,
    fxEl: $('fx'),
    labelsEl: $('worldLabels'),
    reducedMotion: reduced,
  });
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

const seen = {}; // contador de eventos de la simulación vistos (para las pruebas)

// En el móvil se juega en horizontal: en vertical se pide girar y la partida espera
const portraitPhone = matchMedia('(orientation: portrait) and (pointer: coarse)');

const isPaused = () =>
  portraitPhone.matches ||
  userPaused ||
  worldOpen ||
  cityOpen ||
  lootOpen ||
  endShown ||
  !!state.pendingTraits ||
  document.hidden ||
  !renderer;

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
    const art = cardArt(id);
    if (art) b.append(art);
    b.append(el('span', 'nm', def.name));
    if (freshFrom >= 0 && i >= freshFrom) b.classList.add('fresh');
    b.addEventListener('click', () => selectCard(selected === i ? null : i));
    root.appendChild(b);
  });
  freshFrom = -1;
  const eff = $('effect');
  eff.replaceChildren();
  eff.classList.toggle('hint', selected === null); // en pantallas bajas la pista se oculta
  if (selected !== null && state.hand[selected]) {
    const def = CARDS[state.hand[selected]];
    eff.append(
      el('b', '', `${def.name} (${CARD_TYPE[def.type]}): `),
      document.createTextNode(def.text),
    );
    // La mano se desplaza en horizontal: la carta elegida queda a la vista
    const btn = root.children[selected];
    if (btn && root.scrollWidth > root.clientWidth) {
      const target = btn.offsetLeft - (root.clientWidth - btn.offsetWidth) / 2;
      root.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
    }
  } else {
    eff.textContent = state.hand.length ? 'Elige una carta y toca un bloque resaltado.' : '';
  }
  syncPadding();
}

const ON_LINK_HINT = 'En el camino de enlace no se juegan cartas.';
function selectCard(i) {
  if (state.status !== 'running') return;
  if (i !== null && state.hero.link) {
    toast(ON_LINK_HINT, true);
    return;
  }
  selected = i !== null && state.hand[i] ? i : null;
  selectedId = selected !== null ? state.hand[selected] : null;
  refreshCells();
  renderHand();
}

function refreshCells() {
  cells = selected !== null ? validCells(state, selected) : [];
  renderer?.setHighlights(selected !== null ? cells : null, selectedId);
}

function placeAt(cell) {
  const card = state.hand[selected];
  const res = applyAction(state, { type: 'place', card: selected, x: cell.x, y: cell.y });
  if (!res.ok) {
    toast(res.error === 'en-camino' ? ON_LINK_HINT : 'No se puede colocar ahí.', true);
    return;
  }
  if (!state.events.some((e) => e.type === 'upgrade')) toast(`${CARDS[card].name} colocada.`);
  selected = null;
  selectedId = null;
  refreshCells();
  renderHand();
}

const INVALID_HINT = {
  camino: 'Esa carta va en un bloque libre del camino, fuera de la hoguera y del cruce.',
  junto: 'Esa carta va en un bloque libre que comparta un lado con el camino.',
  paisaje: 'Esa carta va fuera del camino y de su borde. Las esquinas sí valen.',
  tormenta: 'La Tormenta se juega sobre un bloque con una carta.',
  hoguera2: 'Va en un bloque libre del camino, a 6 o más bloques de la hoguera.',
  trigal: 'El Trigal va en un bloque de camino que toque un Caserío.',
  arbol: 'El Árbol de fauces va junto al camino y tocando un Bosque, un Zarzal o una Arboleda.',
  cofre: 'El Cofre sellado va en paisaje, sin ninguna carta alrededor.',
  dorada: 'Las cartas doradas se juegan una sola vez por partida.',
};
// Las doradas usan la regla de su familia mientras no se hayan jugado
const goldenHint = (id) =>
  state.golden.includes(id) ? INVALID_HINT.dorada : INVALID_HINT[CARDS[id].place];
// Por qué no cabe otra torre (null: el problema es el sitio)
function towerHint() {
  const max = state.bonuses.towers;
  if (!max) return 'Construye una Torre en la Ciudad para poder usarla.';
  const placed = loopOf(state).tiles.filter((t) => t.card === 'torre').length;
  if (placed < max) return null;
  return 'No caben más torres: sube una (con Ingeniería) o construye otra en la Ciudad.';
}
function explainInvalid() {
  const id = state.hand[selected];
  const hint =
    (id === 'torre' && towerHint()) ||
    INVALID_HINT[id] ||
    (CARDS[id].type === 'dorada' ? goldenHint(id) : INVALID_HINT[CARDS[id].type]);
  toast(hint, true);
}

// ---- Entrada sobre el mapa ----
// Arrastrar (ratón o dedo) recorre el mapa; un toque sin arrastre juega la carta
const DRAG_PX = 8;
let drag = null; // { id, x, y, lastX, lastY, moved }

canvas.addEventListener('pointerdown', (e) => {
  if (!renderer || worldOpen || cityOpen || e.button > 0 || !e.isPrimary) return; // solo el primer dedo
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    moved: false,
  };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointercancel', (e) => {
  if (e.isPrimary) drag = null;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!renderer || worldOpen || cityOpen) return;
    e.preventDefault();
    renderer.panBy(-e.deltaX, -e.deltaY);
  },
  { passive: false },
);
$('centerBtn').addEventListener('click', () => renderer?.centerOnHero());

canvas.addEventListener('pointermove', (e) => {
  if (drag && drag.id === e.pointerId) {
    drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > DRAG_PX;
    if (drag.moved) {
      renderer.panBy(e.clientX - drag.lastX, e.clientY - drag.lastY);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      renderer.hover(null);
      return;
    }
  }
  if (!renderer || e.pointerType !== 'mouse' || selected === null || isPaused()) {
    renderer?.hover(null);
    return;
  }
  renderer.hover(e.clientX, e.clientY, cells);
});
canvas.addEventListener('pointerleave', () => renderer?.hover(null));
canvas.addEventListener('pointerup', (e) => {
  if (!e.isPrimary) return;
  const dragged = drag?.moved;
  drag = null;
  if (dragged || !renderer || selected === null || isPaused() || e.button > 0) return;
  const { cell } = renderer.pick(e.clientX, e.clientY, cells, e.pointerType !== 'mouse');
  if (cell) placeAt(cell);
  else explainInvalid();
});

// ---- Barra superior ----
let hudKey = '';
function updateHud() {
  const st = heroStats(state);
  const hp = Math.max(0, renderer?.displayHeroHp() ?? state.hero.hp);
  const foe = duelFoe(state);
  const burn = foe?.venom?.source === 'quemadura' ? foe.venom.damage : 0;
  const venom = burn ? 0 : (foe?.venom?.damage ?? 0); // Nube de esporas del Rey Micelio
  const { slow = 0, sunder = 0, soft = 0, drought = 0, shed = 0, armor: foeArmor = 0 } = foe ?? {};
  const poisoned = !!state.hero.poison || venom > 0;
  const buffed = state.hero.buffTicks > 0;
  const need = xpForNext(state.hero.level);
  const key = [
    state.loopIndex,
    loopOf(state).lap,
    state.day,
    state.stats.kills,
    Math.ceil(hp),
    Math.ceil(st.maxHp),
    userPaused,
    lootNew,
    state.hero.level,
    state.hero.xp,
    poisoned,
    venom,
    burn,
    slow,
    sunder,
    soft,
    drought,
    shed && foeArmor,
    buffed,
    state.exitMark,
    !!state.hero.link,
  ].join('|');
  if (key === hudKey) return;
  hudKey = key;
  $('loopNum').textContent = String(state.loopIndex + 1);
  // Salir y Retroceder: ocultos donde no hay bucle siguiente o anterior
  const onLink = !!state.hero.link; // en el enlace no se marca nada
  $('exitBtn').hidden = onLink || state.loopIndex >= WORLD_LOOPS.length - 1;
  $('backBtn').hidden = onLink || state.loopIndex === 0;
  $('exitBtn').setAttribute('aria-pressed', String(state.exitMark === 'salir'));
  $('backBtn').setAttribute('aria-pressed', String(state.exitMark === 'retroceder'));
  $('lap').textContent = String(loopOf(state).lap);
  $('day').textContent = String(state.day);
  $('kills').textContent = String(state.stats.kills);
  const maxHp = Math.ceil(st.maxHp);
  const ratio = Math.max(0, Math.min(1, hp / st.maxHp));
  $('hpFill').style.width = `${ratio * 100}%`;
  $('hpFill').classList.toggle('low', ratio < 0.3);
  $('hpFill').classList.toggle('poison', poisoned);
  $('hpText').textContent = `${Math.ceil(hp)} / ${maxHp}`;
  const wrap = $('hpWrap');
  wrap.setAttribute('aria-valuemin', '0');
  wrap.setAttribute('aria-valuemax', String(maxHp));
  wrap.setAttribute('aria-valuenow', String(Math.ceil(hp)));
  // Experiencia y nivel
  const xp = Math.floor(state.hero.xp);
  $('lvl').textContent = `Nv ${state.hero.level}`;
  $('xpFill').style.width = `${Math.max(0, Math.min(1, state.hero.xp / need)) * 100}%`;
  $('xpText').textContent = `${xp} / ${need} XP`;
  const xw = $('xpWrap');
  xw.setAttribute('aria-valuemin', '0');
  xw.setAttribute('aria-valuemax', String(need));
  xw.setAttribute('aria-valuenow', String(xp));
  // Estados activos
  const chips = $('chips');
  chips.replaceChildren();
  if (poisoned) {
    const c = el('span', 'chip poison', '☠ Veneno');
    const perSecond = Math.round(venom + (state.hero.poison ? 1 : 0));
    c.title = `Envenenado: ${perSecond} de daño por segundo`;
    chips.appendChild(c);
  }
  // Efectos del jefe del duelo sobre el héroe
  for (const [on, kind, text, title] of [
    [burn, 'burn', '🔥 Quemadura', `Te quemas: ${Math.round(burn)} de daño por segundo`],
    [slow, 'slow', '🕸 Lento', `Atacas un ${Math.round(slow * 100)} % más despacio`],
    [sunder, 'slow', `⛏ −${sunder} armadura`, 'Tenaza: tu armadura está mellada'],
    [soft, 'burn', '⚔ Arma al rojo', `El daño de tu arma baja un ${Math.round(soft * 100)} %`],
    [drought, 'burn', drought < 1 ? `🧂 −${Math.round(drought * 100)} % curación` : '🏜 Sin curación', 'Tus curas y tu regeneración están recortadas'],
    [shed && foeArmor, 'slow', `🛡 Coraza del jefe: ${foeArmor}`, `Pierde 1 cada ${shed} golpes tuyos`],
  ]) {
    if (!on) continue;
    const c = el('span', `chip ${kind}`, text);
    c.title = title;
    chips.appendChild(c);
  }
  if (buffed) {
    const c = el('span', 'chip buff', '✦ +20 % daño');
    c.title = 'Bendición del Santuario';
    chips.appendChild(c);
  }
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
  const packMax = backpackMax(state);
  $('packCount').textContent = `(${state.backpack.length}/${packMax})`;
  for (let i = 0; i < packMax; i++) {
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
    ['Nivel', `${st.level} (${Math.floor(state.hero.xp)} / ${xpForNext(st.level)} XP)`],
    ['Vida', `${Math.ceil(state.hero.hp)} / ${Math.ceil(st.maxHp)}`],
    ['Daño', fmt(st.damage, 0)],
    ['Armadura', fmt(st.armor, 0)],
    ['Ataques por segundo', fmt(st.attacksPerSecond, 2)],
    ['Velocidad', `${fmt(st.moveSpeed, 2)} bloques/s`],
    ['Regeneración', `${fmt(st.regen, 1)} /s`],
  ];
  for (const [k, v] of rows) {
    const d = el('div');
    d.append(el('dt', '', k), el('dd', '', v));
    hs.appendChild(d);
  }
  const tl = $('traitList');
  tl.replaceChildren();
  if (!state.hero.traits.length) {
    tl.appendChild(el('li', 'muted', 'Aún sin rasgos: se eligen al subir de nivel.'));
  }
  for (const id of state.hero.traits) {
    const li = el('li');
    li.append(
      el('b', '', `${TRAIT_ICONS[id]} ${TRAITS[id].name}`),
      el('span', '', TRAITS[id].text),
    );
    tl.appendChild(li);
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

// ---- Vista general del mundo ----
function setWorldView(on) {
  if (!renderer || on === worldOpen || (on && (endShown || lootOpen || state.pendingTraits))) return;
  if (on) selectCard(null);
  worldOpen = on;
  renderer.setOverview(on);
  document.body.classList.toggle('world-view', on);
  $('worldBtn').textContent = on ? 'Volver' : 'Mundo';
  $('worldBtn').setAttribute('aria-pressed', String(on));
  hudKey = '';
  clock.reset();
}
$('worldBtn').addEventListener('click', () => setWorldView(!worldOpen));

// ---- La ciudad ----
function setCityView(on) {
  if (!renderer || on === cityOpen || (on && (endShown || lootOpen || state.pendingTraits))) return;
  if (on) {
    setWorldView(false);
    selectCard(null);
    city ??= initCity({ view: renderer.cityView(), canvas, toast });
  }
  cityOpen = on;
  document.body.classList.toggle('city-view', on);
  $('citybar').hidden = !on;
  $('cityBtn').textContent = on ? 'Volver' : 'Ciudad';
  $('cityBtn').setAttribute('aria-pressed', String(on));
  renderer.setCity(on);
  if (on) city.open();
  else {
    city.close();
    // La expedición recoge las Torres y habilidades nuevas
    applyAction(state, { type: 'city', bonuses: cityBonuses(city.state) });
    handKey = '';
  }
  resizeAll();
  hudKey = '';
  clock.reset();
}
$('cityBtn').addEventListener('click', () => setCityView(!cityOpen));

function openLoot() {
  if (endShown) return;
  setWorldView(false);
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

// Salir / Retroceder: se encienden y se apagan; el viaje ocurre al pasar por el bloque
function toggleMark(mark) {
  applyAction(state, { type: 'mark', mark: state.exitMark === mark ? null : mark });
  updateHud();
}
$('exitBtn').addEventListener('click', () => toggleMark('salir'));
$('backBtn').addEventListener('click', () => toggleMark('retroceder'));

function togglePause() {
  if (lootOpen || endShown || worldOpen || cityOpen) return;
  userPaused = !userPaused;
  clock.reset();
}

// Flechas: mueven la vista (el desplazamiento es el contrario a un arrastre)
const ARROWS = {
  ArrowLeft: [80, 0],
  ArrowRight: [-80, 0],
  ArrowUp: [0, 80],
  ArrowDown: [0, -80],
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    // Solo con el foco en el cuerpo o el lienzo: en botones, enlaces o diálogos Espacio activa el control
    const t = e.target;
    if (t !== document.body && t !== document.documentElement && t !== canvas) return;
    e.preventDefault();
    if (!e.repeat) togglePause();
  } else if (e.key === 'Escape') {
    if (cityOpen) {
      if (!city.escape()) setCityView(false);
    } else if (worldOpen) setWorldView(false);
    else if (lootOpen) closeLoot();
    else if (selected !== null) selectCard(null);
    else if (bossUi.open) bossUi.close();
  } else if (ARROWS[e.key] && (e.target === document.body || e.target === canvas)) {
    if (cityOpen) city.pan(...ARROWS[e.key]);
    else if (!worldOpen) renderer?.panBy(...ARROWS[e.key]);
    e.preventDefault();
  } else if (state.pendingTraits && ['1', '2', '3'].includes(e.key)) {
    const id = state.pendingTraits[Number(e.key) - 1];
    if (id) pickTrait(id);
  }
});
window.addEventListener('keyup', (e) => {
  const t = e.target;
  if (e.code === 'Space' && (t === document.body || t === document.documentElement || t === canvas))
    e.preventDefault();
});

// ---- Elección de rasgo (pausa el juego hasta elegir) ----
let traitKey = '';
function renderTraitPanel() {
  const offer = state.pendingTraits;
  const panel = $('traitPanel');
  if (!offer || endShown) {
    if (!panel.hidden) {
      panel.hidden = true;
      traitKey = '';
      clock.reset();
    }
    return;
  }
  const key = offer.join(',') + '|' + state.hero.level;
  if (!panel.hidden && key === traitKey) return;
  traitKey = key;
  const wasHidden = panel.hidden;
  panel.hidden = false;
  $('traitLevel').textContent = String(state.hero.level);
  const box = $('traitChoices');
  box.replaceChildren();
  offer.forEach((id, i) => {
    const def = TRAITS[id];
    const b = el('button', 'trait-card');
    b.type = 'button';
    b.dataset.trait = id;
    b.setAttribute('aria-label', `${def.name}: ${def.text}`);
    b.append(
      el('span', 'ico', TRAIT_ICONS[id]),
      el('span', 'tn', def.name),
      el('span', 'tt', def.text),
      el('span', 'key', String(i + 1)),
    );
    b.addEventListener('click', () => pickTrait(id));
    box.appendChild(b);
  });
  if (wasHidden) {
    // Cierra cualquier otro panel, suelta la carta elegida y enfoca la primera opción
    selected = null;
    selectedId = null;
    refreshCells();
    renderHand();
    box.firstElementChild?.focus();
  }
}

function pickTrait(id) {
  const res = applyAction(state, { type: 'trait', id });
  if (!res.ok) {
    toast('No se pudo elegir ese rasgo.', true);
    return;
  }
  toast(`Rasgo: ${TRAITS[id].name}`);
  traitKey = '';
  renderTraitPanel(); // cierra el panel, o muestra la siguiente oferta si había varias
  clock.reset();
  handKey = '';
  hudKey = '';
}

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

function restart(forced = null) {
  setCityView(false);
  setWorldView(false);
  const seed =
    forced ?? (seedInfo.fixed ? seedInfo.seed : crypto.getRandomValues(new Uint32Array(1))[0]);
  state = createRun({ seed, bonuses: cityBonuses(city?.state ?? loadSavedCity()) });
  selected = null;
  selectedId = null;
  selItem = null;
  lootNew = 0;
  endShown = false;
  endAt = 0;
  userPaused = false;
  handKey = '';
  hudKey = '';
  traitKey = '';
  $('traitPanel').hidden = true;
  $('endScreen').hidden = true;
  clock.reset();
  alpha = 1;
  renderer?.loadRun(state);
  refreshCells();
  renderHand();
  admin?.sync();
}
$('againBtn').addEventListener('click', () => restart());

// ---- Jefes opcionales ----
const bossUi = initBossUi({
  button: $('bossBtn'),
  badge: $('bossBadge'),
  panel: $('bossPanel'),
  getState: () => state,
  call: (slot) => {
    if (!applyAction(state, { type: 'boss', slot }).ok) toast('Ahora no puedes enfrentarte a ese jefe.', true);
  },
});

// ---- Panel de administrador (solo para pruebas) ----
const ADMIN_ERRORS = {
  'partida-terminada': 'La partida ha terminado: reiníciala.',
  'sin-sitio': 'No queda sitio en el camino.',
  'jefe-invalido': 'Este bucle aún no tiene jefes propios.',
};
// El héroe entró en un enlace o cambió de bucle (Salir, Retroceder o el panel): el dibujo se
// rehace entero a partir del estado y se descartan los eventos pendientes para el dibujo
function onLoopChanged() {
  hudKey = '';
  handKey = '';
  setWorldView(false);
  selectCard(null);
  drainEvents(state);
  renderer?.loadRun(state);
  clock.reset();
  alpha = 1;
  renderHand();
  const link = state.hero.link;
  toast(link ? `Camino al bucle ${link.to + 1}` : `Bucle ${state.loopIndex + 1}`);
}
function adminAct(action) {
  const res = applyAction(state, action);
  if (!res.ok) {
    toast(ADMIN_ERRORS[res.error] || 'No se pudo hacer.', true);
    return;
  }
  hudKey = '';
  handKey = '';
  if (action.type === 'admin:goLoop') {
    onLoopChanged();
  } else if (action.type === 'admin:skipLap') {
    renderer?.beforeTick(state); // sin deslizar al héroe hasta la hoguera
  }
}
if (adminEnabled(location)) {
  admin = initAdmin({
    toolbar: document.querySelector('#topbar .btns'),
    getState: () => state,
    act: adminAct,
    setSpeed: (n) => (speed = n),
    restart,
    rarities: RARITY,
  });
}

// ---- Eventos de la simulación hacia la interfaz ----
function uiEvents(events) {
  for (const ev of events) {
    seen[ev.type] = (seen[ev.type] || 0) + 1;
    switch (ev.type) {
      case 'steal':
        toast(`¡Un Bandido te roba ${ev.item.name}!`, true);
        break;
      case 'recover':
        toast(`Recuperas ${ev.item.name}`);
        break;
      case 'buff':
        toast('Santuario: +20 % de daño durante 1 día');
        break;
      case 'upgrade':
        toast(`Torre nivel ${ev.level}`);
        break;
      case 'forge':
        toast(`La Fragua funde ${ev.item.name}: ${ev.charges} golpes protegidos`);
        break;
      case 'chestOpened':
        toast('¡El Cofre sellado se abre!');
        break;
      case 'tileDestroyed':
        toast(`La Tormenta destruye: ${CARDS[ev.card].name}`);
        break;
      case 'levelUp':
        toast(`¡Nivel ${ev.level}!`);
        break;
      case 'traitOffer':
        renderTraitPanel();
        break;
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
      case 'bossStart':
      case 'guardianStart':
        toast(`¡${ev.name} corta el camino!`, true);
        break;
      case 'guardianHeal':
        toast('El Guardián se regenera');
        break;
      case 'bossReady':
        toast(`${ev.name}, te espera`);
        break;
      case 'guardianDefeated':
        toast('¡Guardián vencido!');
        break;
      case 'unlock':
        toast(`Se abre el bucle ${ev.loop + 1}`);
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
  } else if (selected !== null && events.some((e) => e.type === 'place' || e.type === 'upgrade')) {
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
  document.documentElement.style.setProperty('--hand-height', `${bottom}px`);
}
function resizeAll() {
  if (!renderer) return;
  renderer.resize(canvas.clientWidth, canvas.clientHeight);
  syncPadding();
  if (cityOpen) {
    const top = $('topbar').getBoundingClientRect().bottom;
    const bottom = innerHeight - $('citybar').getBoundingClientRect().top;
    renderer.cityView().layout(canvas.clientWidth, canvas.clientHeight, top, bottom);
  }
}
window.addEventListener('resize', resizeAll);
new ResizeObserver(syncPadding).observe($('handbar'));
new ResizeObserver(syncPadding).observe($('topbar'));
new ResizeObserver(() => cityOpen && resizeAll()).observe($('citybar'));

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
    // Al entrar en un enlace o cambiar de bucle el mundo se redibuja: se para ahí
    const where = () => `${state.loopIndex}|${!!state.hero.link}`;
    const opened = () => state.loops.filter(Boolean).length;
    const before = where();
    const openedBefore = opened();
    for (let i = 0; i < r.ticks * speed; i++) {
      renderer.beforeTick(state);
      tick(state);
      if (state.status !== 'running' || where() !== before) break;
    }
    if (where() !== before) {
      // Los eventos de los últimos ticks (vuelta, botín, cartas) siguen valiendo para la
      // interfaz; el dibujo no los recibe porque se rehace entero en el bucle nuevo
      const pending = drainEvents(state);
      onLoopChanged();
      uiEvents(pending);
    } else if (opened() !== openedBefore) {
      // Se abrió un bucle (Guardián vencido por primera vez): su niebla se retira
      renderer.openLoop(state.hero.link.to);
    }
  }
  const events = drainEvents(state);
  if (events.length) {
    renderer.handle(events);
    uiEvents(events);
  }
  if (endAt && !endShown && now >= endAt) showEnd();
  renderer.render(alpha, dt, heroStats(state).maxHp, speed);
  updateHud();
  bossUi.sync();
  $('centerBtn').hidden = renderer.following || worldOpen;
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
  get seen() {
    return seen;
  },
  validCells: (i) => validCells(state, i),
  // x, y en BLOQUES: devuelve el centro del bloque en píxeles
  cellToScreen: (x, y) => renderer.cellToScreen(x, y),
  lookAt: (x, y) => renderer.lookAtBlock(x, y),
  info: () => renderer?.info(),
  // Ganchos de prueba: usan los mismos caminos de código que la interfaz
  selectCard: (i) => selectCard(i),
  placeAt: (x, y) => {
    if (selected !== null) placeAt({ x, y });
  },
  setHand: (list) => {
    state.hand = [...list];
    selected = null;
    selectedId = null;
    handKey = '';
    refreshCells();
    renderHand();
  },
  restart: () => restart(),
  get city() {
    return city && { state: city.state, ...renderer.cityView() };
  },
  grantXp: (n) => gainXp(state, n),
  spawn: (kind, pathIndex) => spawnCreature(state, kind, pathIndex),
};

if (renderer) {
  renderer.loadRun(state);
  resizeAll();
  renderHand();
  updateHud();
  requestAnimationFrame(frame);
}
