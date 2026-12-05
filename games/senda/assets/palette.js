// Paleta de Senda Eterna. Estructura y reglas de contraste: docs/art/senda-eterna.md.
// Las claves de cards, enemies y heroes son los ids de games/senda/sim/data.js.

export const TILE = 32;

export const PALETTE = {
  // Suelo del mapa (casillas sin camino) y bordes de rejilla.
  ground: {
    grass: '#3f7d4e',
    grassAlt: '#4a8a58',
    rock: '#7d768c',
    water: '#2f7fa8',
    waterDeep: '#256a8e',
    void: '#201744',
    grid: '#33246b',
  },
  // Camino del bucle.
  path: {
    base: '#d9b779',
    edge: '#a8812f',
    mark: '#f2dba8',
  },
  // Hoguera del campamento (inicio y fin del bucle).
  camp: {
    stone: '#7d768c',
    wood: '#8a5a2b',
    flame: '#f7c23c',
    flameCore: '#e9472f',
    glow: '#fff1d2',
  },
  // Color de la loseta de cada carta (fondo del icono en el mapa y en la mano).
  cards: {
    nido: '#b48a4e',
    charca: '#5c8a3a',
    osario: '#cfc6b0',
    torre: '#8c8499',
    huerto: '#7bbf5a',
    lago: '#4fa6d0',
    faro: '#f0a62a',
    campana: '#d4a017',
    hoguera: '#e9672f',
    olvido: '#4a3d7a',
  },
  // Marco e icono por tipo de carta. El tipo se distingue también por forma, no solo por color.
  cardKind: {
    camino: '#a8812f',
    paisaje: '#2f8a5a',
    especial: '#8a4fc2',
  },
  // Cuerpo, detalle y ojos de cada criatura.
  enemies: {
    polilla: { body: '#9a8f9f', accent: '#e8e0ea', eye: '#e9472f' },
    sapo: { body: '#6a9a2f', accent: '#b6d95a', eye: '#f7c23c' },
    esqueleto: { body: '#e8e0cc', accent: '#a89f88', eye: '#201744' },
    lobo: { body: '#2b2438', accent: '#5a4a78', eye: '#f7c23c' },
    espectro: { body: '#8fe3ee', accent: '#e6fbff', eye: '#201744' },
    cosechador: { body: '#3a2a5c', accent: '#f7c23c', eye: '#e9472f' },
  },
  // Héroes y el espíritu aliado del Invocador.
  heroes: {
    guardiana: { body: '#2f6fb0', accent: '#f7c23c', skin: '#e8b48a' },
    invocador: { body: '#8a4fc2', accent: '#8fe3ee', skin: '#d99a72' },
    spirit: { body: '#b9f0f5', accent: '#ffffff', eye: '#201744' },
  },
  // Interfaz: pares de fondo y texto de la guía de estilo del salón.
  ui: {
    ink: '#201744',
    carpet: '#33246b',
    cream: '#fff1d2',
    mustard: '#f7c23c',
    tomato: '#e9472f',
    white: '#ffffff',
    hpFill: '#e9472f',
    hpBack: '#201744',
    resource: '#f7c23c',
    slotEmpty: '#33246b',
    focus: '#ffffff',
  },
  // Borde de las criaturas élite (dorado, grueso, con relleno de enemigo intacto).
  elite: {
    border: '#f7c23c',
    glow: '#fff1d2',
  },
};
