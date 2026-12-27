// Datos y constantes de Senda Eterna 3D (valores del diseño del mazo completo).
// La simulación trabaja en BLOQUES de 2×2 casillas; el dibujo multiplica por BLOCK.

export const BLOCK = 2; // casillas por lado de un bloque
// Mundo de 9 bucles: diseño fijo, con una forma distinta en cada uno.
// Bloques por mapa de bucle, y del marco de decorado que lo rodea (fuera del mapa jugable)
export const WORLD_MAP = { width: 25, height: 16, border: 2 };
// Bucles 1..9 en serpiente 3 × 3 (fila 0 arriba). Cada camino se da por sus esquinas, en el
// sentido de las agujas del reloj: 54 bloques los centrales (2, 5 y 8) y 42 los demás.
// `camp` es el campamento, donde llega el enlace anterior (el bucle 1 no tiene ninguno);
// `exit`, el cruce desde el que se sale hacia el siguiente. Ambos quedan a 3 bloques del borde del mapa por el que conectan.
// prettier-ignore
export const WORLD_LOOPS = [
  {
    col: 2, row: 2, camp: [9, 2], exit: [3, 7],
    corners: [[5, 2], [13, 2], [13, 11], [10, 11], [10, 9], [7, 9], [7, 11], [4, 11], [4, 9],
      [3, 9], [3, 4], [5, 4]],
  },
  {
    col: 1, row: 2, camp: [21, 7], exit: [3, 10],
    corners: [[5, 3], [19, 3], [19, 5], [21, 5], [21, 10], [19, 10], [19, 12], [3, 12], [3, 5],
      [5, 5]],
  },
  {
    col: 0, row: 2, camp: [21, 10], exit: [15, 3],
    corners: [[11, 3], [19, 3], [19, 5], [21, 5], [21, 11], [17, 11], [17, 10], [13, 10],
      [13, 11], [9, 11], [9, 5], [11, 5]],
  },
  {
    col: 0, row: 1, camp: [15, 12], exit: [21, 7],
    corners: [[12, 2], [19, 2], [19, 4], [21, 4], [21, 10], [19, 10], [19, 12], [12, 12],
      [12, 10], [10, 10], [10, 4], [12, 4]],
  },
  {
    col: 1, row: 1, camp: [3, 7], exit: [21, 10],
    corners: [[3, 4], [9, 4], [9, 6], [15, 6], [15, 4], [21, 4], [21, 11], [3, 11]],
  },
  {
    col: 2, row: 1, camp: [3, 10], exit: [8, 3],
    corners: [[3, 3], [12, 3], [12, 5], [14, 5], [14, 7], [13, 7], [13, 10], [14, 10],
      [14, 12], [5, 12], [5, 11], [3, 11]],
  },
  {
    col: 2, row: 0, camp: [8, 12], exit: [3, 6],
    corners: [[5, 2], [7, 2], [7, 3], [10, 3], [10, 2], [13, 2], [13, 10], [11, 10], [11, 12],
      [5, 12], [5, 10], [3, 10], [3, 4], [5, 4]],
  },
  {
    col: 1, row: 0, camp: [21, 6], exit: [3, 7],
    corners: [[3, 5], [7, 5], [7, 3], [17, 3], [17, 4], [21, 4], [21, 10], [18, 10], [18, 12],
      [6, 12], [6, 10], [3, 10]],
  },
  {
    col: 0, row: 0, camp: [21, 7], exit: null,
    corners: [[13, 2], [18, 2], [18, 3], [20, 3], [20, 5], [21, 5], [21, 10], [19, 10],
      [19, 12], [12, 12], [12, 10], [10, 10], [10, 4], [13, 4]],
  },
];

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

// Guardián del paso: duelo en el primer bloque de cada enlace hacia delante (paso 2.3).
// Vida, daño y XP × (1 + perLink × enlace) × (1 + perDefeat × victorias previas en ese enlace).
export const GUARDIAN = {
  name: 'Guardián del paso',
  hp: 90,
  damage: 6,
  aps: 0.6,
  armor: 2,
  xp: 30,
  chargeEvery: 4, // Embestida: cada 4.º golpe
  chargeMult: 2.5,
  castTime: 0.45, // preparación visible de la Embestida antes de que pegue
  healEvery: 12, // segundos entre Alientos de piedra
  healBelow: 0.75, // solo se cura por debajo de esta fracción de vida
  healPct: 0.15, // fracción de vida máxima que recupera
  healCast: 0.6, // preparación visible de la cura
  perLink: 0.5,
  perDefeat: 0.25,
  linkPos: 1, // bloque del enlace donde espera (el primero tras el cruce)
  epicChance: 0.25, // su ítem es raro o, con esta probabilidad, épico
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
    text: 'Dispara flechas a la criatura más cercana. Jugada sobre otra Torre la sube de nivel. Una Montaña al lado le da +1 de alcance.',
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
  baliza: {
    id: 'baliza',
    name: 'Baliza',
    type: 'junto',
    text: '+25 % de velocidad de marcha en los bloques que toca. No se acumula ni afecta a los enlaces.',
  },
  roca: {
    id: 'roca',
    name: 'Roca',
    type: 'paisaje',
    text: '+2 vida máx. y +1 más por cada Montaña que comparta un lado.',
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
  dunas: {
    id: 'dunas',
    name: 'Dunas',
    type: 'paisaje',
    text: 'Enemigos del bucle: −4 % de daño por Dunas, hasta −20 %. No afecta a Guardianes.',
  },
  ruinas: {
    id: 'ruinas',
    name: 'Ruinas',
    type: 'paisaje',
    text: 'Cada 3 días aparece un ítem (nivel = vuelta) en la mochila.',
  },
  arrabal: {
    id: 'arrabal',
    name: 'Arrabal',
    type: 'paisaje',
    text: '+1 de experiencia por enemigo derrotado en este bucle por cada Arrabal, hasta +5.',
  },
  // ---- Cartas añadidas en el paso 4.9 (nombres, reglas y números propios) ----
  caserio: {
    id: 'caserio',
    name: 'Caserío',
    type: 'camino',
    text: 'Al cruzar su bloque, cura 5 + 1 por vuelta del bucle (1 vez por vuelta). Cada Trigal que lo toque suma +2.',
  },
  arboleda: {
    id: 'arboleda',
    name: 'Arboleda',
    type: 'camino',
    text: 'Cada 2 días aparece 1 Lobo en ese bloque. Habilita el Árbol de fauces a su lado.',
  },
  trigal: {
    id: 'trigal',
    name: 'Trigal',
    type: 'camino',
    text: 'Solo en un bloque de camino que toque un Caserío. Cada Trigal suma +2 a la cura de los Caseríos que toca.',
  },
  mansion: {
    id: 'mansion',
    name: 'Mansión carmesí',
    type: 'junto',
    text: 'Las criaturas de los bloques de camino que toca recuperan el 25 % del daño que hacen, pero dan +3 de experiencia.',
  },
  campo: {
    id: 'campo',
    name: 'Campo de lanzas',
    type: 'junto',
    text: 'Cada 3 días aparece 1 Esqueleto en un bloque de camino que toca. Las criaturas derrotadas a su lado sueltan ítem un 15 % más.',
  },
  arbol: {
    id: 'arbol',
    name: 'Árbol de fauces',
    type: 'junto',
    text: 'Debe tocar un Bosque, un Zarzal o una Arboleda. Remata a las criaturas de los bloques de camino que toca al bajar del 15 % de vida.',
  },
  archivo: {
    id: 'archivo',
    name: 'Archivo polvoriento',
    type: 'junto',
    text: 'Al pasar a su lado (1 vez por vuelta), cambia la carta más antigua de la mano por otra al azar.',
  },
  farol: {
    id: 'farol',
    name: 'Farol de senda',
    type: 'junto',
    text: 'En los bloques de camino que toca caben como máximo 3 criaturas (en vez de 5).',
  },
  fragua: {
    id: 'fragua',
    name: 'Fragua',
    type: 'junto',
    text: 'Al pasar a su lado (1 vez por vuelta), funde el ítem más viejo de la mochila: los 6 golpes siguientes que recibas hacen −30 % de daño.',
  },
  reloj: {
    id: 'reloj',
    name: 'Reloj de arena',
    type: 'junto',
    text: 'Las cartas que generan criaturas y que toca lo hacen con el doble de frecuencia.',
  },
  empalizada: {
    id: 'empalizada',
    name: 'Empalizada',
    type: 'junto',
    text: 'En las peleas de los bloques que toca, un centinela golpea cada 2 s a la criatura más débil: 4 + vuelta de daño. Hasta 2 por pelea.',
  },
  caldero: {
    id: 'caldero',
    name: 'Caldero del humedal',
    type: 'junto',
    text: 'Al pasar a su lado con menos de la mitad de vida, cura el 12 % (1 vez por vuelta). Sus Sapos vecinos tienen +20 % de vida. Cada 3.er Pantano del bucle te da uno.',
  },
  zarzal: {
    id: 'zarzal',
    name: 'Zarzal',
    type: 'paisaje',
    text: '+4 % de velocidad de ataque; si toca un Bosque, además +1 de armadura.',
  },
  rio: {
    id: 'rio',
    name: 'Río',
    type: 'paisaje',
    text: '+0,2 vida/s fuera de pelea. Cada Pradera que toca regenera +0,25 más; los Desiertos que toca no restan regeneración.',
  },
  tridente: {
    id: 'tridente',
    name: 'Tridente del trueno',
    type: 'paisaje',
    text: 'Cada 4 s un rayo golpea a la criatura más fuerte de una pelea a ≤ 3 bloques: 5 + 2 × vuelta de daño, sin armadura.',
  },
  rueda: {
    id: 'rueda',
    name: 'Rueda del tiempo',
    type: 'paisaje',
    text: 'Al empezar cada día cura 3 de vida. Mientras exista, el Santuario dura el doble.',
  },
  cofre: {
    id: 'cofre',
    name: 'Cofre sellado',
    type: 'paisaje',
    text: 'Solo sin cartas alrededor. Cuando sus 8 vecinos están ocupados (cartas, camino o borde del mapa) se abre: 3 ítems raros y 2 cartas.',
  },
  corazon: {
    id: 'corazon',
    name: 'Corazón de piedra',
    type: 'dorada',
    place: 'paisaje',
    text: 'Dorada (1 por partida, efecto permanente): +2 vida máx. por cada 5 criaturas derrotadas (hasta +40) y una vez te salva de un golpe mortal con el 30 % de vida.',
  },
  losa: {
    id: 'losa',
    name: 'Losa de la brújula',
    type: 'dorada',
    place: 'camino',
    text: 'Dorada (1 por partida): las criaturas a ≤ 5 bloques de camino de ella hacen −20 % de daño; las que están a más de 10, +10 %.',
  },
  jardin: {
    id: 'jardin',
    name: 'Jardín laberinto',
    type: 'dorada',
    place: 'paisaje',
    text: 'Dorada (1 por partida): llena de setos los bloques de paisaje libres de alrededor. Cada seto da +0,15 vida/s fuera de pelea.',
  },
  arnes: {
    id: 'arnes',
    name: 'Arnés de campaña',
    type: 'dorada',
    place: 'paisaje',
    text: 'Dorada (1 por partida, efecto permanente): la mochila guarda 4 ítems más y los ítems nuevos tienen +1 de nivel.',
  },
  // Loseta que crea el Jardín laberinto; no está en el mazo
  seto: {
    id: 'seto',
    name: 'Seto',
    type: 'paisaje',
    text: '+0,15 vida/s fuera de pelea.',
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
  'baliza',
  'roca',
  'montana',
  'pradera',
  'bosque',
  'lago',
  'desierto',
  'dunas',
  'ruinas',
  'arrabal',
  'tormenta',
  'hoguera2',
  'caserio',
  'arboleda',
  'trigal',
  'mansion',
  'campo',
  'arbol',
  'archivo',
  'farol',
  'fragua',
  'reloj',
  'empalizada',
  'caldero',
  'zarzal',
  'rio',
  'tridente',
  'rueda',
  'cofre',
  'corazon',
  'losa',
  'jardin',
  'arnes',
];
// En el botín, las especiales pesan la mitad y las doradas un cuarto
export const CARD_WEIGHT = (id) =>
  CARDS[id].type === 'especial' ? 0.5 : CARDS[id].type === 'dorada' ? 0.25 : 1;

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
  arboleda: { kind: 'lobo', count: 1, every: 2 },
  // De borde: la criatura aparece en el primer bloque de camino que toca (no la hoguera)
  campo: { kind: 'esqueleto', count: 1, every: 3 },
};

export const CARD_VALUES = {
  caserioHeal: 5,
  caserioHealPerLap: 1,
  trigalHeal: 2,
  mansionLifesteal: 0.25,
  mansionXp: 3,
  campoItemDrop: 0.15,
  arbolFinish: 0.15,
  farolMax: 3,
  fraguaCharges: 6,
  fraguaReduction: 0.3,
  empalizadaDamage: 4,
  empalizadaTicks: 40,
  empalizadaMax: 2,
  calderoHeal: 0.12,
  calderoBelow: 0.5,
  calderoSapoHp: 0.2,
  calderoEveryPantanos: 3,
  zarzalSpeed: 0.04,
  zarzalArmor: 1,
  rioRegen: 0.2,
  rioPraderaRegen: 0.25,
  tridenteDamage: 5,
  tridentePerLap: 2,
  tridenteTicks: 80,
  tridenteRange: 3,
  ruedaHeal: 3,
  ruedaSantuario: 2,
  cofreItems: 3,
  cofreCards: 2,
  corazonKills: 5,
  corazonHp: 2,
  corazonHpCap: 40,
  corazonRevive: 0.3,
  losaNear: 5,
  losaFar: 10,
  losaNearDamage: 0.2,
  losaFarDamage: 0.1,
  jardinRegen: 0.15,
  arnesBackpack: 4,
  arnesLevel: 1,
  rocaHp: 2,
  rocaHpPorMontana: 1,
  arrabalXp: 1,
  arrabalXpCap: 5,
  balizaSpeed: 0.25,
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
  dunasDamage: 0.04,
  dunasDamageCap: 0.2,
  faroDamage: 0.15,
  altarHp: 0.1,
  necropolis: 0.25,
  ruinasEveryDays: 3,
  posadaHeal: 0.08,
  santuarioDamage: 0.2,
  santuarioTicks: DAY_TICKS,
  hoguera2Heal: 0.1,
  hoguera2MinDistance: 6,
  // Torre por nivel (1 a 5): daño base (se le suma la vuelta), radio y ticks entre flechas
  torreLevels: [
    { damage: 6, radius: 2, ticks: 30 },
    { damage: 9, radius: 2, ticks: 30 },
    { damage: 12, radius: 2, ticks: 24 },
    { damage: 15, radius: 3, ticks: 24 },
    { damage: 18, radius: 3, ticks: 20 },
  ],
  torreMountainRadius: 1,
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
