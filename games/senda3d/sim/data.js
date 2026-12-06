// Datos y constantes de Senda Eterna 3D (valores del diseño del MVP).

export const WIDTH = 32;
export const HEIGHT = 20;
export const MIN_LEN = 70;
export const MAX_LEN = 90;

export const TICK_SECONDS = 0.05; // 20 ticks por segundo
export const DAY_TICKS = 300; // 15 s
export const MAX_PER_TILE = 4;
export const SCALE_PER_LAP = 0.1;

export const HERO = {
  maxHp: 100,
  damage: 8,
  armor: 0,
  attacksPerSecond: 1.0,
  moveSpeed: 2.5, // casillas por segundo
  campfireHeal: 0.2, // fracción de la vida máxima al pasar por la hoguera
};

export const CREATURES = {
  arana: { id: 'arana', name: 'Araña', hp: 12, damage: 3, aps: 1.4, armor: 0, itemDrop: 0.35 },
  esqueleto: {
    id: 'esqueleto',
    name: 'Esqueleto',
    hp: 24,
    damage: 5,
    aps: 0.8,
    armor: 1,
    itemDrop: 0.5,
  },
};

export const CARD_DROP = 0.45;
export const HAND_MAX = 7;
export const BACKPACK_MAX = 16;
export const START_HAND = ['nido', 'cementerio', 'montana', 'pradera'];

export const WILD = { initialSpiders: 3, safePathTiles: 3, dailyChance: 0.5 };

// type: 'paisaje' (casilla libre junto al camino) | 'camino' (casilla libre del camino, no hoguera)
export const CARDS = {
  montana: {
    id: 'montana',
    name: 'Montaña',
    type: 'paisaje',
    text: '+6 vida máx. Si toca otra Montaña, +3 más por cada una.',
  },
  pradera: {
    id: 'pradera',
    name: 'Pradera',
    type: 'paisaje',
    text: 'El héroe recupera 0,5 vida/s mientras no pelea.',
  },
  bosque: {
    id: 'bosque',
    name: 'Bosque',
    type: 'paisaje',
    text: '+5 % velocidad de ataque. Junto a una Pradera, +5 % más.',
  },
  cementerio: {
    id: 'cementerio',
    name: 'Cementerio',
    type: 'camino',
    text: 'Cada 2 días aparece 1 Esqueleto en esa casilla.',
  },
  nido: {
    id: 'nido',
    name: 'Nido de arañas',
    type: 'camino',
    text: 'Cada día, 60 % de que aparezca 1 Araña en esa casilla.',
  },
};
export const CARD_IDS = ['nido', 'cementerio', 'montana', 'pradera', 'bosque'];

export const CARD_VALUES = {
  montanaHp: 6,
  cordilleraHp: 3,
  praderaRegen: 0.5,
  bosqueSpeed: 0.05,
  bosquePraderaSpeed: 0.05,
  cementerioEveryDays: 2,
  nidoChance: 0.6,
};

export const SLOTS = [
  'arma',
  'escudo',
  'casco',
  'armadura',
  'guantes',
  'botas',
  'anillo',
  'amuleto',
];

export const RARITIES = ['comun', 'rara', 'epica'];
export const RARITY_PROPS = { comun: 1, rara: 2, epica: 3 };
export const RARITY_WEIGHTS = { comun: 0.7, rara: 0.25, epica: 0.05 }; // acumulado en loot.js

export const STATS = ['damage', 'maxHp', 'armor', 'attackSpeed', 'regen'];

// Valor de cada propiedad según el nivel N del ítem
export const PROP_VALUE = {
  damage: (n) => 1 + n,
  maxHp: (n) => 5 * n,
  armor: (n) => Math.ceil(n / 2),
  attackSpeed: (n) => 0.04 * n,
  regen: (n) => 0.2 * n,
};

// Propiedades entre las que se elige la principal garantizada de cada hueco
export const MAIN_STATS = {
  arma: ['damage'],
  escudo: ['armor'],
  casco: ['maxHp', 'armor'],
  armadura: ['maxHp', 'armor'],
  guantes: ['attackSpeed'],
  botas: ['maxHp'],
  anillo: STATS,
  amuleto: STATS,
};

// Nombres en español por hueco y rareza: [común, rara, épica]
export const ITEM_NAMES = {
  arma: ['Espada de hierro', 'Espada de acero afilado', 'Hoja de las brasas'],
  escudo: ['Escudo de madera', 'Escudo reforzado', 'Égida del bastión'],
  casco: ['Casco de cuero', 'Casco rúnico', 'Yelmo del guardián'],
  armadura: ['Coraza de cuero', 'Cota de malla', 'Armadura de la senda'],
  guantes: ['Guantes de lana', 'Guanteletes de acero', 'Manoplas del torbellino'],
  botas: ['Botas gastadas', 'Botas de caminante', 'Botas del viento'],
  anillo: ['Anillo de cobre', 'Anillo de plata', 'Anillo de fuego eterno'],
  amuleto: ['Amuleto de hueso', 'Amuleto de jade', 'Amuleto del alba'],
};
