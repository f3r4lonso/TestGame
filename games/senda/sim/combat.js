// Combate automático, botín, veneno y jefe. Módulo puro: solo usa el PRNG del estado.
//
// Forma en el estado:
//   fight = { enemies: Enemy[], allies: Ally[], timers, doubleLoot }
//     timers.hero, timers[uid] (enemigos) y timers['a' + uid] (aliados): segundos hasta el
//     siguiente ataque. Cada tick resta 0,1 s; quien llega a 0 ataca y se recarga con 1 / velocidad.
//   poison = { dmgPerSec, left, elapsed }   (en ticks; null cuando no hay veneno)
import { nextFloat, nextInt } from './rng.js';
import { CARDS, DROP, FIGHT_MAX_ENEMIES, TICK_MS } from './data.js';
import { addCard, enemyDamageMultiplier, heroStats, makeEnemy } from './cards.js';
import { bringSpirits, onEnemyKilled, onHeroHit, saveSpirits } from './heroes.js';
import { addItem, rollItem } from './items.js';

const DT = TICK_MS / 1000;
const EPS = 1e-9;
const BELL_RADIUS = 2;

const round2 = (v) => Math.round(v * 100) / 100;
const round6 = (v) => Math.round(v * 1e6) / 1e6;
const interval = (speed) => 1 / speed;

// ---------- Inicio de la pelea ----------

// Se llama cuando el héroe entra en una casilla. Reúne a los enemigos de la casilla y de las
// adyacentes (máx. 5) o, si la casilla tiene una Campana, de las 2 casillas más cercanas.
export function startFight(state) {
  if (state.fight || state.status !== 'running') return;
  const path = state.map.path;
  const n = path.length;
  const idx = state.pos;
  const wrap = (i) => ((i % n) + n) % n;
  const tile = path[idx];
  const cell = state.board[tile.x + ',' + tile.y];
  const bell = !!cell && cell.card === 'campana';
  const own = (state.enemies && state.enemies[idx]) || [];
  if (own.length === 0 && !bell) return;

  const radius = bell ? BELL_RADIUS : 1;
  const order = [idx];
  for (let d = 1; d <= radius; d++) order.push(wrap(idx + d), wrap(idx - d));

  const fight = { enemies: [], allies: [], timers: {}, doubleLoot: bell };
  fight.timers.hero = round6(interval(heroStats(state).speed));
  for (const i of order) {
    const list = state.enemies && state.enemies[i];
    if (!list) continue;
    // El jefe solo pelea si el héroe pisa su casilla.
    const keep = [];
    for (const e of list) {
      const canJoin = fight.enemies.length < FIGHT_MAX_ENEMIES && (i === idx || !e.boss);
      if (canJoin) joinFight(state, fight, e, i);
      else keep.push(e);
    }
    if (keep.length) state.enemies[i] = keep;
    else delete state.enemies[i];
  }
  if (fight.enemies.length === 0) return;
  bringSpirits(state, fight);
  state.fight = fight;
}

function joinFight(state, fight, enemy, pathIndex) {
  enemy.flags.dmgMult = enemyDamageMultiplier(state, pathIndex);
  fight.enemies.push(enemy);
  fight.timers[enemy.uid] = enemy.firstStrike ? 0 : round6(interval(enemy.speed));
}

// ---------- Golpes ----------

// El héroe golpea a un enemigo. Devuelve { hit, damage }.
export function heroAttacks(state, enemy) {
  const hs = heroStats(state);
  if (enemy.evasion > 0 && nextFloat(state) < enemy.evasion) return { hit: false, damage: 0 };
  const damage = Math.max(1, hs.dmg - enemy.armor);
  enemy.hp -= damage;
  if (hs.vamp > 0) {
    const h = state.hero;
    h.hp = Math.min(h.maxHp, round2(h.hp + damage * hs.vamp));
  }
  return { hit: true, damage };
}

// Daño de un enemigo contra un objetivo con `armor`; el Faro lo reduce y “ignora armadura” la salta.
function enemyHitDamage(enemy, armor) {
  const raw = enemy.dmg * (enemy.flags.dmgMult || 1);
  return round2(enemy.ignoreArmor ? Math.max(1, raw) : Math.max(1, raw - armor));
}

// ---------- Avance de la pelea ----------

export function combatTick(state) {
  const f = state.fight;
  if (!f) return;
  for (const k of Object.keys(f.timers)) f.timers[k] = round6(f.timers[k] - DT);

  const hs = heroStats(state);

  // Héroe.
  if (f.timers.hero <= EPS) {
    f.timers.hero = round6(f.timers.hero + interval(hs.speed));
    const target = f.enemies[0];
    if (target) {
      heroAttacks(state, target);
      afterHit(state, target);
    }
  }
  if (state.status !== 'running') return;

  // Aliados.
  for (const ally of [...f.allies]) {
    const key = 'a' + ally.uid;
    if (!(key in f.timers) || f.timers[key] > EPS) continue;
    f.timers[key] = round6(f.timers[key] + interval(ally.speed));
    const target = f.enemies[0];
    if (!target) break;
    if (target.evasion > 0 && nextFloat(state) < target.evasion) continue;
    target.hp -= Math.max(1, ally.dmg - target.armor);
    afterHit(state, target);
  }
  if (state.status !== 'running') return;

  // Enemigos.
  for (const e of [...f.enemies]) {
    if (!f.enemies.includes(e) || f.timers[e.uid] > EPS) continue;
    f.timers[e.uid] = round6(f.timers[e.uid] + interval(e.speed));
    enemyAttacks(state, f, e, hs);
    if (state.status !== 'running') return;
  }

  if (f.enemies.length === 0) {
    saveSpirits(state, f);
    state.fight = null;
  }
}

function enemyAttacks(state, f, enemy, hs) {
  const pick = f.allies.length ? nextInt(state, f.allies.length + 1) : 0;
  if (pick === 0) {
    if (hs.evasion > 0 && nextFloat(state) < hs.evasion) return;
    hurtHero(state, enemyHitDamage(enemy, hs.armor));
    onHeroHit(state);
    return;
  }
  const ally = f.allies[pick - 1];
  ally.hp = round2(ally.hp - enemyHitDamage(enemy, ally.armor || 0));
  if (ally.hp <= 0) {
    f.allies.splice(pick - 1, 1);
    delete f.timers['a' + ally.uid];
  }
}

export function hurtHero(state, amount) {
  const h = state.hero;
  h.hp = round2(h.hp - amount);
  if (h.hp <= 0) {
    h.hp = 0;
    state.status = 'dead';
    state.fight = null;
  }
}

// Tras un golpe a un enemigo: muerte (con posible resurrección) o cambio de fase del jefe.
export function afterHit(state, enemy) {
  const f = state.fight;
  if (enemy.hp <= 0) {
    if (enemy.revive && !enemy.flags.revived) {
      enemy.flags.revived = true;
      enemy.hp = Math.max(1, Math.round(enemy.maxHp * enemy.revive.hpFraction));
      return;
    }
    f.enemies.splice(f.enemies.indexOf(enemy), 1);
    delete f.timers[enemy.uid];
    if (enemy.onDeathPoison) {
      state.poison = {
        dmgPerSec: enemy.onDeathPoison.dmgPerSec,
        left: Math.round(enemy.onDeathPoison.seconds / DT),
        elapsed: 0,
      };
    }
    onKill(state, enemy, { doubleLoot: f.doubleLoot });
    onEnemyKilled(state);
    if (enemy.boss) {
      state.status = 'won';
      state.fight = null;
    }
    return;
  }
  const p2 = enemy.phase2;
  if (p2 && !enemy.flags.phase2 && enemy.hp <= enemy.maxHp * p2.atHpFraction) {
    enemy.flags.phase2 = true;
    for (const kind of p2.summon) {
      const s = makeEnemy(state, kind);
      s.flags.dmgMult = enemy.flags.dmgMult;
      f.enemies.push(s);
      f.timers[s.uid] = round6(interval(s.speed));
    }
  }
}

// ---------- Veneno ----------

// Se llama cada tick, también fuera de combate: 1 de daño por segundo.
export function poisonTick(state) {
  const p = state.poison;
  if (!p) return;
  p.elapsed++;
  p.left--;
  if (p.elapsed % Math.round(1 / DT) === 0) hurtHero(state, p.dmgPerSec);
  if (p.left <= 0) state.poison = null;
}

// ---------- Botín ----------

// Botín de objetos: una tirada de 35 %; si cae, `times` objetos del nivel del enemigo
// (la Campana dobla el botín).
function dropItems(state, enemy, times) {
  if (nextFloat(state) >= DROP.item) return;
  for (let i = 0; i < times; i++) addItem(state, rollItem(state, enemy.level || state.lap));
}

// Recursos, carta (60 %; garantizada en élites) y tirada de objeto. La Campana dobla el botín.
export function onKill(state, enemy, { doubleLoot = false } = {}) {
  const times = doubleLoot ? 2 : 1;
  state.resources += enemy.resources * times;
  if (enemy.elite || nextFloat(state) < DROP.card) {
    const pool = Object.keys(CARDS);
    for (let i = 0; i < times; i++) addCard(state, pool[nextInt(state, pool.length)]);
  }
  dropItems(state, enemy, times);
}
