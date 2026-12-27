// Temas de terreno de los 9 bucles (solo aspecto). Colores en [tono, saturación, luz].
// `big`: objetos grandes lejos del camino [tipo, probabilidad por casilla];
// `small`: adornos pequeños, igual; `border`: lo que rodea el mundo [tipo, peso].
export const THEMES = [
  {
    name: 'Bosque',
    ground: [0.27, 0.5, 0.3],
    path: [0.07, 0.38, 0.17],
    cap: [0.085, 0.42, 0.3],
    big: [
      ['pine', 0.07],
      ['tree', 0.03],
      ['rock', 0.04],
    ],
    small: [
      ['tuft', 0.7],
      ['flowerRed', 0.05],
      ['flowerYellow', 0.05],
      ['flowerWhite', 0.04],
    ],
    border: [
      ['pine', 55],
      ['tree', 25],
      ['rock', 20],
    ],
  },
  {
    name: 'Bosque oscuro',
    ground: [0.45, 0.35, 0.13],
    path: [0.7, 0.1, 0.11],
    cap: [0.7, 0.09, 0.2],
    big: [
      ['darkPine', 0.13],
      ['deadTree', 0.05],
      ['mushroom', 0.04],
    ],
    small: [
      ['glowShroom', 0.06],
      ['darkTuft', 0.4],
    ],
    border: [
      ['darkPine', 75],
      ['deadTree', 25],
    ],
  },
  {
    name: 'Volcán',
    ground: [0.02, 0.14, 0.13],
    path: [0.02, 0.35, 0.12],
    cap: [0.03, 0.3, 0.24],
    big: [
      ['blackRock', 0.09],
      ['vent', 0.025],
      ['volcano', 0.006],
    ],
    small: [
      ['lava', 0.05],
      ['ember', 0.08],
    ],
    border: [
      ['blackRock', 80],
      ['volcano', 20],
    ],
  },
  {
    name: 'Desierto',
    ground: [0.11, 0.55, 0.55],
    path: [0.08, 0.4, 0.34],
    cap: [0.09, 0.45, 0.45],
    big: [
      ['cactus', 0.05],
      ['dune', 0.04],
      ['sandRock', 0.025],
    ],
    small: [
      ['bones', 0.015],
      ['dryTuft', 0.12],
    ],
    border: [
      ['dune', 60],
      ['sandRock', 25],
      ['cactus', 15],
    ],
  },
  {
    name: 'Ciudad',
    ground: [0.6, 0.04, 0.38],
    path: [0.08, 0.12, 0.22],
    cap: [0.09, 0.14, 0.52],
    big: [
      ['house', 0.065],
      ['tower', 0.008],
      ['tree', 0.012],
    ],
    small: [
      ['lamp', 0.025],
      ['crate', 0.035],
    ],
    border: [
      ['house', 80],
      ['tower', 20],
    ],
  },
  {
    name: 'Glaciar',
    ground: [0.55, 0.35, 0.74],
    path: [0.58, 0.25, 0.4],
    cap: [0.56, 0.3, 0.56],
    big: [
      ['snowPine', 0.07],
      ['iceCrystal', 0.04],
      ['snowMound', 0.04],
    ],
    small: [['iceShard', 0.1]],
    border: [
      ['snowPine', 60],
      ['iceCrystal', 15],
      ['snowMound', 25],
    ],
  },
  {
    name: 'Pantano',
    ground: [0.19, 0.38, 0.21],
    path: [0.09, 0.3, 0.14],
    cap: [0.1, 0.28, 0.27],
    big: [
      ['deadTree', 0.05],
      ['puddle', 0.07],
      ['mushroom', 0.02],
    ],
    small: [
      ['reed', 0.18],
      ['lily', 0.04],
    ],
    border: [
      ['deadTree', 50],
      ['darkPine', 30],
      ['puddle', 20],
    ],
  },
  {
    name: 'Montaña',
    ground: [0.09, 0.14, 0.34],
    path: [0.07, 0.22, 0.2],
    cap: [0.08, 0.24, 0.5],
    big: [
      ['peak', 0.018],
      ['rock', 0.09],
      ['pine', 0.025],
    ],
    small: [['pebble', 0.2]],
    border: [
      ['peak', 45],
      ['rock', 55],
    ],
  },
  {
    name: 'Abismo',
    ground: [0.75, 0.45, 0.1],
    path: [0.76, 0.35, 0.14],
    cap: [0.76, 0.3, 0.3],
    big: [
      ['obelisk', 0.035],
      ['voidCrystal', 0.045],
      ['blackRock', 0.04],
    ],
    small: [
      ['rift', 0.04],
      ['spark', 0.08],
    ],
    border: [
      ['obelisk', 55],
      ['blackRock', 45],
    ],
  },
];
