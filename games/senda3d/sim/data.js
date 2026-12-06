// Datos y constantes de Senda Eterna 3D (valores del diseño del mazo completo).
// La simulación trabaja en BLOQUES de 2×2 casillas; el dibujo multiplica por BLOCK.

export const BLOCK = 2; // casillas por lado de un bloque
export const WIDTH = 16; // bloques (32 casillas)
export const HEIGHT = 10; // bloques (20 casillas)
export const MIN_LEN = 24;
export const MAX_LEN = 34;

// Bloques -> casillas (para el dibujo). Sirve para posiciones continuas.
export const blockToTile = (b) => b * BLOCK;

export const TICK_SECONDS = 0.05; // 20 ticks por segundo
export const DAY_TICKS = 300; // 15 s
export const MAX_PER_BLOCK = 5;
export const SCALE_PER_LAP = 0.1;

export const HERO = {
  maxHp: 100,
  damage: 8,
  armor: 0,
  attacksPerSecond: 1.0,
  moveSpeed: 1.25, // bloques por segundo (= 2,5 casillas/s)
  campfireHeal: 0.2, // fracción de la vida máxima al pasar por la hoguera
  levelHp: 5, // vida máxima (y actual) por nivel
};

// xp: experiencia que da; itemDrop: probabilidad de soltar un ítem
export const CREATURES = {
  arana: {
    id: 'arana',
    name: 'Araña',
    hp: 12,
    damage: 3,
    aps: 1.4,
    armor: 0,
    xp: 3,
    itemDrop: 0.35,
  },
  esqueleto: {
    id: 'esqueleto',
    name: 'Esqueleto',
    hp: 24,
    damage: 5,
    aps: 0.8,
    armor: 1,
    xp: 5,
    itemDrop: 0.5,
  },
  lobo: {
    id: 'lobo',
    name: 'Lobo',
    hp: 16,
    damage: 4,
    aps: 1.2,
    armor: 0,
    xp: 4,
    itemDrop: 0.35,
    trait: 'Manada: +10 % daño por cada otro lobo vivo en la pelea',
  },
  sapo: {
    id: 'sapo',
    name: 'Sapo venenoso',
    hp: 20,
    damage: 3,
    aps: 0.7,
    armor: 0,
    xp: 4,
    itemDrop: 0.35,
    trait: 'Al golpear envenena: 1 daño/s durante 4 s',
  },
  bandido: {
    id: 'bandido',
    name: 'Bandido',
    hp: 22,
    damage: 5,
    aps: 1.0,
    armor: 1,
    xp: 6,
    itemDrop: 0.5,
    trait: 'Al golpear, 20 % de robar el ítem más nuevo de la mochila',
  },
  arquero: {
    id: 'arquero',
    name: 'Esqueleto arquero',
    hp: 14,
    damage: 6,
    aps: 0.7,
    armor: 0,
    xp: 5,
    itemDrop: 0.4,
    trait: 'Alcance 1: se une a peleas en bloques de camino adyacentes',
  },
  cultista: {
    id: 'cultista',
    name: 'Cultista',
    hp: 18,
    damage: 3,
    aps: 0.8,
    armor: 0,
    xp: 6,
    itemDrop: 0.45,
    trait: 'Cada 3 s cura 4 a la criatura más herida de su pelea',
  },
};

export const CARD_DROP = 0.45;
export const HAND_MAX = 8;
export const BACKPACK_MAX = 16;
export const START_HAND = ['nido', 'cementerio', 'montana', 'pradera'];

export const WILD = { initialSpiders: 3, safePathBlocks: 3, dailyChance: 0.5 };

// type: 'camino' (bloque de camino libre, no la hoguera) | 'junto' (bloque libre no-camino que
// toca el camino, 8 vecinos) | 'paisaje' (cualquier bloque libre no-camino) | 'especial'.
export const CARDS = {
  nido: {
    id: 'nido',
    name: 'Nido de arañas',
    type: 'camino',
    text: 'Cada día, 60 % de que aparezca 1 Araña en ese bloque.',
  },
  cementerio: {
    id: 'cementerio',
    name: 'Cementerio',
    type: 'camino',
    text: 'Cada 2 días aparece 1 Esqueleto en ese bloque.',
  },
  guarida: {
    id: 'guarida',
    name: 'Guarida de lobos',
    type: 'camino',
    text: 'Cada 2 días aparecen 2 Lobos en ese bloque.',
  },
  pantano: {
    id: 'pantano',
    name: 'Pantano tóxico',
    type: 'camino',
    text: 'Cada día, 50 % de que aparezca 1 Sapo venenoso.',
  },
  campamento: {
    id: 'campamento',
    name: 'Campamento bandido',
    type: 'camino',
    text: 'Cada 3 días aparece 1 Bandido.',
  },
  cripta: {
    id: 'cripta',
    name: 'Cripta',
    type: 'camino',
    text: 'Cada 2 días aparece 1 Esqueleto arquero.',
  },
  altar: {
    id: 'altar',
    name: 'Altar oscuro',
    type: 'camino',
    text: 'Cada 3 días aparece 1 Cultista; las criaturas de bloques de camino adyacentes tienen +10 % vida.',
  },
  torre: {
    id: 'torre',
    name: 'Torre de vigía',
    type: 'junto',
    text: 'Cada 1,5 s dispara una flecha (6 + vuelta de daño) a la criatura más cercana en radio 2 bloques (3 si toca una Montaña).',
  },
  posada: {
    id: 'posada',
    name: 'Posada',
    type: 'junto',
    text: 'Al pasar por un bloque de camino que la toque, cura el 8 % de la vida máx. (1 vez por vuelta).',
  },
  santuario: {
    id: 'santuario',
    name: 'Santuario',
    type: 'junto',
    text: 'Al pasar a su lado, +20 % de daño durante 1 día.',
  },
  faro: {
    id: 'faro',
    name: 'Faro',
    type: 'junto',
    text: 'Las criaturas en bloques a distancia ≤ 1 hacen −15 % de daño.',
  },
  montana: {
    id: 'montana',
    name: 'Montaña',
    type: 'paisaje',
    text: '+6 vida máx. Cordillera: en un grupo de ≥ 3 Montañas conectadas, +3 extra por Montaña.',
  },
  pradera: {
    id: 'pradera',
    name: 'Pradera',
    type: 'paisaje',
    text: '+0,5 vida/s fuera de pelea. Vergel: si toca un Lago, +0,5 más.',
  },
  bosque: {
    id: 'bosque',
    name: 'Bosque',
    type: 'paisaje',
    text: '+5 % velocidad de ataque; +5 % más si toca una Pradera. Si toca un Pantano, se pudre: no da velocidad y sus Sapos sueltan ítem el 60 %.',
  },
  lago: {
    id: 'lago',
    name: 'Lago',
    type: 'paisaje',
    text: '+0,3 vida/s fuera de pelea.',
  },
  desierto: {
    id: 'desierto',
    name: 'Desierto',
    type: 'paisaje',
    text: 'Criaturas en bloques de camino a distancia ≤ 1: −10 % vida máx. El héroe: −0,2 vida/s de regeneración (mínimo 0).',
  },
  ruinas: {
    id: 'ruinas',
    name: 'Ruinas',
    type: 'paisaje',
    text: 'Cada 3 días aparece un ítem (nivel = vuelta) en la mochila.',
  },
  tormenta: {
    id: 'tormenta',
    name: 'Tormenta',
    type: 'especial',
    text: 'Se juega sobre cualquier carta colocada: la destruye (y a las criaturas de ese bloque).',
  },
  hoguera2: {
    id: 'hoguera2',
    name: 'Hoguera del viajero',
    type: 'especial',
    text: 'En un bloque de camino libre a ≥ 6 bloques de la hoguera: cura el 10 % al pasar (no cuenta vuelta).',
  },
};
export const CARD_IDS = [
  'nido',
  'cementerio',
  'guarida',
  'pantano',
  'campamento',
  'cripta',
  'altar',
  'torre',
  'posada',
  'santuario',
  'faro',
  'montana',
  'pradera',
  'bosque',
  'lago',
  'desierto',
  'ruinas',
  'tormenta',
  'hoguera2',
];
// Las especiales pesan la mitad que las demás en el botín de cartas
export const CARD_WEIGHT = (id) => (CARDS[id].type === 'especial' ? 0.5 : 1);

// Cartas de camino que generan criaturas. every: cada N días (desde el día colocada);
// chance: probabilidad (si falta, siempre).
export const SPAWNERS = {
  nido: { kind: 'arana', count: 1, every: 1, chance: 0.6 },
  cementerio: { kind: 'esqueleto', count: 1, every: 2 },
  guarida: { kind: 'lobo', count: 2, every: 2 },
  pantano: { kind: 'sapo', count: 1, every: 1, chance: 0.5 },
  campamento: { kind: 'bandido', count: 1, every: 3 },
  cripta: { kind: 'arquero', count: 1, every: 2 },
  altar: { kind: 'cultista', count: 1, every: 3 },
};

export const CARD_VALUES = {
  montanaHp: 6,
  cordilleraHp: 3,
  cordilleraMin: 3,
  praderaRegen: 0.5,
  vergelRegen: 0.5,
  lagoRegen: 0.3,
  bosqueSpeed: 0.05,
  bosquePraderaSpeed: 0.05,
  podridoItemDrop: 0.6,
  desiertoHp: 0.1,
  desiertoRegen: 0.2,
  faroDamage: 0.15,
  altarHp: 0.1,
  necropolis: 0.25,
  ruinasEveryDays: 3,
  posadaHeal: 0.08,
  santuarioDamage: 0.2,
  santuarioTicks: DAY_TICKS,
  hoguera2Heal: 0.1,
  hoguera2MinDistance: 6,
  torreCooldownTicks: 30,
  torreRadius: 2,
  torreRadiusMountain: 3,
  torreBaseDamage: 6,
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
export const RARITY_WEIGHTS = { comun: 0.7, rara: 0.25, epica: 0.05 };

export const STATS = ['damage', 'maxHp', 'armor', 'attackSpeed', 'regen'];

export const PROP_VALUE = {
  damage: (n) => 1 + n,
  maxHp: (n) => 5 * n,
  armor: (n) => Math.ceil(n / 2),
  attackSpeed: (n) => 0.04 * n,
  regen: (n) => 0.2 * n,
};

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

// Rasgos del Guerrero (se ofrecen 3 al subir de nivel)
export const TRAITS = {
  giratorio: {
    id: 'giratorio',
    name: 'Golpe giratorio',
    text: 'Cada 4.º golpe daña a todas las criaturas de la pelea.',
  },
  piel: { id: 'piel', name: 'Piel de hierro', text: '+2 armadura.' },
  sed: { id: 'sed', name: 'Sed de sangre', text: 'Recupera el 10 % del daño que hace.' },
  grito: {
    id: 'grito',
    name: 'Grito de guerra',
    text: 'Al empezar cada pelea, las criaturas hacen −20 % de daño durante 4 s.',
  },
  furia: { id: 'furia', name: 'Furia', text: '+30 % de daño con la vida por debajo del 40 %.' },
  contra: {
    id: 'contra',
    name: 'Contraataque',
    text: '15 % de devolver el golpe recibido (mismo daño, ignora armadura).',
  },
  aliento: {
    id: 'aliento',
    name: 'Segundo aliento',
    text: '1 vez por vuelta, al bajar del 20 % de vida, recupera el 30 % de la vida máx.',
  },
  carga: { id: 'carga', name: 'Carga', text: 'El primer golpe de cada pelea hace el doble.' },
};
export const TRAIT_IDS = Object.keys(TRAITS);

export const TRAIT_VALUES = {
  spinEvery: 4,
  armor: 2,
  lifesteal: 0.1,
  shoutTicks: 80,
  shoutFactor: 0.8,
  furiaBelow: 0.4,
  furiaDamage: 0.3,
  counterChance: 0.15,
  breathBelow: 0.2,
  breathHeal: 0.3,
};

// Experiencia para pasar del nivel `level` al siguiente: 20, 35, 50…
export const xpForNext = (level) => 20 + 15 * (level - 1);

export const CREATURE_VALUES = {
  packDamage: 0.1,
  poisonTicks: 80, // 4 s
  poisonEveryTicks: 20, // 1 daño por segundo
  stealChance: 0.2,
  cultistEveryTicks: 60, // 3 s
  cultistHeal: 4,
};
