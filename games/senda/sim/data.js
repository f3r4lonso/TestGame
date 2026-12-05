// Tablas y constantes de Senda Eterna (números iniciales de equilibrio).
// Solo datos: el comportamiento de cartas y combate vive en otros módulos.

export const TICK_MS = 100;
export const TICKS_PER_STEP = 5; // 1 casilla cada 0,5 s
export const STEPS_PER_DAY = 24;
export const GRID_WIDTH = 21;
export const GRID_HEIGHT = 12;
export const BOSS_TILE_TARGET = 40;
export const HAND_MAX = 8;
export const INVENTORY_MAX = 12;
export const FIGHT_MAX_ENEMIES = 5;
export const LAP_SCALING = 0.12; // vida y daño × (1 + 0,12 × vuelta)
export const CAMP_HEAL = 0.2;

// Arranque de la expedición: mano inicial (en este orden) y Polillas salvajes.
export const STARTING_HAND = ['nido', 'charca', 'osario', 'huerto'];
export const WILD_SPAWN_CHANCE = 0.6; // probabilidad diaria de una Polilla salvaje

// Fracción de recursos conservada según el final.
export const KEEP = { boss: 1, camp: 1, field: 0.6, dead: 0.3 };
export const BOSS_SCORE_BONUS = 500;
export const LAP_SCORE = 10;

// Botín
export const DROP = { card: 0.6, item: 0.35 };
export const ELITE = { base: 0.05, perLap: 0.01, hpBonus: 0.5 };

// Héroes. speed = ataques por segundo.
export const HEROES = {
  guardiana: {
    id: 'guardiana',
    name: 'Guardiana',
    hp: 120,
    maxHp: 120,
    dmg: 6,
    speed: 0.8,
    armor: 2,
    evasion: 0,
    vamp: 0,
    trait: 'firmeza',
  },
  invocador: {
    id: 'invocador',
    name: 'Invocador',
    hp: 90,
    maxHp: 90,
    dmg: 5,
    speed: 1.0,
    armor: 0,
    evasion: 0,
    vamp: 0,
    trait: 'espiritus',
  },
};

export const SPIRIT = { hp: 15, dmg: 3, speed: 1.0 };

// Enemigos. resources = recursos al derrotarlos.
export const ENEMIES = {
  polilla: { id: 'polilla', name: 'Polilla de Ceniza', hp: 10, dmg: 2, speed: 1.5, armor: 0, evasion: 0.2, resources: 2 },
  sapo: {
    id: 'sapo',
    name: 'Sapo Bilioso',
    hp: 30,
    dmg: 3,
    speed: 0.5,
    armor: 1,
    evasion: 0,
    resources: 4,
    onDeathPoison: { dmgPerSec: 1, seconds: 3 },
  },
  esqueleto: {
    id: 'esqueleto',
    name: 'Esqueleto Errante',
    hp: 18,
    dmg: 4,
    speed: 0.8,
    armor: 0,
    evasion: 0,
    resources: 4,
    revive: { times: 1, hpFraction: 0.3 },
  },
  lobo: { id: 'lobo', name: 'Lobo de Brea', hp: 20, dmg: 5, speed: 1.0, armor: 0, evasion: 0, resources: 4, firstStrike: true },
  espectro: {
    id: 'espectro',
    name: 'Espectro de Faro',
    hp: 15,
    dmg: 6,
    speed: 0.9,
    armor: 0,
    evasion: 0,
    resources: 4,
    ignoreArmor: true,
  },
  cosechador: {
    id: 'cosechador',
    name: 'El Cosechador',
    hp: 400,
    dmg: 12,
    speed: 0.7,
    armor: 3,
    evasion: 0,
    resources: 50,
    boss: true,
    phase2: { atHpFraction: 0.5, summon: ['esqueleto', 'esqueleto'] },
  },
};

// Generación por carta. Probabilidades diarias; el Faro exige días colocado.
export const SPAWN_RULES = {
  huerto: { enemy: 'lobo', chance: 0.15, adjacent: true },
  faro: { enemy: 'espectro', chance: 0.25, adjacent: true, minDaysPlaced: 5 },
};

// Las 10 cartas del mazo del MVP (spec §3.3). kind: camino | paisaje | especial.
export const CARDS = {
  nido: {
    id: 'nido',
    name: 'Nido de Polillas',
    kind: 'camino',
    spawn: { enemy: 'polilla', chance: 0.4, everyDays: 1 },
    text: 'Cada día, 40 %: aparece 1 Polilla de Ceniza.',
  },
  charca: {
    id: 'charca',
    name: 'Charca Turbia',
    kind: 'camino',
    spawn: { enemy: 'sapo', chance: 0.3, everyDays: 1 },
    text: 'Cada día, 30 %: aparece 1 Sapo Bilioso.',
  },
  osario: {
    id: 'osario',
    name: 'Osario Hueco',
    kind: 'camino',
    spawn: { enemy: 'esqueleto', chance: 1, everyDays: 3 },
    text: 'Cada 3 días: aparece 1 Esqueleto Errante.',
  },
  torre: {
    id: 'torre',
    name: 'Torre Rota',
    kind: 'paisaje',
    text: '+1 armadura al héroe; las Polillas adyacentes al camino no aparecen.',
  },
  huerto: {
    id: 'huerto',
    name: 'Huerto Salvaje',
    kind: 'paisaje',
    text: '+2 vida máx. por loseta; si toca agua, +4.',
  },
  lago: {
    id: 'lago',
    name: 'Lago Quieto',
    kind: 'paisaje',
    text: '+1 % regeneración por vuelta; potencia Huerto y Charca.',
  },
  faro: {
    id: 'faro',
    name: 'Faro de Ámbar',
    kind: 'paisaje',
    text: 'Enemigos en 1 casilla de distancia tienen −10 % daño.',
  },
  campana: {
    id: 'campana',
    name: 'Campana de Alarma',
    kind: 'especial',
    text: 'Todos los enemigos a 2 casillas se juntan en la siguiente pelea (+botín ×2).',
  },
  hoguera: {
    id: 'hoguera',
    name: 'Hoguera Menor',
    kind: 'especial',
    text: 'Segunda hoguera: cura 10 %, no cuenta como vuelta.',
  },
  olvido: {
    id: 'olvido',
    name: 'Olvido',
    kind: 'especial',
    text: 'Destruye una loseta (no resta al contador del jefe).',
  },
};

// Sinergias mínimas del MVP (spec §3.3).
export const SYNERGIES = {
  huertoLago: { cards: ['huerto', 'lago'], effect: 'el Huerto da el doble' },
  muralla: { card: 'torre', inLine: 3, extraArmor: 3 },
  faroTorre: { cards: ['faro', 'torre'], effect: 'el Faro alcanza 2 casillas en vez de 1' },
};
