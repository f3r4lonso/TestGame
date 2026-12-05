// Mecánicas propias de cada héroe y habilidades activas. Módulo puro.
//
// Forma en el estado (JSON plano):
//   firmeza           cargas de Firmeza de la Guardiana (0..10); persisten entre peleas
//   spirits           Espíritus vivos del Invocador entre peleas: { uid, hp, maxHp, dmg, speed, armor }
//   killsSinceSpirit  muertes enemigas desde el último Espíritu
//   skill             { cooldown } ticks que faltan para poder usar la habilidad
import { SPIRIT } from './data.js';
import { heroStats } from './cards.js';
import { afterHit } from './combat.js';

export const FIRMEZA_MAX = 10;
export const SPIRIT_MAX = 3;
export const SPIRIT_EVERY_KILLS = 3;
export const SKILL_COOLDOWN = { guardiana: 200, invocador: 250 };
const OFRENDA_HEAL = 0.15;

const round2 = (v) => Math.round(v * 100) / 100;
const round6 = (v) => Math.round(v * 1e6) / 1e6;

// Estado inicial de las mecánicas de héroe (lo añade createRun).
export function initHeroState(state) {
  state.firmeza = 0;
  state.spirits = [];
  state.killsSinceSpirit = 0;
  state.spiritSeq = 0;
  state.skill = { cooldown: 0 };
}

// La recarga baja 1 cada tick, también fuera de combate.
export function skillTick(state) {
  if (state.skill && state.skill.cooldown > 0) state.skill.cooldown--;
}

// La Guardiana recibe un golpe: +1 Firmeza (máx. 10).
export function onHeroHit(state) {
  if (state.heroId !== 'guardiana') return;
  state.firmeza = Math.min(FIRMEZA_MAX, (state.firmeza || 0) + 1);
}

// Una muerte enemiga: cada 3, el Invocador levanta un Espíritu (máx. 3 a la vez).
export function onEnemyKilled(state) {
  if (state.heroId !== 'invocador') return;
  state.killsSinceSpirit = (state.killsSinceSpirit || 0) + 1;
  if (state.killsSinceSpirit < SPIRIT_EVERY_KILLS) return;
  state.killsSinceSpirit = 0;
  const f = state.fight;
  if (!f || f.allies.length >= SPIRIT_MAX) return;
  state.spiritSeq = (state.spiritSeq || 0) + 1;
  joinAlly(f, { uid: 's' + state.spiritSeq, ...SPIRIT, maxHp: SPIRIT.hp, armor: 0 });
}

function joinAlly(fight, ally) {
  fight.allies.push(ally);
  fight.timers['a' + ally.uid] = round6(1 / ally.speed);
}

// Al empezar una pelea, los Espíritus vivos se unen a ella.
export function bringSpirits(state, fight) {
  for (const sp of state.spirits || []) joinAlly(fight, { ...sp });
}

// Al terminar la pelea, los supervivientes vuelven al estado (sin curarse).
export function saveSpirits(state, fight) {
  state.spirits = fight.allies.map((a) => ({
    uid: a.uid,
    hp: a.hp,
    maxHp: a.maxHp,
    dmg: a.dmg,
    speed: a.speed,
    armor: a.armor || 0,
  }));
}

// Habilidad activa. Solo en combate y con la recarga a 0.
export function useSkill(state) {
  if (state.status !== 'running') return { ok: false, error: 'la expedición terminó' };
  const f = state.fight;
  if (!f) return { ok: false, error: 'solo en combate' };
  if (state.skill.cooldown > 0) return { ok: false, error: 'en recarga' };
  if (state.heroId === 'guardiana') return contragolpe(state, f);
  if (state.heroId === 'invocador') return ofrenda(state, f);
  return { ok: false, error: 'sin habilidad' };
}

// Contragolpe: dmg × cargas al enemigo con más vida; ignora la armadura. Firmeza a 0.
function contragolpe(state, f) {
  const charges = state.firmeza || 0;
  if (charges < 1) return { ok: false, error: 'sin Firmeza' };
  const target = f.enemies.reduce((best, e) => (!best || e.hp > best.hp ? e : best), null);
  if (!target) return { ok: false, error: 'sin enemigos' };
  state.firmeza = 0;
  state.skill.cooldown = SKILL_COOLDOWN.guardiana;
  target.hp -= heroStats(state).dmg * charges;
  afterHit(state, target);
  // Si mató al último enemigo, la pelea se cierra ya (no espera al siguiente tick).
  if (state.status === 'running' && state.fight === f && f.enemies.length === 0) {
    saveSpirits(state, f);
    state.fight = null;
  }
  return { ok: true };
}

// Ofrenda: elimina los Espíritus y cura 15 % de vida máx. por cada uno.
function ofrenda(state, f) {
  const n = f.allies.length;
  if (n === 0) return { ok: false, error: 'sin Espíritus' };
  for (const a of f.allies) delete f.timers['a' + a.uid];
  f.allies = [];
  const h = state.hero;
  h.hp = Math.min(h.maxHp, round2(h.hp + OFRENDA_HEAL * h.maxHp * n));
  state.skill.cooldown = SKILL_COOLDOWN.invocador;
  return { ok: true };
}
