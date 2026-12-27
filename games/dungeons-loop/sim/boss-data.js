// Jefes: perfiles, poderes, invocaciones y qué jefes tiene cada bucle. Solo datos: añadir un
// bucle es añadir entradas aquí (y sus modelos). Reglas comunes en docs/design/jefes.md §2.

export const BOSS = {
  every: 4, // poder 1: cada 4.º ataque
  cooldown: 12, // poder 2: cada 12 s
  below: 0.5, // poder 3: una vez, por debajo de esta fracción de vida
  casts: [0.65, 0.8, 1.2], // aviso de cada poder, en segundos
  rests: [0.55, 0.8, 1.3], // impacto + recuperación: mientras dura no empieza nada nuevo
  maxAdds: 3, // invocaciones vivas a la vez
};

// Poder: { id, name, kind, hits?: [multiplicadores], gap?: s entre esos golpes (sin él, a la vez), delay?: s que retrasa el ataque del héroe,
//          summon?: { kind, count } | { kind, upTo } (repone hasta tener `upTo`), effect?: { type, ... } (ver EFFECTS en boss.js) }
// Vida y daño medidos con scripts/balance-jefes.mjs. Los opcionales se multiplican por la vuelta.
// start: { kind, count }: invocaciones presentes desde el inicio. shed: pierde 1 de armadura cada tantos golpes.
// kind: 'fisico' (resta armadura) | 'magico' (la ignora) | 'invocacion'
export const BOSSES = {
  carnero: {
    id: 'carnero',
    name: 'Carnero de Granito',
    rig: 'carnero_granito',
    hp: 200,
    damage: 6,
    aps: 0.6,
    armor: 2,
    xp: 30,
    powers: [
      { id: 'embestida', name: 'Embestida', kind: 'fisico', hits: [2.5] },
      { id: 'pisoton', name: 'Pisotón de cantera', kind: 'fisico', hits: [1.2], delay: 0.8 },
      { id: 'alud', name: 'Alud', kind: 'invocacion', summon: { kind: 'cabrito', count: 2 } },
    ],
  },
  lenador: {
    id: 'lenador',
    name: 'Leñador Hueco',
    rig: 'lenador_hueco',
    hp: 6700,
    damage: 48,
    aps: 0.6,
    armor: 2,
    xp: 80,
    powers: [
      { id: 'tajo', name: 'Tajo de tala', kind: 'fisico', hits: [2] },
      { id: 'talar', name: 'Talar el paisaje', kind: 'magico', effect: { type: 'anular', seconds: 10 } },
      { id: 'tocones', name: 'Tocones vivos', kind: 'invocacion', summon: { kind: 'tocon', count: 3 } },
    ],
  },
  bruma: {
    id: 'bruma',
    name: 'Bruma, la Princesa Loba',
    rig: 'bruma',
    hp: 5400,
    damage: 30,
    aps: 0.8,
    armor: 0,
    xp: 80,
    powers: [
      { id: 'colmillo', name: 'Colmillo y flecha', kind: 'fisico', hits: [1, 1] },
      {
        id: 'aullido',
        name: 'Aullido de la manada',
        kind: 'invocacion',
        effect: { type: 'llamar', kind: 'lobo', fallback: 'lobo_hojas' },
      },
      {
        id: 'corazon_bosque',
        name: 'Corazón del bosque',
        kind: 'magico',
        effect: { type: 'impulso', heal: 0.15, haste: 0.3, seconds: 8 },
      },
    ],
  },
  // Bucle 2
  tejedora: {
    id: 'tejedora',
    name: 'Tejedora Anciana',
    rig: 'tejedora_anciana',
    hp: 264,
    damage: 9,
    aps: 0.6,
    armor: 2,
    xp: 30,
    powers: [
      { id: 'aguja', name: 'Aguja doble', kind: 'fisico', hits: [1.1, 1.1] },
      { id: 'hilo', name: 'Hilo pegajoso', kind: 'magico', effect: { type: 'lentitud', pct: 0.35, seconds: 5 } },
      { id: 'crias', name: 'Saco de crías', kind: 'invocacion', summon: { kind: 'aranita', count: 3 } },
    ],
  },
  montero: {
    id: 'montero',
    name: 'Montero Pálido',
    rig: 'montero_palido',
    hp: 7300,
    damage: 43,
    aps: 0.7,
    armor: 2,
    xp: 120,
    start: { kind: 'bestia', count: 2 },
    powers: [
      { id: 'disparo', name: 'Disparo marcado', kind: 'fisico', hits: [1.8] },
      {
        id: 'cuerno',
        name: 'Toque de cuerno',
        kind: 'magico',
        effect: { type: 'azuzar', mult: 1.3, rage: 0.2, seconds: 6 },
      },
      { id: 'jauria', name: 'Última jauría', kind: 'invocacion', summon: { kind: 'bestia', upTo: 2 } },
    ],
  },
  micelio: {
    id: 'micelio',
    name: 'Rey Micelio',
    rig: 'rey_micelio',
    hp: 6300,
    damage: 27,
    aps: 0.5,
    armor: 0,
    xp: 120,
    powers: [
      { id: 'sombrero', name: 'Mazazo de sombrero', kind: 'fisico', hits: [2] },
      { id: 'esporas', name: 'Nube de esporas', kind: 'magico', effect: { type: 'veneno', pct: 0.3, seconds: 5 } },
      {
        id: 'red_vida',
        name: 'Red de vida',
        kind: 'invocacion',
        summon: { kind: 'seta', count: 3 },
        effect: { type: 'cosecha', kind: 'seta', heal: 0.06, seconds: 8 },
      },
    ],
  },
  // Bucle 3
  portero: {
    id: 'portero',
    name: 'Portero de Brasas',
    rig: 'portero_brasas',
    hp: 316,
    damage: 8,
    aps: 0.6,
    armor: 3,
    xp: 30,
    powers: [
      { id: 'llavazo', name: 'Llavazo', kind: 'fisico', hits: [2.2] },
      {
        id: 'puerta',
        name: 'Puerta abierta',
        kind: 'magico',
        hits: [0.8],
        effect: { type: 'veneno', source: 'quemadura', pct: 0.25, seconds: 4 },
      },
      {
        id: 'cerrojo',
        name: 'Cerrojo ardiente',
        kind: 'magico',
        effect: { type: 'coraza', block: 0.5, reflect: 0.1, seconds: 6 },
      },
    ],
  },
  fundidor: {
    id: 'fundidor',
    name: 'Fundidor',
    rig: 'fundidor',
    hp: 12400,
    damage: 55,
    aps: 0.6,
    armor: 2,
    xp: 160,
    powers: [
      { id: 'tenaza', name: 'Tenaza', kind: 'fisico', hits: [1.6], effect: { type: 'mellar', armor: 2, seconds: 6 } },
      { id: 'arma_roja', name: 'Arma al rojo', kind: 'magico', effect: { type: 'ablandar', pct: 0.4, seconds: 6 } },
      { id: 'colada', name: 'Colada', kind: 'magico', hits: [0.8, 0.8, 0.9], gap: 0.3 },
    ],
  },
  forjadora: {
    id: 'forjadora',
    name: 'Forjadora Cautiva',
    rig: 'forjadora_cautiva',
    hp: 2050,
    damage: 12,
    aps: 0.7,
    armor: 2,
    xp: 160,
    powers: [
      { id: 'martillos', name: 'Cuatro martillos', kind: 'fisico', hits: [0.6, 0.6, 0.6, 0.6], gap: 0.1 },
      { id: 'reforjar', name: 'Reforjar', kind: 'magico', effect: { type: 'reforjar', pct: 0.15, epic: 0.25, max: 2 } },
      { id: 'armas', name: 'Armas sin dueño', kind: 'invocacion', summon: { kind: 'arma_viva', count: 3 } },
    ],
  },
  // Bucle 4
  coloso: {
    id: 'coloso',
    name: 'Coloso de Sal',
    rig: 'coloso_sal',
    hp: 215,
    damage: 9,
    aps: 0.5,
    armor: 12,
    shed: 5,
    xp: 30,
    powers: [
      { id: 'puno', name: 'Puño de bloque', kind: 'fisico', hits: [2.3] },
      { id: 'polvo', name: 'Polvo de sal', kind: 'magico', hits: [0.7], effect: { type: 'sequia', pct: 0.5, seconds: 6 } },
      { id: 'recristalizar', name: 'Recristalizar', kind: 'magico', effect: { type: 'recristalizar', pct: 0.5 } },
    ],
  },
  sepulturero: {
    id: 'sepulturero',
    name: 'Sepulturero de Dunas',
    rig: 'sepulturero_dunas',
    hp: 10400,
    damage: 58,
    aps: 0.6,
    armor: 2,
    xp: 200,
    powers: [
      { id: 'palada', name: 'Palada', kind: 'fisico', hits: [1.8], delay: 0.5 },
      { id: 'bajo_arena', name: 'Bajo la arena', kind: 'fisico', effect: { type: 'enterrar', mult: 1.5, seconds: 2, rise: 0.15 } },
      { id: 'tumbas', name: 'Tumbas abiertas', kind: 'invocacion', summon: { kind: 'momia', count: 2 } },
    ],
  },
  reina: {
    id: 'reina',
    name: 'Reina del Espejismo',
    rig: 'reina_espejismo',
    hp: 11400,
    damage: 28,
    aps: 0.8,
    armor: 0,
    xp: 200,
    powers: [
      { id: 'rayo', name: 'Rayo reflejado', kind: 'magico', hits: [1.7] },
      { id: 'sed', name: 'Sed', kind: 'magico', effect: { type: 'sequia', pct: 1, seconds: 6 } },
      { id: 'reflejos', name: 'Corte de reflejos', kind: 'invocacion', summon: { kind: 'reflejo', count: 3 } },
    ],
  },
};

// Invocaciones: vida y daño como fracción de los del jefe
export const ADDS = {
  cabrito: { kind: 'cabrito', name: 'Cabrito de roca', rig: 'cabrito', hpPct: 0.12, dmgPct: 0.25, aps: 0.8, armor: 0 },
  tocon: { kind: 'tocon', name: 'Tocón vivo', rig: 'tocon', hpPct: 0.08, dmgPct: 0.2, aps: 0.8, armor: 0 },
  lobo_hojas: { kind: 'lobo_hojas', name: 'Lobo de hojas', rig: 'lobo_hojas', hpPct: 0.1, dmgPct: 0.3, aps: 1, armor: 0 },
  aranita: { kind: 'aranita', name: 'Arañita', rig: 'aranita', hpPct: 0.07, dmgPct: 0.2, aps: 1.2, armor: 0 },
  bestia: { kind: 'bestia', name: 'Bestia de hueso', rig: 'bestia_hueso', hpPct: 0.1, dmgPct: 0.3, aps: 0.9, armor: 0 },
  seta: { kind: 'seta', name: 'Seta viva', rig: 'seta_viva', hpPct: 0.08, dmgPct: 0.15, aps: 0.7, armor: 0 },
  arma_viva: { kind: 'arma_viva', name: 'Arma sin dueño', rig: 'arma_viva', hpPct: 0.08, dmgPct: 0.2, aps: 1, armor: 0 },
  momia: { kind: 'momia', name: 'Momia', rig: 'momia', hpPct: 0.12, dmgPct: 0.25, aps: 0.6, armor: 0 },
  // Usa el modelo de la propia Reina
  reflejo: { kind: 'reflejo', name: 'Reflejo', rig: 'reina_espejismo', hpPct: 0.05, dmgPct: 0.3, aps: 0.8, armor: 0 },
};

export const FAVORED_WEIGHT = 4; // cuánto más salen las cartas favorecidas

const LOOP_1 = {
  guardian: 'carnero', // en el enlace de salida
  mapa: { boss: 'lenador', where: 'en el campamento', goal: { type: 'cubrir', label: 'Cartas en el mapa', percent: 0.3 } },
  desafio: {
    boss: 'bruma',
    where: 'en el bosque',
    goal: { type: 'cartas', label: 'Bosque y lobos', cards: ['arboleda', 'bosque', 'guarida'], count: 20 },
    // Salen más en este bucle hasta vencer al jefe de desafío
    favored: ['arboleda', 'bosque', 'guarida'],
  },
};

const LOOP_2 = {
  guardian: 'tejedora',
  mapa: { boss: 'montero', where: 'en el campamento', goal: { type: 'cubrir', label: 'Cartas en el mapa', percent: 0.3 } },
  desafio: {
    boss: 'micelio',
    where: 'en el pantano',
    goal: { type: 'podridos', label: 'Bosques junto a un Pantano', count: 4 },
    favored: ['bosque', 'pantano'],
  },
};

const LOOP_3 = {
  guardian: 'portero',
  mapa: { boss: 'fundidor', where: 'en el campamento', goal: { type: 'cubrir', label: 'Cartas en el mapa', percent: 0.3 } },
  desafio: {
    boss: 'forjadora',
    where: 'junto a la Fragua',
    goal: { type: 'fundir', label: 'Ítems fundidos en Fraguas', count: 12 },
    favored: ['fragua'],
  },
};

const LOOP_4 = {
  guardian: 'coloso',
  mapa: { boss: 'sepulturero', where: 'en el campamento', goal: { type: 'cubrir', label: 'Cartas en el mapa', percent: 0.3 } },
  desafio: {
    boss: 'reina',
    where: 'junto a las arenas',
    goal: {
      type: 'cartas',
      label: 'Desiertos y Dunas, sin Lagos ni Ríos',
      cards: ['desierto', 'dunas'],
      without: ['lago', 'rio'],
      count: 15,
    },
    favored: ['desierto', 'dunas'],
  },
};

// Jefes de cada bucle (índice 0 = bucle 1); null = todavía sin jefes propios.
// goal.type: ver GOALS en boss-goals.js
export const LOOP_BOSSES = [LOOP_1, LOOP_2, LOOP_3, LOOP_4, null, null, null, null, null];
