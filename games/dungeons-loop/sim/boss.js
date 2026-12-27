// Duelo con un jefe: un motor para todos, movido por los datos de boss-data.js. Lo usan el
// enlace (Guardián) y el camino del bucle. No sabe de botín: lo reparte quien lo llama.
import { nextFloat } from './rng.js';
import { TICK_SECONDS, CARDS, CARD_IDS, CARD_VALUES, TRAIT_VALUES } from './data.js';
import { BOSS, BOSSES, ADDS } from './boss-data.js';
import { heroStats, hasTrait } from './stats.js';
import { healHero, damageHero, heroBlow } from './hero.js';
import { loopOf } from './loop.js';

const DONE = 1e-9;
const NEVER = 1e9; // s: más de lo que dura cualquier duelo

export function createBoss(state, id, scale = 1) {
  const def = BOSSES[id];
  const hp = Math.round(def.hp * scale);
  return {
    id,
    hp,
    maxHp: hp,
    damage: Math.round(def.damage * scale),
    armor: def.armor,
    baseArmor: def.armor,
    shed: def.shed ?? 0, // pierde 1 de armadura cada `shed` golpes del héroe
    struck: 0, // golpes del héroe recibidos
    aps: def.aps,
    xp: Math.round(def.xp * scale),
    powers: structuredClone(def.powers),
    cd: 1 / def.aps, // segundos hasta su próximo ataque
    hits: 0, // ataques dados (poder 1)
    cast: 0, // segundos de aviso que le quedan (0 = no prepara nada)
    castPower: 0, // 1 | 2 | 3 mientras avisa
    rest: 0, // recuperación tras un poder
    cd2: BOSS.cooldown, // segundos hasta el poder 2
    used3: false,
    haste: 0, // fracción extra de velocidad de ataque, durante hasteFor segundos
    hasteFor: 0,
    muted: null, // carta de paisaje anulada durante mutedFor segundos (ver heroStats)
    mutedFor: 0,
    slow: 0, // fracción de velocidad de ataque que pierde el héroe, durante slowFor (ver heroStats)
    slowFor: 0,
    rage: 0, // fracción extra de daño propio, durante rageFor
    rageFor: 0,
    venom: null, // { damage, pulses, cd, source }: veneno o quemadura sobre el héroe, un pulso por segundo
    ward: 0, // fracción del daño que no recibe, durante wardFor
    reflect: 0, // fracción del daño de cada golpe del héroe que le devuelve mientras tanto
    wardFor: 0,
    sunder: 0, // armadura que pierde el héroe, durante sunderFor (ver heroStats)
    sunderFor: 0,
    soft: 0, // fracción que pierde el daño de su arma, durante softFor (ver heroStats)
    softFor: 0,
    drought: 0, // fracción que pierden las curas y la regeneración del héroe, durante droughtFor
    droughtFor: 0,
    buried: 0, // segundos que le quedan bajo tierra: nadie puede golpearlo
    temper: 0, // fracción extra de daño propio hasta el final
    tempers: 0, // veces que se ha reforjado
    volley: null, // { mults, gap, cd, magic, power }: golpes de un poder que aún no han llegado
    harvest: null, // { kind, heal, left }: cura aplazada por cada invocación `kind` que siga viva
    adds: [], // invocaciones vivas: { id, kind, hp, maxHp, damage, aps, armor, cd }
    started: false,
  };
}

const push = (state, ev) => state.events.push(ev);

// ---- Golpes ----

function removeDeadAdds(state, boss) {
  for (const a of boss.adds) if (a.hp <= 0) push(state, { type: 'addDeath', id: a.id });
  boss.adds = boss.adds.filter((a) => a.hp > 0);
}

// Daño que recibe el jefe o una invocación, ya descontada su protección
function hurt(target, amount) {
  const dealt = amount * (1 - (target.ward ?? 0));
  target.hp -= dealt;
  return dealt;
}

// Golpe del héroe: al que menos vida tenga (el jefe o una invocación); el 4.º con Golpe
// giratorio, a todos. Devuelve false si el héroe muere (Cerrojo ardiente devuelve daño).
function heroStrike(state, stats, boss) {
  const hero = state.hero;
  const everyone = boss.buried ? boss.adds : [boss, ...boss.adds];
  if (!everyone.length) {
    hero.attackCd = 0; // espera a que salga
    return true;
  }
  const raw = heroBlow(state, stats);
  const spin = hasTrait(state, 'giratorio') && hero.hits % TRAIT_VALUES.spinEvery === 0;
  const targets = spin ? everyone : [everyone.reduce((a, b) => (b.hp < a.hp ? b : a))];
  let dealt = 0;
  for (const t of targets) {
    const amount = hurt(t, Math.max(1, raw - t.armor));
    dealt += amount;
    push(state, { type: 'hit', from: 'hero', to: t === boss ? 'boss' : t.id, amount });
  }
  hero.attackCd += 1 / stats.attacksPerSecond;
  if (hasTrait(state, 'sed')) healHero(state, dealt * TRAIT_VALUES.lifesteal, 'sed');
  removeDeadAdds(state, boss);
  if (boss.shed && targets.includes(boss) && ++boss.struck % boss.shed === 0 && boss.armor > 0 && boss.hp > 0) {
    boss.armor--;
    push(state, { type: 'bossArmor', armor: boss.armor, change: -1 });
  }
  if (!boss.reflect || boss.hp <= 0 || !targets.includes(boss)) return true;
  const back = (Math.max(1, raw - boss.armor) * (1 - boss.ward)) * boss.reflect;
  push(state, { type: 'hit', from: 'boss', to: 'hero', amount: back, hpBefore: hero.hp, power: 3, reflect: true });
  return damageHero(state, back);
}

// Golpe del jefe o de una invocación (`who`). Devuelve false si el héroe muere.
function strikeHero(state, stats, boss, who, { mult = 1, magic = false, power = 0 } = {}) {
  const hero = state.hero;
  if (who === boss) mult *= 1 + boss.rage + boss.temper;
  if (hero.shout > 0) mult *= TRAIT_VALUES.shoutFactor;
  if (hero.forja > 0) {
    hero.forja--;
    mult *= 1 - CARD_VALUES.fraguaReduction;
  }
  const amount = Math.max(1, who.damage * mult - (magic ? 0 : stats.armor));
  const id = who === boss ? 'boss' : who.id;
  const ev = { type: 'hit', from: id, to: 'hero', amount, hpBefore: hero.hp };
  if (power) ev.power = power;
  push(state, ev);
  if (!damageHero(state, amount)) return false;
  if (hasTrait(state, 'contra') && nextFloat(state) < TRAIT_VALUES.counterChance) {
    const back = hurt(who, amount); // mismo daño, ignora armadura
    push(state, { type: 'hit', from: 'hero', to: id, amount: back, counter: true });
  }
  return true;
}

// ---- Poderes ----

// Añade hasta `count` invocaciones (o las que falten para `upTo`) sin pasar del máximo vivo
function summon(state, boss, { kind, count, upTo }) {
  const def = ADDS[kind];
  if (upTo) count = upTo - boss.adds.filter((a) => a.kind === kind).length;
  const adds = [];
  for (let i = 0; i < count && boss.adds.length < BOSS.maxAdds; i++) {
    const hp = Math.max(1, Math.round(boss.maxHp * def.hpPct));
    const add = {
      id: state.nextId++,
      kind,
      hp,
      maxHp: hp,
      damage: boss.damage * def.dmgPct,
      aps: def.aps,
      armor: def.armor,
      cd: 1 / def.aps,
    };
    boss.adds.push(add);
    adds.push({ id: add.id, kind });
  }
  if (adds.length) push(state, { type: 'bossSummon', adds });
}

// Lo que hacen los poderes además de golpear o invocar. `fx` son los datos del poder. Devuelven
// false si el héroe muere.
const EFFECTS = {
  // Anula la carta de paisaje más repetida del bucle (empate: orden del mazo)
  anular(state, boss, { seconds }) {
    const count = (id) => loopOf(state).tiles.filter((t) => t.card === id).length;
    let card = null;
    let most = 0;
    for (const id of CARD_IDS) {
      if (CARDS[id].type !== 'paisaje') continue;
      const n = count(id);
      if (n > most) {
        most = n;
        card = id;
      }
    }
    if (!card) return;
    boss.muted = card;
    boss.mutedFor = seconds;
    state.hero.hp = Math.min(state.hero.hp, heroStats(state).maxHp);
    push(state, { type: 'mute', card, seconds });
  },
  // Acuden criaturas `kind` vivas del bucle, con su vida y su daño; si no hay, una invocación
  llamar(state, boss, { kind, fallback }) {
    const loop = loopOf(state);
    const room = BOSS.maxAdds - boss.adds.length;
    const called = loop.creatures.filter((c) => c.kind === kind).slice(0, room);
    if (!called.length) {
      summon(state, boss, { kind: fallback, count: 1 });
      return;
    }
    loop.creatures = loop.creatures.filter((c) => !called.includes(c));
    for (const { id, hp, maxHp, damage, aps, armor } of called) {
      boss.adds.push({ id, kind, hp, maxHp, damage, aps, armor, cd: 1 / aps });
    }
    push(state, { type: 'bossSummon', adds: called.map(({ id, x, y }) => ({ id, kind, x, y })) });
  },
  // Se cura y ataca más rápido un rato
  impulso(state, boss, { heal, haste, seconds }) {
    const amount = Math.min(boss.maxHp - boss.hp, boss.maxHp * heal);
    boss.hp += amount;
    boss.haste = haste;
    boss.hasteFor = seconds;
    push(state, { type: 'heal', to: 'boss', source: 'impulso', amount });
  },
  // El héroe ataca más despacio un rato
  lentitud(state, boss, { pct, seconds }) {
    boss.slow = pct;
    boss.slowFor = seconds;
  },
  // Sus invocaciones atacan ya, más fuerte; sin ninguna, es él quien pega más un rato
  azuzar(state, boss, { mult, rage, seconds }) {
    if (!boss.adds.length) {
      boss.rage = rage;
      boss.rageFor = seconds;
      return true;
    }
    const stats = heroStats(state);
    for (const a of [...boss.adds]) {
      a.cd = 1 / a.aps;
      if (!strikeHero(state, stats, boss, a, { mult })) return false;
    }
    removeDeadAdds(state, boss);
    return true;
  },
  // Veneno o quemadura propios: una fracción de su daño por segundo, sin contar la armadura
  veneno(state, boss, { pct, seconds, source = 'veneno' }) {
    boss.venom = { damage: boss.damage * pct, pulses: seconds, cd: 1, source };
  },
  // Recibe menos daño y devuelve parte del que recibe
  coraza(state, boss, { block, reflect, seconds }) {
    boss.ward = block;
    boss.reflect = reflect;
    boss.wardFor = seconds;
  },
  // El héroe pierde armadura un rato
  mellar(state, boss, { armor, seconds }) {
    boss.sunder = armor;
    boss.sunderFor = seconds;
  },
  // El arma del héroe pierde parte de su daño un rato
  ablandar(state, boss, { pct, seconds }) {
    boss.soft = pct;
    boss.softFor = seconds;
  },
  // Las curas y la regeneración del héroe se recortan un rato
  sequia(state, boss, { pct, seconds }) {
    boss.drought = pct;
    boss.droughtFor = seconds;
  },
  // Recupera parte de la armadura que ha perdido
  recristalizar(state, boss, { pct }) {
    const change = Math.ceil((boss.baseArmor - boss.armor) * pct);
    if (!change) return;
    boss.armor += change;
    push(state, { type: 'bossArmor', armor: boss.armor, change });
  },
  // Se hunde: intocable y quieto un rato, y sale golpeando. `rise`: s finales en que ya brota, para
  // que el golpe caiga en el contacto del clip
  enterrar(state, boss, { mult, seconds, rise }) {
    boss.buried = seconds;
    boss.rest += seconds - rise;
    boss.volley = { mults: [mult], gap: seconds, cd: seconds, magic: false, power: 2 };
  },
  // Pega más hasta el final, y aún más si se fundió algún épico; gastadas las veces, no lo repite
  reforjar(state, boss, { pct, epic, max }) {
    boss.temper += loopOf(state).forgedEpic ? epic : pct;
    if (++boss.tempers >= max) boss.cd2 = NEVER;
  },
  // Al cabo de un rato se cura por cada invocación `kind` que siga viva
  cosecha(state, boss, { kind, heal, seconds }) {
    boss.harvest = { kind, heal, left: seconds };
  },
};

function unmute(state, boss) {
  if (!boss.muted) return;
  push(state, { type: 'unmute', card: boss.muted });
  boss.muted = null;
  boss.mutedFor = 0;
}

// Un tick de veneno o quemadura. Devuelve false si el héroe muere.
function venomTick(state, boss) {
  const v = boss.venom;
  if (!v || (v.cd -= TICK_SECONDS) > DONE) return true;
  v.cd = 1;
  if (--v.pulses === 0) boss.venom = null;
  push(state, { type: 'hit', from: v.source, to: 'hero', amount: v.damage });
  return damageHero(state, v.damage);
}

// Golpes escalonados de un poder. Devuelve false si el héroe muere.
function volleyTick(state, stats, boss) {
  const v = boss.volley;
  if (!v || (v.cd -= TICK_SECONDS) > DONE) return true;
  v.cd += v.gap;
  const mult = v.mults.shift();
  if (!v.mults.length) boss.volley = null;
  return strikeHero(state, stats, boss, boss, { mult, magic: v.magic, power: v.power });
}

function harvestTick(state, boss) {
  const h = boss.harvest;
  if (!h || (h.left -= TICK_SECONDS) > DONE) return;
  boss.harvest = null;
  const alive = boss.adds.filter((a) => a.kind === h.kind).length;
  const amount = Math.min(boss.maxHp - boss.hp, boss.maxHp * h.heal * alive);
  if (amount <= 0) return;
  boss.hp += amount;
  push(state, { type: 'heal', to: 'boss', source: 'cosecha', amount });
}

// Efectos con duración
function timers(state, boss) {
  boss.cd2 = Math.max(0, boss.cd2 - TICK_SECONDS);
  if (boss.hasteFor > 0 && (boss.hasteFor -= TICK_SECONDS) <= DONE) boss.haste = boss.hasteFor = 0;
  if (boss.slowFor > 0 && (boss.slowFor -= TICK_SECONDS) <= DONE) boss.slow = boss.slowFor = 0;
  if (boss.rageFor > 0 && (boss.rageFor -= TICK_SECONDS) <= DONE) boss.rage = boss.rageFor = 0;
  if (boss.wardFor > 0 && (boss.wardFor -= TICK_SECONDS) <= DONE) boss.ward = boss.reflect = boss.wardFor = 0;
  if (boss.sunderFor > 0 && (boss.sunderFor -= TICK_SECONDS) <= DONE) boss.sunder = boss.sunderFor = 0;
  if (boss.softFor > 0 && (boss.softFor -= TICK_SECONDS) <= DONE) boss.soft = boss.softFor = 0;
  if (boss.droughtFor > 0 && (boss.droughtFor -= TICK_SECONDS) <= DONE) boss.drought = boss.droughtFor = 0;
  if (boss.buried > 0 && (boss.buried -= TICK_SECONDS) <= DONE) boss.buried = 0;
  harvestTick(state, boss);
  if (boss.mutedFor > 0 && (boss.mutedFor -= TICK_SECONDS) <= DONE) unmute(state, boss);
}

const attackTime = (boss) => 1 / (boss.aps * (1 + boss.haste));

function startCast(state, boss, power) {
  const def = boss.powers[power - 1];
  boss.castPower = power;
  boss.cast = BOSS.casts[power - 1];
  if (power === 2) boss.cd2 = BOSS.cooldown;
  if (power === 3) boss.used3 = true;
  push(state, { type: 'bossCast', power, id: def.id, name: def.name, kind: def.kind, duration: boss.cast });
}

// Resuelve el poder que se estaba preparando. Devuelve false si el héroe muere.
function resolvePower(state, stats, boss) {
  const power = boss.castPower;
  const def = boss.powers[power - 1];
  boss.cast = 0;
  boss.castPower = 0;
  boss.rest = BOSS.rests[power - 1];
  if (power === 1) boss.cd += attackTime(boss);
  push(state, { type: 'bossPower', power, id: def.id });
  const magic = def.kind === 'magico';
  const [first, ...later] = def.hits ?? [];
  if (def.gap) boss.volley = { mults: later, gap: def.gap, cd: def.gap, magic, power };
  for (const mult of def.gap ? [first] : (def.hits ?? [])) {
    if (!strikeHero(state, stats, boss, boss, { mult, magic, power })) return false;
    if (boss.hp <= 0) return true; // el Contraataque lo ha matado
  }
  if (def.delay) state.hero.attackCd += def.delay;
  if (def.summon) summon(state, boss, def.summon);
  return !def.effect || EFFECTS[def.effect.type](state, boss, def.effect) !== false;
}

// Turno del jefe: termina lo que prepara, se recupera o elige (poder 3 > 2 > 1 > ataque)
function bossTurn(state, stats, boss) {
  timers(state, boss);
  if (!venomTick(state, boss) || !volleyTick(state, stats, boss)) return false;
  if (boss.hp <= 0) return true; // un Contraataque lo ha matado
  if (boss.cast > 0) {
    boss.cast -= TICK_SECONDS;
    return boss.cast > DONE || resolvePower(state, stats, boss);
  }
  boss.cd -= TICK_SECONDS;
  if (boss.rest > DONE) {
    boss.rest -= TICK_SECONDS;
    if (boss.rest > DONE) return true;
    boss.rest = 0; // sin restos de coma flotante: la vista mira si queda recuperación
  }
  if (!boss.used3 && boss.hp < boss.maxHp * BOSS.below) startCast(state, boss, 3);
  else if (boss.cd2 <= DONE) startCast(state, boss, 2);
  else if (boss.cd <= DONE) {
    boss.cd = Math.max(boss.cd, -TICK_SECONDS); // esperar a un poder no acumula ataques
    boss.hits++;
    if (boss.hits % BOSS.every === 0) startCast(state, boss, 1);
    else {
      boss.cd += attackTime(boss);
      return strikeHero(state, stats, boss, boss);
    }
  }
  return true;
}

function addsTurn(state, stats, boss) {
  for (const a of [...boss.adds]) {
    a.cd -= TICK_SECONDS;
    if (a.cd > DONE) continue;
    a.cd += 1 / a.aps;
    if (!strikeHero(state, stats, boss, a)) return false;
  }
  removeDeadAdds(state, boss);
  return true;
}

// Un tick de duelo: 'sigue' | 'vencido' | 'muerto' (el héroe)
export function bossTick(state, boss) {
  const hero = state.hero;
  if (!boss.started) {
    boss.started = true;
    hero.charge = hasTrait(state, 'carga');
    hero.shout = hasTrait(state, 'grito') ? TRAIT_VALUES.shoutTicks : 0;
    const { name, start } = BOSSES[boss.id];
    push(state, { type: 'bossStart', id: boss.id, name });
    if (start) summon(state, boss, start);
  }
  const stats = heroStats(state);
  hero.attackCd -= TICK_SECONDS;
  if (hero.attackCd <= DONE && !heroStrike(state, stats, boss)) return 'muerto';
  if (boss.hp > 0 && !bossTurn(state, stats, boss)) return 'muerto';
  if (boss.hp > 0 && !addsTurn(state, stats, boss)) return 'muerto';
  if (hero.shout > 0) hero.shout--;
  if (boss.hp > 0) return 'sigue';
  for (const a of boss.adds) a.hp = 0;
  removeDeadAdds(state, boss);
  unmute(state, boss);
  push(state, { type: 'bossDefeated', id: boss.id });
  return 'vencido';
}
