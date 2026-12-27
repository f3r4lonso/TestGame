// Criaturas y pelea en el camino (coordenadas en bloques).
import { nextFloat } from './rng.js';
import {
  CREATURES,
  MAX_PER_BLOCK,
  SCALE_PER_LAP,
  TICK_SECONDS,
  CARD_DROP,
  CARD_VALUES,
  CREATURE_VALUES,
  TRAIT_VALUES,
} from './data.js';
import { heroStats, hasTrait, rottenSwampAt } from './stats.js';
import { touches8, cheb, loopDistance } from './map.js';
import { rollItem, giveItem, giveCard, returnItem } from './loot.js';
import { healHero, damageHero, gainXp, heroBlow } from './hero.js';
import { loopOf } from './loop.js';

export function creaturesAt(state, pathIndex) {
  return loopOf(state).creatures.filter((c) => c.pathIndex === pathIndex);
}

// Arqueros en los bloques vecinos del camino (±1) que se unen a la pelea del bloque `pathIndex`
export function adjacentArchers(state, pathIndex) {
  const n = loopOf(state).map.path.length;
  const prev = (pathIndex - 1 + n) % n;
  const next = (pathIndex + 1) % n;
  return loopOf(state).creatures.filter(
    (c) => c.kind === 'arquero' && (c.pathIndex === prev || c.pathIndex === next),
  );
}

// Multiplicadores de vida máx. y de daño por las cartas de alrededor
function auras(state, c) {
  const cell = loopOf(state).map.path[c.pathIndex];
  let hp = 1;
  let dmg = 1;
  let dunas = 0;
  for (const t of loopOf(state).tiles) {
    if (t.card === 'altar' && touches8(cell, t)) hp += CARD_VALUES.altarHp;
    else if (t.card === 'desierto' && cheb(cell, t) <= 1) hp -= CARD_VALUES.desiertoHp;
    else if (t.card === 'faro' && cheb(cell, t) <= 1) dmg -= CARD_VALUES.faroDamage;
    else if (t.card === 'dunas') dunas++;
    else if (t.card === 'caldero' && c.kind === 'sapo' && touches8(cell, t)) {
      hp += CARD_VALUES.calderoSapoHp;
    } else if (t.card === 'losa') {
      const d = loopDistance(loopOf(state).map, c.pathIndex, t.pathIndex);
      if (d <= CARD_VALUES.losaNear) dmg -= CARD_VALUES.losaNearDamage;
      else if (d > CARD_VALUES.losaFar) dmg += CARD_VALUES.losaFarDamage;
    }
  }
  dmg -= Math.min(dunas * CARD_VALUES.dunasDamage, CARD_VALUES.dunasDamageCap);
  if (c.kind === 'esqueleto') {
    const necro = loopOf(state).tiles.some(
      (t) =>
        t.card === 'cementerio' &&
        t.pathIndex === c.pathIndex &&
        loopOf(state).tiles.some((a) => a.card === 'altar' && touches8(t, a)),
    );
    if (necro) {
      hp *= 1 + CARD_VALUES.necropolis;
      dmg *= 1 + CARD_VALUES.necropolis;
    }
  }
  return { hp: Math.max(0.1, hp), dmg: Math.max(0.1, dmg) };
}

// Recalcula vida máx. y daño de una criatura (la vida actual se conserva en proporción)
export function refreshCreature(state, c) {
  const a = auras(state, c);
  const max = c.baseHp * a.hp;
  if (max !== c.maxHp) {
    c.hp = c.hp * (max / c.maxHp);
    c.maxHp = max;
  }
  c.damage = c.baseDamage * a.dmg;
}

export function refreshCreatures(state) {
  for (const c of loopOf(state).creatures) refreshCreature(state, c);
}

// Crea una criatura en el bloque `pathIndex` del camino. Devuelve null si está lleno (5).
// Vida y daño base se escalan por la vuelta actual: x (1 + 0,10 x (vuelta - 1)).
// Bloques de camino que toca un Farol de senda: caben menos criaturas
export function blockCapacity(state, pathIndex) {
  const cell = loopOf(state).map.path[pathIndex];
  const lit = loopOf(state).tiles.some((t) => t.card === 'farol' && touches8(cell, t));
  return lit ? CARD_VALUES.farolMax : MAX_PER_BLOCK;
}

// ¿Toca el bloque de camino de la criatura una carta `card`?
const besideCard = (state, c, card) => {
  const cell = loopOf(state).map.path[c.pathIndex];
  return loopOf(state).tiles.some((t) => t.card === card && touches8(cell, t));
};

export function spawnCreature(state, kind, pathIndex) {
  if (creaturesAt(state, pathIndex).length >= blockCapacity(state, pathIndex)) return null;
  const def = CREATURES[kind];
  const scale = 1 + SCALE_PER_LAP * (loopOf(state).lap - 1);
  const hp = Math.max(1, Math.round(def.hp * scale));
  const damage = Math.max(1, Math.round(def.damage * scale));
  const cell = loopOf(state).map.path[pathIndex];
  const creature = {
    id: state.nextId++,
    kind,
    pathIndex,
    x: cell.x,
    y: cell.y,
    hp,
    maxHp: hp,
    baseHp: hp,
    damage,
    baseDamage: damage,
    aps: def.aps,
    armor: def.armor,
    cd: 1 / def.aps,
  };
  if (kind === 'bandido') creature.loot = null;
  if (kind === 'cultista') creature.skillCd = CREATURE_VALUES.cultistEveryTicks;
  loopOf(state).creatures.push(creature);
  refreshCreature(state, creature);
  state.events.push({ type: 'spawn', id: creature.id, kind, x: cell.x, y: cell.y, pathIndex });
  return creature;
}

// Botín de una criatura derrotada: carta 45 %, ítem según su tabla (Sapo de un Pantano con
// Bosque podrido: 60 %).
export function onKill(state, creature) {
  const cardRoll = nextFloat(state);
  const itemRoll = nextFloat(state);
  let itemDrop = CREATURES[creature.kind].itemDrop;
  if (creature.kind === 'sapo' && rottenSwampAt(state, creature.pathIndex)) {
    itemDrop = CARD_VALUES.podridoItemDrop;
  }
  if (besideCard(state, creature, 'campo')) itemDrop += CARD_VALUES.campoItemDrop;
  if (cardRoll < CARD_DROP) giveCard(state);
  if (itemRoll < itemDrop) giveItem(state, rollItem(state));
}

// Muerte de una criatura por daño: botín, XP, recuperación del ítem robado.
// `by`: 'hero' | 'torre' | 'contra'
export function killCreature(state, c, by = 'hero') {
  loopOf(state).creatures = loopOf(state).creatures.filter((o) => o !== c);
  state.stats.kills++;
  state.events.push({ type: 'death', id: c.id, by });
  if (c.loot) {
    const item = c.loot;
    c.loot = null;
    returnItem(state, item);
    state.events.push({ type: 'recover', item });
  }
  onKill(state, c);
  const arrabales = loopOf(state).tiles.filter((t) => t.card === 'arrabal').length;
  let extraXp = Math.min(arrabales * CARD_VALUES.arrabalXp, CARD_VALUES.arrabalXpCap);
  if (besideCard(state, c, 'mansion')) extraXp += CARD_VALUES.mansionXp;
  gainXp(state, CREATURES[c.kind].xp + extraXp);
}

// Golpe del héroe (a la criatura viva con menos vida; el 4.º con Golpe giratorio, a todas)
function heroStrike(state, stats, here, pathIndex) {
  const hero = state.hero;
  const events = state.events;
  let target = null;
  for (const c of here) if (!target || c.hp < target.hp) target = c;

  const raw = heroBlow(state, stats);
  const spin = hasTrait(state, 'giratorio') && hero.hits % TRAIT_VALUES.spinEvery === 0;
  const targets = spin ? [...here, ...adjacentArchers(state, pathIndex)] : [target];

  let dealt = 0;
  for (const t of targets) {
    const amount = Math.max(1, raw - t.armor);
    t.hp -= amount;
    dealt += amount;
    events.push({ type: 'hit', from: 'hero', to: t.id, amount });
  }
  hero.attackCd += 1 / stats.attacksPerSecond;
  if (hasTrait(state, 'sed')) healHero(state, dealt * TRAIT_VALUES.lifesteal, 'sed');
  for (const t of targets) if (t.hp <= 0) killCreature(state, t, 'hero');
}

// Efectos al golpear al héroe. Devuelve nada; puede matar a la criatura (contraataque).
function onCreatureHit(state, c, amount) {
  const events = state.events;
  const hero = state.hero;
  if (c.kind === 'sapo') {
    hero.poison = { ticksLeft: CREATURE_VALUES.poisonTicks };
    events.push({ type: 'poison', ticksLeft: CREATURE_VALUES.poisonTicks });
  } else if (c.kind === 'bandido') {
    const roll = nextFloat(state);
    if (roll < CREATURE_VALUES.stealChance && !c.loot && state.backpack.length > 0) {
      c.loot = state.backpack.pop();
      events.push({ type: 'steal', id: c.id, item: c.loot });
    }
  }
  if (hasTrait(state, 'contra') && nextFloat(state) < TRAIT_VALUES.counterChance) {
    c.hp -= amount; // mismo daño, ignora armadura
    events.push({ type: 'hit', from: 'hero', to: c.id, amount, counter: true });
    if (c.hp <= 0) killCreature(state, c, 'contra');
  }
}

// Un tick de pelea en el bloque del héroe. Devuelve true si el héroe sigue vivo.
export function fightTick(state, pathIndex) {
  const hero = state.hero;
  const stats = heroStats(state);

  if (hero.fightBlock !== pathIndex) {
    hero.fightBlock = pathIndex;
    hero.charge = hasTrait(state, 'carga');
    hero.shout = hasTrait(state, 'grito') ? TRAIT_VALUES.shoutTicks : 0;
  }

  hero.attackCd -= TICK_SECONDS;
  if (hero.attackCd <= 1e-9) {
    const here = creaturesAt(state, pathIndex);
    if (here.length > 0) heroStrike(state, stats, here, pathIndex);
  }

  // Cada criatura viva de la pelea ataca según su velocidad (las del bloque y los arqueros vecinos)
  const here = creaturesAt(state, pathIndex);
  if (here.length > 0) {
    const archers = adjacentArchers(state, pathIndex);
    const wolves = here.filter((c) => c.kind === 'lobo').length;
    const group = loopOf(state).creatures.filter((c) => here.includes(c) || archers.includes(c));
    for (const c of group) {
      if (c.hp <= 0) continue;
      c.cd -= TICK_SECONDS;
      if (c.cd > 1e-9) continue;
      let mult = 1;
      if (c.kind === 'lobo') mult += CREATURE_VALUES.packDamage * (wolves - 1);
      if (hero.shout > 0) mult *= TRAIT_VALUES.shoutFactor;
      if (hero.forja > 0) {
        hero.forja--;
        mult *= 1 - CARD_VALUES.fraguaReduction;
      }
      const amount = Math.max(1, c.damage * mult - stats.armor);
      c.cd += 1 / c.aps;
      state.events.push({ type: 'hit', from: c.id, to: 'hero', amount });
      if (!damageHero(state, amount)) return false;
      // Mansión carmesí: la criatura recupera parte del daño que hace
      if (c.hp > 0 && c.hp < c.maxHp && besideCard(state, c, 'mansion')) {
        const healed = Math.min(c.maxHp - c.hp, amount * CARD_VALUES.mansionLifesteal);
        c.hp += healed;
        state.events.push({ type: 'heal', source: 'mansion', to: c.id, amount: healed });
      }
      onCreatureHit(state, c, amount);
    }

    // Cultistas: cada 3 s curan 4 a la criatura más herida de la pelea
    for (const c of here) {
      if (c.kind !== 'cultista' || c.hp <= 0) continue;
      c.skillCd--;
      if (c.skillCd > 0) continue;
      let target = null;
      let worst = 1e-9;
      for (const o of creaturesAt(state, pathIndex)) {
        const missing = o.maxHp - o.hp;
        if (missing > worst) {
          worst = missing;
          target = o;
        }
      }
      if (target) {
        const amount = Math.min(CREATURE_VALUES.cultistHeal, worst);
        target.hp += amount;
        c.skillCd = CREATURE_VALUES.cultistEveryTicks;
        state.events.push({ type: 'heal', source: 'cultista', id: c.id, to: target.id, amount });
      }
    }
  }
  supportTick(state, pathIndex);
  if (hero.shout > 0) hero.shout--;
  return true;
}

// Daño de una carta a una criatura (ignora armadura si `pure`); puede matarla.
function cardStrike(state, from, c, raw, pure = false) {
  const amount = Math.max(1, pure ? raw : raw - c.armor);
  c.hp -= amount;
  state.events.push({ type: 'hit', from, to: c.id, amount });
  if (c.hp <= 0) killCreature(state, c, from);
}

// Apoyo de las cartas en la pelea del bloque `pathIndex`: Empalizada, Tridente y Árbol de fauces
function supportTick(state, pathIndex) {
  const loop = loopOf(state);
  const cell = loop.map.path[pathIndex];
  let guards = 0;
  for (const t of loop.tiles) {
    const here = creaturesAt(state, pathIndex);
    if (!here.length) break;
    if (t.card === 'empalizada' && touches8(cell, t)) {
      if (guards >= CARD_VALUES.empalizadaMax) continue;
      guards++;
      t.cd = (t.cd ?? 0) - 1;
      if (t.cd > 0) continue;
      t.cd = CARD_VALUES.empalizadaTicks;
      const weakest = here.reduce((a, b) => (b.hp < a.hp ? b : a));
      cardStrike(state, 'empalizada', weakest, CARD_VALUES.empalizadaDamage + loop.lap);
    } else if (t.card === 'tridente' && cheb(cell, t) <= CARD_VALUES.tridenteRange) {
      t.cd = (t.cd ?? 0) - 1;
      if (t.cd > 0) continue;
      t.cd = CARD_VALUES.tridenteTicks;
      const strongest = here.reduce((a, b) => (b.hp > a.hp ? b : a));
      const raw = CARD_VALUES.tridenteDamage + CARD_VALUES.tridentePerLap * loop.lap;
      state.events.push({ type: 'bolt', x: t.x, y: t.y, to: strongest.id });
      cardStrike(state, 'tridente', strongest, raw, true);
    }
  }
  // Árbol de fauces: remata a las criaturas malheridas de los bloques que toca
  if (loop.tiles.some((t) => t.card === 'arbol' && touches8(cell, t))) {
    for (const c of creaturesAt(state, pathIndex)) {
      if (c.hp > 0 && c.hp < c.maxHp * CARD_VALUES.arbolFinish) {
        state.events.push({ type: 'hit', from: 'arbol', to: c.id, amount: c.hp });
        c.hp = 0;
        killCreature(state, c, 'arbol');
      }
    }
  }
}
