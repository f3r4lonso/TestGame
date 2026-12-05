// Cartas, losetas, apariciones, sinergias y contador del jefe.
// Módulo puro: solo usa el PRNG del estado. El estado sigue siendo JSON plano.
//
// Forma en el estado:
//   board["x,y"] = { card, x, y, placedDay }
//   enemies[pathIndex] = [Enemy, ...]   (máx. 3 por casilla; el jefe es una excepción)
//   bossSummoned = true cuando el contador llegó a 40
import { nextFloat, nextInt } from './rng.js';
import {
  BOSS_TILE_TARGET,
  CARDS,
  ELITE,
  ENEMIES,
  HAND_MAX,
  HEROES,
  LAP_SCALING,
  SPAWN_RULES,
  SYNERGIES,
  WILD_SPAWN_CHANCE,
} from './data.js';

export const MAX_ENEMIES_PER_TILE = 3;
export const EVASION_CAP = 0.3; // la evasión total del héroe nunca pasa del 30 %
const HOGUERA_MIN_DISTANCE = 5;

const keyOf = (x, y) => x + ',' + y;

// Las 8 casillas vecinas (ortogonales y diagonales).
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

function pathIndexAt(state, x, y) {
  return state.map.path.findIndex((c) => c.x === x && c.y === y);
}

function cellAt(state, x, y) {
  return state.board[keyOf(x, y)] || null;
}

function touches(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
}

function hasNeighbour(state, x, y, predicate) {
  for (const [dx, dy] of NEIGHBOURS) {
    const c = cellAt(state, x + dx, y + dy);
    if (c && predicate(c)) return true;
  }
  return false;
}

function cellsOf(state, cardId) {
  return Object.values(state.board).filter((c) => c.card === cardId);
}

// ---------- Mano ----------

// Añade una carta a la mano. Con la mano llena, la más vieja se convierte en 1 recurso.
export function addCard(state, cardId) {
  if (!CARDS[cardId]) throw new Error('carta desconocida: ' + cardId);
  state.hand.push(cardId);
  if (state.hand.length > HAND_MAX) {
    state.hand.shift();
    state.resources += 1;
  }
}

// ---------- Enemigos ----------

// Crea un enemigo con el escalado por vuelta (vida y daño × (1 + 0,12 × vuelta)).
// Con `elite: true` suma +50 % de vida. `uid` identifica al enemigo dentro de una pelea.
export function makeEnemy(state, kind, { elite = false } = {}) {
  const base = ENEMIES[kind];
  if (!base) throw new Error('enemigo desconocido: ' + kind);
  const mult = 1 + LAP_SCALING * state.lap;
  const hp = Math.max(1, Math.round(base.hp * mult * (elite ? 1 + ELITE.hpBonus : 1)));
  state.enemySeq = (state.enemySeq || 0) + 1;
  return {
    ...structuredClone(base),
    uid: state.enemySeq,
    kind,
    hp,
    maxHp: hp,
    dmg: Math.round(base.dmg * mult * 100) / 100,
    level: state.lap,
    elite,
    flags: {},
  };
}

// Aparición por loseta: tira la probabilidad de élite (5 % + 1 % por vuelta).
function spawnEnemy(state, pathIndex, kind) {
  const elite = nextFloat(state) < ELITE.base + ELITE.perLap * state.lap;
  addEnemy(state, pathIndex, makeEnemy(state, kind, { elite }));
}

export function enemiesAt(state, pathIndex) {
  return (state.enemies && state.enemies[pathIndex]) || [];
}

// Añade un enemigo a una casilla de camino. Devuelve false si está llena.
export function addEnemy(state, pathIndex, enemy, { force = false } = {}) {
  if (!state.enemies) state.enemies = {};
  const list = state.enemies[pathIndex] || (state.enemies[pathIndex] = []);
  if (!force && list.length >= MAX_ENEMIES_PER_TILE) return false;
  list.push(enemy);
  return true;
}

// ---------- Efectos de losetas ----------

// Agua = Lago o Charca en una casilla vecina.
function touchesWater(state, x, y) {
  return hasNeighbour(state, x, y, (c) => c.card === 'lago' || c.card === 'charca');
}

function huertoBonus(state, cell) {
  let hp = touchesWater(state, cell.x, cell.y) ? 4 : 2;
  // Sinergia Huerto + Lago adyacentes: el Huerto da el doble.
  if (hasNeighbour(state, cell.x, cell.y, (c) => c.card === SYNERGIES.huertoLago.cards[1])) hp *= 2;
  return hp;
}

// Torres que forman tramos rectos de 3 o más (horizontal o vertical): cada tramo da armadura extra.
function murallas(state) {
  const torres = new Set(cellsOf(state, SYNERGIES.muralla.card).map((c) => keyOf(c.x, c.y)));
  let count = 0;
  for (const k of torres) {
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ]) {
      if (torres.has(keyOf(x - dx, y - dy))) continue; // no es el inicio del tramo
      let len = 0;
      while (torres.has(keyOf(x + dx * len, y + dy * len))) len++;
      if (len >= SYNERGIES.muralla.inLine) count++;
    }
  }
  return count;
}

// Derivados del tablero (solo dependen de las losetas colocadas). Se guardan FUERA del estado,
// en una WeakMap, para que el estado siga siendo JSON plano y no cambie ningún resultado:
// son una copia memorizada de un cálculo puro. Se invalidan al colocar/destruir una loseta
// (`placeCard`) o con `invalidateDerived`; si `state.board` cambia de objeto (clon, carga)
// se recalculan solos. IMPORTANTE: mutar `state.board` fuera de `placeCard` exige llamar a
// `invalidateDerived(state)` justo después. El orden de recorrido es el del tablero, igual que sin caché.
const derivedCache = new WeakMap();

export function invalidateDerived(state) {
  derivedCache.delete(state);
}

function derived(state) {
  const hit = derivedCache.get(state);
  if (hit && hit.board === state.board) return hit;
  const d = { board: state.board, armor: 0, hp: 0, lagos: 0, murallas: 0, faros: [] };
  for (const cell of Object.values(state.board)) {
    if (cell.card === 'torre') d.armor += 1;
    else if (cell.card === 'huerto') d.hp += huertoBonus(state, cell);
    else if (cell.card === 'lago') d.lagos++;
    else if (cell.card === 'faro') d.faros.push({ x: cell.x, y: cell.y, r: faroRadius(state, cell.x, cell.y) });
  }
  d.murallas = murallas(state);
  derivedCache.set(state, d);
  return d;
}

// Estadísticas del héroe: base + losetas + equipo.
// Los objetos equipados aportan sus números en `item.stats` (claves de este mismo resultado).
export function heroStats(state) {
  const base = HEROES[state.heroId];
  const d = derived(state);
  const s = {
    maxHp: base.maxHp + d.hp,
    dmg: base.dmg,
    speed: base.speed,
    armor: base.armor + d.armor,
    evasion: base.evasion,
    vamp: base.vamp,
    regen: 0,
  };
  // Cada Lago suma 1 % de regeneración por vuelta (se suma una vez por loseta, como antes).
  for (let i = 0; i < d.lagos; i++) s.regen += 0.01 * state.lap;
  // Firmeza de la Guardiana: +1 armadura por carga.
  if (state.heroId === 'guardiana') s.armor += state.firmeza || 0;
  s.armor += d.murallas * SYNERGIES.muralla.extraArmor;
  for (const item of Object.values(state.equipment || {})) {
    if (!item || !item.stats) continue;
    for (const k of Object.keys(s)) s[k] += item.stats[k] || 0;
  }
  s.evasion = Math.min(s.evasion, EVASION_CAP);
  return s;
}

// Reaplica el máximo de vida tras cambiar las losetas o el equipo: subir el máximo sube la
// vida actual.
export function syncHero(state) {
  const maxHp = heroStats(state).maxHp;
  const h = state.hero;
  if (maxHp > h.maxHp) h.hp += maxHp - h.maxHp;
  h.maxHp = maxHp;
  h.hp = Math.min(h.hp, maxHp);
}

// Radio del Faro: 1 casilla; 2 si está junto a una Torre Rota (sinergia).
export function faroRadius(state, x, y) {
  return hasNeighbour(state, x, y, (c) => c.card === 'torre') ? 2 : 1;
}

// Multiplicador de daño de un enemigo en una casilla de camino: cada Faro en alcance resta 10 %.
export function enemyDamageMultiplier(state, pathIndex) {
  const p = state.map.path[pathIndex];
  let mult = 1;
  for (const f of derived(state).faros) {
    const dist = Math.max(Math.abs(p.x - f.x), Math.abs(p.y - f.y));
    if (dist <= f.r) mult *= 0.9;
  }
  return Math.round(mult * 1000) / 1000;
}

// ---------- Colocación ----------

function validate(state, cardId, x, y) {
  const inside = Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0;
  if (cardId === 'olvido') {
    if (!inside || !cellAt(state, x, y)) return 'no hay loseta que destruir';
    return null;
  }
  if (!inside || x >= state.map.width || y >= state.map.height) return 'fuera de la cuadrícula';
  if (cellAt(state, x, y)) return 'casilla ocupada';
  const idx = pathIndexAt(state, x, y);
  const onPath = idx >= 0;
  const kind = CARDS[cardId].kind;
  if (kind === 'camino' || cardId === 'campana' || cardId === 'hoguera') {
    if (!onPath) return 'solo sobre el camino';
    if (idx === 0) return 'la hoguera no se puede ocupar';
    if (cardId === 'hoguera') {
      const n = state.map.path.length;
      const dist = Math.min(idx, n - idx);
      if (dist < HOGUERA_MIN_DISTANCE) return 'demasiado cerca de la hoguera';
    }
    return null;
  }
  // paisaje
  if (onPath) return 'el paisaje no va sobre el camino';
  const nearPath = NEIGHBOURS.some(([dx, dy]) => pathIndexAt(state, x + dx, y + dy) >= 0);
  if (!nearPath) return 'el paisaje debe tocar el camino';
  return null;
}

export function placeCard(state, handIndex, x, y) {
  if (state.status !== 'running') return { ok: false, error: 'la expedición terminó' };
  const cardId = state.hand[handIndex];
  if (!Number.isInteger(handIndex) || cardId === undefined) return { ok: false, error: 'carta inexistente' };
  const error = validate(state, cardId, x, y);
  if (error) return { ok: false, error };
  state.hand.splice(handIndex, 1);
  if (cardId === 'olvido') {
    delete state.board[keyOf(x, y)];
  } else {
    state.board[keyOf(x, y)] = { card: cardId, x, y, placedDay: state.day };
    state.bossCounter++;
  }
  invalidateDerived(state);
  syncHero(state);
  checkBoss(state);
  return { ok: true };
}

// Al llegar el contador a 40, el jefe espera en la hoguera (casilla 0).
function checkBoss(state) {
  if (state.bossSummoned || state.bossCounter < BOSS_TILE_TARGET) return;
  state.bossSummoned = true;
  addEnemy(state, 0, makeEnemy(state, 'cosechador'), { force: true });
}

// ---------- Apariciones diarias ----------

// Casillas de camino vecinas a una loseta de paisaje (para Huerto y Faro).
function adjacentPathIndices(state, cell) {
  const out = [];
  state.map.path.forEach((p, i) => {
    if (i !== 0 && touches(p, cell)) out.push(i);
  });
  return out;
}

// Polilla salvaje: aparece en una casilla del camino al azar (nunca la hoguera ni la casilla
// del héroe). Si la casilla elegida está llena, no aparece. Devuelve true si apareció.
export function spawnWild(state) {
  const n = state.map.path.length;
  const options = [];
  for (let i = 1; i < n; i++) if (i !== state.pos) options.push(i);
  const idx = options[nextInt(state, options.length)];
  if (enemiesAt(state, idx).length >= MAX_ENEMIES_PER_TILE) return false;
  spawnEnemy(state, idx, 'polilla');
  return true;
}

// Al crear la partida: 2 Polillas en casillas del camino distintas de path[0] y path[1].
export function spawnStartingMoths(state) {
  const n = state.map.path.length;
  for (let placed = 0; placed < 2; ) {
    const idx = 2 + nextInt(state, n - 2);
    if (enemiesAt(state, idx).length >= MAX_ENEMIES_PER_TILE) continue;
    spawnEnemy(state, idx, 'polilla');
    placed++;
  }
}

// Se llama al empezar cada día: cada loseta generadora tira su probabilidad y, al final,
// puede aparecer una Polilla salvaje.
export function spawnDaily(state) {
  spawnTiles(state);
  if (nextFloat(state) < WILD_SPAWN_CHANCE) spawnWild(state);
}

function spawnTiles(state) {
  for (const cell of Object.values(state.board)) {
    const def = CARDS[cell.card];
    const age = state.day - cell.placedDay;
    if (age <= 0) continue;
    if (def.spawn) {
      if (age % def.spawn.everyDays !== 0) continue;
      if (def.spawn.enemy === 'polilla' && hasNeighbour(state, cell.x, cell.y, (c) => c.card === 'torre')) continue;
      let chance = def.spawn.chance;
      // Una Charca junto a un Lago aparece con más frecuencia.
      if (cell.card === 'charca' && hasNeighbour(state, cell.x, cell.y, (c) => c.card === 'lago')) chance = 0.45;
      if (nextFloat(state) < chance) {
        spawnEnemy(state, pathIndexAt(state, cell.x, cell.y), def.spawn.enemy);
      }
      continue;
    }
    const rule = SPAWN_RULES[cell.card];
    if (!rule) continue;
    if (rule.minDaysPlaced && age < rule.minDaysPlaced) continue;
    const options = adjacentPathIndices(state, cell);
    if (options.length === 0) continue;
    if (nextFloat(state) < rule.chance) {
      const idx = options[nextInt(state, options.length)];
      spawnEnemy(state, idx, rule.enemy);
    }
  }
}
