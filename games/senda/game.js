// Interfaz de Senda Eterna: entrada, paneles y bucle de fotogramas. La simulación vive en sim/
// (pura y determinista); aquí solo se llama a createRun, tick y applyAction.
// Todo texto dinámico se inserta con textContent, nunca con innerHTML.
import {
  CARDS,
  GRID_HEIGHT,
  GRID_WIDTH,
  BOSS_TILE_TARGET,
  HEROES,
  INVENTORY_MAX,
  addCard,
  applyAction,
  createRun,
  finalScore,
  heroStats,
  seedFrom,
  tick,
} from './sim/index.js';
import { getDaily, getRanking, playerName, submitRun } from './api.js';
import { ticksForFrame } from './clock.js';
import { createRenderer, drawCardArt } from './render.js';

const $ = (id) => document.getElementById(id);

const SLOT_NAME = { weapon: 'Arma', armor: 'Armadura', shield: 'Escudo', ring: 'Anillo' };
const SLOT_ORDER = ['weapon', 'armor', 'shield', 'ring'];
const STAT_NAME = {
  dmg: 'Daño',
  maxHp: 'Vida máx.',
  armor: 'Armadura',
  speed: 'Velocidad',
  evasion: 'Evasión',
  vamp: 'Vampirismo',
};
const SKILL_NAME = { guardiana: 'Contragolpe', invocador: 'Ofrenda' };
const KIND_TEXT = {
  camino: 'Camino: se coloca sobre el camino',
  paisaje: 'Paisaje: se coloca junto al camino',
  especial: 'Especial: reglas propias',
};
const OUTCOME = {
  won: '¡Cosechador derrotado!',
  dead: 'Has caído',
  retreated: 'Te retiraste',
};

const debugAllowed = ['localhost', '127.0.0.1'].includes(location.hostname);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Elementos ----------

const el = {
  start: $('start'),
  play: $('play'),
  board: $('board'),
  stage: $('stage'),
  fight: $('fight'),
  hand: $('hand'),
  detail: $('detail'),
  toast: $('toast'),
  equip: $('equip'),
  stats: $('stats'),
  inventory: $('inventory'),
  invCount: $('inv-count'),
  btnEquip: $('btn-equip'),
  pause: $('btn-pause'),
  x1: $('btn-x1'),
  x2: $('btn-x2'),
  skill: $('btn-skill'),
  retreat: $('btn-retreat'),
  side: $('side'),
  btnSide: $('btn-side'),
  overlay: $('overlay'),
};
const renderer = createRenderer(el.board, { reducedMotion: reduced });

// ---------- Estado de la interfaz ----------

let run = null; // controlador de la expedición en curso (ver window.Senda)
let speed = 1;
let lastSpeed = 1;
let carry = 0;
let lastTs = 0;
let rafId = 0;
let selectedHand = null; // { index, id }
let selectedItem = null; // id del objeto elegido (inventario o equipado)
let hover = null;
let validCells = null;
let chosenHero = 'guardiana';
let retreatArmed = 0;
let toastTimer = 0;
let retreatTimer = 0;
let dailyBusy = false; // evita pedir la expedición del día dos veces seguidas
const shown = { hand: '', inv: '', equip: '', fightTick: -1 };

// API para Task 8 (ranking): la expedición en curso, su registro de acciones y avisos de fin.
window.Senda = { run: null, finishHandlers: [] };

// ---------- Utilidades de DOM ----------

function setText(node, text) {
  const t = String(text);
  if (node.textContent !== t) node.textContent = t;
}

function make(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function toast(message) {
  setText(el.toast, message);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setText(el.toast, ''), 3500);
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function fmtStat(key, v) {
  if (key === 'evasion' || key === 'vamp') return Math.round(v * 100) + ' %';
  if (key === 'speed') return (Math.round(v * 100) / 100).toString();
  return String(Math.round(v * 100) / 100);
}

// ---------- Acciones ----------

function act(action) {
  const state = run.state;
  const t = state.tick;
  const res = applyAction(state, action);
  if (res.ok) run.actionLog.push({ t, ...action });
  else toast(capital(res.error || 'acción no permitida'));
  disarmRetreat();
  if (state.status !== 'running') endRun();
  return res;
}

function disarmRetreat() {
  clearTimeout(retreatTimer);
  retreatArmed = 0;
  delete el.retreat.dataset.confirm;
  el.retreat.textContent = 'Retirarse';
}

// ---------- Detalle (carta u objeto) ----------

function showDetail(nodes) {
  el.detail.replaceChildren(...nodes);
}

function cardDetail(id) {
  const def = CARDS[id];
  return [
    make('b', '', def.name),
    make('span', '', ' · ' + KIND_TEXT[def.kind]),
    make('br'),
    make('span', '', def.text),
  ];
}

function itemDetail(item, state) {
  const nodes = [make('b', '', `${SLOT_NAME[item.slot]} (nivel ${item.level})`), make('br')];
  const eq = state.equipment[item.slot];
  const keys = new Set(Object.keys(item.stats));
  if (eq && eq.id !== item.id) Object.keys(eq.stats).forEach((k) => keys.add(k));
  for (const k of keys) {
    const mine = item.stats[k] || 0;
    const delta = eq && eq.id !== item.id ? mine - (eq.stats[k] || 0) : 0;
    const row = make('span', '', `${STAT_NAME[k]} +${fmtStat(k, mine)}`);
    nodes.push(row);
    if (delta !== 0) {
      const arrow = make(
        'span',
        delta > 0 ? 'up' : 'down',
        ` ${delta > 0 ? '▲ +' : '▼ −'}${fmtStat(k, Math.abs(delta))}`,
      );
      arrow.setAttribute('aria-label', delta > 0 ? 'mejora' : 'empeora');
      nodes.push(arrow);
    }
    nodes.push(make('span', '', '  '));
  }
  if (!eq) nodes.push(make('span', '', '(hueco libre)'));
  else if (eq.id === item.id) nodes.push(make('span', '', '(equipado)'));
  return nodes;
}

function findItem(id) {
  const state = run.state;
  const i = state.inventory.findIndex((it) => it.id === id);
  if (i >= 0) return { item: state.inventory[i], index: i };
  for (const slot of SLOT_ORDER) {
    const it = state.equipment[slot];
    if (it && it.id === id) return { item: it, index: -1 };
  }
  return null;
}

function defaultDetail() {
  if (selectedHand) return showDetail(cardDetail(selectedHand.id));
  const found = selectedItem && findItem(selectedItem);
  if (found) return showDetail(itemDetail(found.item, run.state));
  showDetail([make('span', '', 'Toca una carta o un objeto para ver su efecto.')]);
}

// ---------- Mano ----------

function computeValid(index) {
  const set = new Set();
  for (let y = 0; y < GRID_HEIGHT; y++) {
    for (let x = 0; x < GRID_WIDTH; x++) {
      const probe = structuredClone(run.state);
      if (applyAction(probe, { type: 'place', card: index, x, y }).ok) set.add(x + ',' + y);
    }
  }
  return set;
}

function selectCard(index) {
  const id = run.state.hand[index];
  if (selectedHand && selectedHand.index === index) {
    selectedHand = null;
    validCells = null;
  } else if (id) {
    selectedHand = { index, id };
    selectedItem = null;
    validCells = computeValid(index);
  }
  defaultDetail();
  renderLists(true);
}

function clearHandSelection() {
  selectedHand = null;
  validCells = null;
}

function renderHand(force) {
  const state = run.state;
  const sig = state.hand.join(',') + '|' + (selectedHand ? selectedHand.index : '-');
  if (!force && sig === shown.hand) return;
  shown.hand = sig;
  const nodes = state.hand.map((id, i) => {
    const def = CARDS[id];
    const b = make('button', 'card');
    b.type = 'button';
    b.setAttribute('data-testid', 'hand-card');
    b.dataset.kind = def.kind;
    b.dataset.card = id;
    b.setAttribute('aria-pressed', selectedHand && selectedHand.index === i ? 'true' : 'false');
    b.setAttribute('aria-label', `${def.name}. ${def.text}`);
    const art = make('canvas');
    drawCardArt(art, id, 48);
    b.append(art, make('span', 'cname', def.name));
    b.addEventListener('click', () => selectCard(i));
    b.addEventListener('mouseenter', () => showDetail(cardDetail(id)));
    b.addEventListener('mouseleave', defaultDetail);
    b.addEventListener('focus', () => showDetail(cardDetail(id)));
    b.addEventListener('contextmenu', (e) => {
      e.preventDefault(); // tocar y mantener también abre la descripción
      showDetail(cardDetail(id));
    });
    return b;
  });
  el.hand.replaceChildren(...nodes);
}

// ---------- Equipo e inventario ----------

function itemLabel(item) {
  return [make('span', 'sl', SLOT_NAME[item.slot]), make('span', '', 'Nv ' + item.level)];
}

function selectItem(id) {
  selectedItem = selectedItem === id ? null : id;
  if (selectedItem) clearHandSelection();
  defaultDetail();
  renderLists(true);
}

function equipSelected() {
  const found = selectedItem && findItem(selectedItem);
  if (!found || found.index < 0) return;
  const res = act({ type: 'equip', item: found.index });
  if (res.ok) {
    defaultDetail();
    renderLists(true);
  }
}

function renderEquipment(force) {
  const state = run.state;
  const sig =
    SLOT_ORDER.map((s) => (state.equipment[s] ? state.equipment[s].id : '-')).join(',') +
    '|' +
    selectedItem;
  if (force || sig !== shown.equip) {
    shown.equip = sig;
    el.equip.replaceChildren(
      ...SLOT_ORDER.map((slot) => {
        const it = state.equipment[slot];
        const b = make('button', 'slot' + (it ? '' : ' empty'));
        b.type = 'button';
        if (it) {
          b.append(...itemLabel(it));
          b.setAttribute('aria-pressed', selectedItem === it.id ? 'true' : 'false');
          b.addEventListener('click', () => selectItem(it.id));
          b.addEventListener('mouseenter', () => showDetail(itemDetail(it, run.state)));
          b.addEventListener('mouseleave', defaultDetail);
        } else {
          b.append(make('span', 'sl', SLOT_NAME[slot]), make('span', '', 'vacío'));
          b.disabled = true;
        }
        return b;
      }),
    );
  }
}

function renderInventory(force) {
  const state = run.state;
  const sig = state.inventory.map((i) => i.id).join(',') + '|' + selectedItem;
  if (!force && sig === shown.inv) return;
  shown.inv = sig;
  setText(el.invCount, `${state.inventory.length}/${INVENTORY_MAX}`);
  const cells = [];
  for (let i = 0; i < INVENTORY_MAX; i++) {
    const it = state.inventory[i];
    const b = make('button', 'inv' + (it ? '' : ' empty'));
    b.type = 'button';
    if (it) {
      b.append(...itemLabel(it));
      b.setAttribute('aria-pressed', selectedItem === it.id ? 'true' : 'false');
      b.setAttribute('aria-label', `${SLOT_NAME[it.slot]} nivel ${it.level}`);
      b.addEventListener('click', () => {
        // Segundo toque sobre el mismo objeto: equipar.
        if (selectedItem === it.id) equipSelected();
        else selectItem(it.id);
      });
      b.addEventListener('mouseenter', () => showDetail(itemDetail(it, run.state)));
      b.addEventListener('mouseleave', defaultDetail);
    } else {
      b.disabled = true;
      b.setAttribute('aria-label', 'Hueco vacío');
    }
    cells.push(b);
  }
  el.inventory.replaceChildren(...cells);
}

function renderLists(force) {
  renderHand(force);
  renderEquipment(force);
  renderInventory(force);
  const found = selectedItem && findItem(selectedItem);
  el.btnEquip.disabled = !(found && found.index >= 0);
  if (selectedItem && !found) selectedItem = null;
}

// ---------- Estadísticas ----------

const statRows = {};
function buildStats() {
  el.stats.replaceChildren();
  const keys = [
    ['hp', 'Vida'],
    ['dmg', 'Daño'],
    ['speed', 'Velocidad'],
    ['armor', 'Armadura'],
    ['evasion', 'Evasión'],
    ['vamp', 'Vampirismo'],
    ['regen', 'Regeneración'],
    ['special', run.hero === 'guardiana' ? 'Firmeza' : 'Espíritus'],
  ];
  for (const [k, label] of keys) {
    const row = make('div');
    const dd = make('dd', '', '');
    row.append(make('dt', '', label), dd);
    el.stats.append(row);
    statRows[k] = dd;
  }
}

function renderStats(state) {
  const s = heroStats(state);
  setText(statRows.hp, `${Math.ceil(state.hero.hp)}/${s.maxHp}`);
  setText(statRows.dmg, fmtStat('dmg', s.dmg));
  setText(statRows.speed, fmtStat('speed', s.speed));
  setText(statRows.armor, fmtStat('armor', s.armor));
  setText(statRows.evasion, fmtStat('evasion', s.evasion));
  setText(statRows.vamp, fmtStat('vamp', s.vamp));
  setText(statRows.regen, fmtStat('vamp', s.regen));
  setText(
    statRows.special,
    run.hero === 'guardiana'
      ? `${state.firmeza}/10`
      : `${(state.fight ? state.fight.allies : state.spirits).length}/3`,
  );
}

// ---------- Barra superior, habilidad y ventana de combate ----------

function renderHud(state) {
  setText($('hud-lap'), state.lap);
  setText($('hud-day'), state.day);
  const c = Math.min(state.bossCounter, BOSS_TILE_TARGET);
  setText($('hud-boss'), `${c}/${BOSS_TILE_TARGET}`);
  $('hud-boss-bar').style.width = (c / BOSS_TILE_TARGET) * 100 + '%';
  $('hud-boss-meter').setAttribute('aria-valuenow', c);
  setText($('hud-res'), state.resources);
  const h = state.hero;
  setText($('hud-hp'), `${Math.ceil(h.hp)}/${h.maxHp}`);
  $('hud-hp-bar').style.width = Math.max(0, (h.hp / h.maxHp) * 100) + '%';
  $('hud-hp-meter').setAttribute('aria-valuenow', Math.ceil(h.hp));
  $('hud-hp-meter').setAttribute('aria-valuemax', h.maxHp);

  const cd = state.skill.cooldown;
  const name = SKILL_NAME[run.hero];
  // Lista: recarga a 0, en combate y con algo que gastar (Firmeza o Espíritus).
  const fuel =
    run.hero === 'guardiana' ? state.firmeza >= 1 : !!state.fight && state.fight.allies.length > 0;
  const ready = cd === 0 && !!state.fight && fuel;
  let label = name;
  if (cd > 0) label = `${name} ${Math.ceil(cd / 10)} s`;
  else if (!state.fight) label = `${name} (en combate)`;
  else if (!fuel) label = `${name} (sin ${run.hero === 'guardiana' ? 'Firmeza' : 'Espíritus'})`;
  setText(el.skill, label);
  el.skill.setAttribute('aria-disabled', ready ? 'false' : 'true');
  el.skill.style.background = ready ? 'var(--mustard)' : '';
}

function barRow(label, hp, maxHp, kind, elite) {
  const row = make('div', 'frow');
  row.append(
    make(
      'span',
      'fname' + (elite ? ' elite' : ''),
      `${elite ? '★ ' : ''}${label} ${Math.ceil(hp)}`,
    ),
  );
  const bar = make('span', 'fbar ' + kind);
  const fill = make('i');
  fill.style.width = Math.max(0, Math.min(100, (hp / maxHp) * 100)) + '%';
  bar.append(fill);
  row.append(bar);
  row.title = `${label}: ${Math.ceil(hp)}/${maxHp}`;
  return row;
}

function renderFight(state) {
  const f = state.fight;
  if (!f) {
    if (!el.fight.hidden) el.fight.hidden = true;
    shown.fightTick = -1;
    return;
  }
  if (shown.fightTick === state.tick && !el.fight.hidden) return;
  shown.fightTick = state.tick;
  el.fight.hidden = false;
  const rows = [make('h4', '', 'Combate')];
  rows.push(barRow('Tú', state.hero.hp, state.hero.maxHp, 'hero'));
  for (const a of f.allies) rows.push(barRow('Espíritu', a.hp, a.maxHp, 'ally'));
  for (const e of f.enemies) rows.push(barRow(e.name, e.hp, e.maxHp, 'foe', e.elite));
  el.fight.replaceChildren(...rows);
}

function renderSpeedButtons() {
  el.pause.setAttribute('aria-pressed', speed === 0 ? 'true' : 'false');
  setText(el.pause, speed === 0 ? 'Reanudar' : 'Pausa');
  el.x1.setAttribute('aria-pressed', speed === 1 ? 'true' : 'false');
  el.x2.setAttribute('aria-pressed', speed === 2 ? 'true' : 'false');
}

function setSpeed(next) {
  speed = next;
  if (next > 0) lastSpeed = next;
  carry = 0;
  renderSpeedButtons();
}

// ---------- Bucle ----------

function frame(ts) {
  if (!run || run.state.status !== 'running') return;
  const dt = lastTs ? ts - lastTs : 0;
  lastTs = ts;
  const state = run.state;
  const r = ticksForFrame(dt, speed, carry);
  carry = r.carryMs;
  for (let i = 0; i < r.ticks && state.status === 'running'; i++) tick(state);
  if (state.status !== 'running') {
    endRun();
    return;
  }
  // La mano puede cambiar con el botín: la selección sigue a su carta o se suelta.
  if (selectedHand && state.hand[selectedHand.index] !== selectedHand.id) {
    clearHandSelection();
    defaultDetail();
  }
  renderLists(false);
  renderHud(state);
  renderStats(state);
  renderFight(state);
  renderer.draw(state, { hover, valid: validCells, now: ts });
  rafId = requestAnimationFrame(frame);
}

function layout() {
  const main = document.querySelector('.main');
  if (!main || el.play.hidden) return;
  renderer.resize(main.clientWidth - 6);
  if (run) renderer.draw(run.state, { hover, valid: validCells, now: performance.now() });
}

// ---------- Inicio y fin de la expedición ----------

function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

// day/online solo se rellenan en la expedición del día: `online` indica si el servidor dio la
// semilla (y por tanto puede arbitrar el ranking).
function startRun({ daily, day = null, online = false, dailySeed }) {
  const params = new URLSearchParams(location.search);
  let seed;
  let debug = false;
  if (daily) {
    seed = dailySeed;
  } else if (debugAllowed && params.has('seed') && Number.isFinite(Number(params.get('seed')))) {
    seed = Number(params.get('seed')) >>> 0;
    debug = true;
  } else {
    seed = randomSeed();
  }
  const state = createRun({ seed, hero: chosenHero });
  if (debugAllowed && params.has('cards')) {
    // Solo depuración local: ?cards= sustituye la mano inicial (y no queda en el registro).
    state.hand = [];
    for (const id of params.get('cards').split(',')) if (CARDS[id]) addCard(state, id);
    debug = true;
  }
  run = {
    state,
    actionLog: [],
    seed,
    hero: chosenHero,
    daily,
    day,
    online,
    debug,
    finished: false,
  };
  window.Senda.run = run;
  speed = 1;
  lastSpeed = 1;
  carry = 0;
  lastTs = 0;
  hover = null;
  selectedItem = null;
  clearHandSelection();
  Object.assign(shown, { hand: '', inv: '', equip: '', fightTick: -1 });
  disarmRetreat();
  setText(el.toast, '');
  el.overlay.hidden = true;
  el.start.hidden = true;
  el.play.hidden = false;
  el.side.classList.remove('open');
  el.btnSide.setAttribute('aria-expanded', 'false');
  buildStats();
  renderSpeedButtons();
  defaultDetail();
  layout();
  renderLists(true);
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(frame);
}

function endRun() {
  if (!run || run.finished) return;
  run.finished = true;
  cancelAnimationFrame(rafId);
  const state = run.state;
  const result = finalScore(state);
  renderer.draw(state, { now: performance.now() });
  renderHud(state);
  setText($('result-title'), OUTCOME[state.status] || 'Fin de la expedición');
  setText(
    $('result-text'),
    `Recursos conservados: ${result.kept} de ${state.resources} · Vuelta ${state.lap} · Puntuación ${result.score}` +
      (run.daily ? ' · Expedición del día' : ''),
  );
  el.overlay.hidden = false;
  if (window.Scores) {
    const note = `${HEROES[run.hero].name} · V${state.lap}`;
    window.Scores.showResult('senda', result.score, note);
  }
  const box = $('result-ranking');
  box.hidden = true;
  if (run.daily && !run.debug) {
    box.hidden = false;
    if (run.online) submitAndShow(run);
    else {
      setText($('result-rank-status'), 'Ranking no disponible');
      $('result-rank-list').replaceChildren();
    }
  }
  $('btn-again').focus();
  for (const h of window.Senda.finishHandlers) h(run, result);
}

// ---------- Ranking del día ----------

// entries: [{ name, score, lap, outcome }]; ownRank: posición 1-based a resaltar (o 0).
function renderRanking(list, entries, ownRank) {
  const rows = entries.map((e, i) => {
    const li = make('li', i + 1 === ownRank ? 'me' : '');
    if (i + 1 === ownRank) li.setAttribute('aria-current', 'true');
    li.append(
      make('span', 'pos', `${i + 1}.`),
      make('span', 'who', e.name),
      make('span', 'pts', `${e.score} · V${e.lap}`),
    );
    return li;
  });
  list.replaceChildren(...rows);
}

async function submitAndShow(finished) {
  const status = $('result-rank-status');
  const list = $('result-rank-list');
  list.replaceChildren();
  setText(status, 'Enviando tu puntuación…');
  try {
    const sent = await submitRun({
      day: finished.day,
      hero: finished.hero,
      name: playerName(),
      actions: finished.actionLog,
    });
    const { entries } = await getRanking(finished.day, finished.hero);
    if (run !== finished) return; // el jugador ya empezó otra partida
    const top = entries.slice(0, 10);
    renderRanking(list, top, sent.rank <= 10 ? sent.rank : 0);
    setText(
      status,
      sent.rank <= 10
        ? `Tu puesto: ${sent.rank}º · Puntuación del servidor: ${sent.score}`
        : `Tu puesto: ${sent.rank}º (fuera del top 10) · Puntuación del servidor: ${sent.score}`,
    );
  } catch {
    if (run === finished) {
      list.replaceChildren();
      setText(status, 'Ranking no disponible');
    }
  }
}

let rankingHero = 'guardiana';
let rankingLoad = 0;

async function loadRankingView() {
  const token = ++rankingLoad;
  const status = $('ranking-status');
  const list = $('ranking-list');
  list.replaceChildren();
  document
    .querySelectorAll('.ranking-tabs .btn')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hero === rankingHero)));
  setText(status, 'Cargando…');
  try {
    const { day } = await getDaily();
    const { entries } = await getRanking(day, rankingHero);
    if (token !== rankingLoad) return;
    renderRanking(list, entries, 0);
    setText(status, entries.length ? `Expedición del ${day}` : `Aún nadie ha jugado hoy (${day})`);
  } catch {
    if (token === rankingLoad) setText(status, 'Ranking no disponible');
  }
}

function showRankingScreen() {
  el.start.hidden = true;
  $('ranking-screen').hidden = false;
  loadRankingView();
  $('ranking-back').focus();
}

async function startDaily() {
  if (dailyBusy) return;
  dailyBusy = true;
  const status = $('start-daily-status');
  setText(status, 'Preparando la expedición del día…');
  try {
    let info = null;
    try {
      info = await getDaily();
    } catch {
      // Sin servidor: se juega con la semilla local, pero sin ranking.
    }
    const day = info ? info.day : new Date().toISOString().slice(0, 10);
    const dailySeed = info ? info.seed : seedFrom('senda:' + day);
    setText(status, '');
    startRun({ daily: true, day, online: !!info, dailySeed });
    if (!info) toast('Ranking no disponible');
  } finally {
    dailyBusy = false;
    setText(status, '');
  }
}

function showStart() {
  el.overlay.hidden = true;
  el.play.hidden = true;
  $('ranking-screen').hidden = true;
  el.start.hidden = false;
  const best = window.Scores ? window.Scores.best('senda') : 0;
  setText($('start-best'), best ? `Tu mejor puntuación: ${best}` : '');
}

// ---------- Eventos ----------

document.querySelectorAll('.hero-card').forEach((b) => {
  b.addEventListener('click', () => {
    chosenHero = b.dataset.hero;
    document
      .querySelectorAll('.hero-card')
      .forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  });
});
$('start-free').addEventListener('click', () => startRun({ daily: false }));
$('start-daily').addEventListener('click', startDaily);
$('start-ranking').addEventListener('click', showRankingScreen);
$('ranking-back').addEventListener('click', showStart);
document.querySelectorAll('.ranking-tabs .btn').forEach((b) => {
  b.addEventListener('click', () => {
    rankingHero = b.dataset.hero;
    loadRankingView();
  });
});
$('btn-again').addEventListener('click', showStart);

el.pause.addEventListener('click', () => setSpeed(speed === 0 ? lastSpeed : 0));
el.x1.addEventListener('click', () => setSpeed(1));
el.x2.addEventListener('click', () => setSpeed(2));
el.skill.addEventListener('click', () => {
  if (run && run.state.status === 'running') act({ type: 'skill' });
});
el.retreat.addEventListener('click', () => {
  if (!run || run.state.status !== 'running') return;
  const state = run.state;
  const atCamp = state.pos === 0 && state.step === 0;
  // Fuera de la hoguera se pierde el 40 %: pide un segundo toque. En combate la simulación lo rechaza.
  if (!atCamp && !state.fight && !retreatArmed) {
    retreatArmed = 1;
    el.retreat.dataset.confirm = 'true';
    el.retreat.textContent = '¿Seguro? Pierdes 40 %';
    retreatTimer = setTimeout(() => {
      if (retreatArmed) disarmRetreat();
    }, 4000);
    return;
  }
  act({ type: 'retreat' });
});
el.btnEquip.addEventListener('click', equipSelected);
el.btnSide.addEventListener('click', () => {
  const open = el.side.classList.toggle('open');
  el.btnSide.setAttribute('aria-expanded', String(open));
});

el.board.addEventListener('pointermove', (e) => {
  hover = e.pointerType === 'mouse' ? renderer.tileFromEvent(e) : null;
});
el.board.addEventListener('pointerleave', () => {
  hover = null;
});
el.board.addEventListener('click', (e) => {
  if (!run || run.state.status !== 'running') return;
  const tile = renderer.tileFromEvent(e);
  if (!tile) return;
  if (selectedHand) {
    const res = act({ type: 'place', card: selectedHand.index, x: tile.x, y: tile.y });
    if (res.ok) {
      clearHandSelection();
      defaultDetail();
      renderLists(true);
    }
    return;
  }
  const cell = run.state.board[tile.x + ',' + tile.y];
  if (cell) showDetail(cardDetail(cell.card));
});

document.addEventListener('keydown', (e) => {
  if (!run || el.play.hidden || !el.overlay.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === ' ' && e.target === document.body) {
    e.preventDefault();
    setSpeed(speed === 0 ? lastSpeed : 0);
  } else if (e.key === '1') setSpeed(1);
  else if (e.key === '2') setSpeed(2);
  else if (e.key === 'q' || e.key === 'Q') el.skill.click();
  else if (e.key === 'Escape') {
    clearHandSelection();
    selectedItem = null;
    defaultDetail();
    renderLists(true);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && run && !run.finished && speed !== 0) setSpeed(0);
});
window.addEventListener('resize', layout);
if (typeof ResizeObserver !== 'undefined')
  new ResizeObserver(layout).observe(document.querySelector('.main'));

showStart();
