// Dibujos de las pantallas de las máquinas, para un lienzo de 140 x 110.
//
// Van a sangre: colócalos dentro de un <svg viewBox="0 0 140 110"> que recorte lo que sobra.
// Las clases `loop-*` solo señalan las piezas móviles. Esas piezas no llevan atributo `transform`
// (una transformación CSS lo sustituiría): si hace falta girarlas o moverlas, lo hace un <g> padre.

const INK = '#201744';
const CREAM = '#fff1d2';
const MUSTARD = '#f7c23c';
const TOMATO = '#e9472f';
const CORAL = '#ff7d66';
const MINT = '#4dc9b8';
const LILAC = '#9d7bf0';

// Esmalte de cada mueble. Ninguno se confunde con la pared (#1b8487) ni con la moqueta (#33246b).
export const cabinetColors = {
  mago: '#6a3fc4',
  'element-td': '#237968',
  fruitninja: '#e9472f',
  arcanoel: '#2279c9',
  snake: '#3a9b45',
  tetris: '#f0a51e',
  2048: '#d96a2b',
  minesweeper: '#66788f',
  memory: '#a23fae',
  chess: '#8a5a33',
  'laberinto-arrakis': '#955429',
  go: '#c98d3c',
  checkers: '#b5303c',
  connect4: '#2456b8',
  tictactoe: '#e0648f',
  battleship: '#8fb3c9',
  solitaire: '#8c1f4f',
  truco: '#a4523b',
  pacman: '#e3dc3b',
  'baker-woman': '#ff8a3d',
  'mundial-2026': '#158850',
  'bad-education': '#7a4a35',
};

const rect = (x, y, w, h, fill, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const text = (x, y, value, size, fill) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Bungee, sans-serif" font-size="${size}" fill="${fill}">${value}</text>`;
const loop = (name, content) => `<g class="loop-${name}">${content}</g>`;
const at = (transform, content) => `<g transform="${transform}">${content}</g>`;
const backdrop = (fill) => rect(0, 0, 140, 110, fill);
const grid = (cols, rows, cell) =>
  Array.from({ length: cols * rows }, (_, i) => cell(i % cols, Math.floor(i / cols))).join('');
// Recorre un plano de texto; el punto es un hueco.
const plan = (rows, cell) =>
  rows.flatMap((row, y) => [...row].map((key, x) => (key === '.' ? '' : cell(key, x, y)))).join('');

function mago() {
  const tower =
    shape('M6 110V62h8v7h7v-7h8v7h7v-7h8v48z', '#170d3d') +
    rect(21, 78, 8, 13, MUSTARD, 4) +
    line('M25 62V44', '#170d3d', 3) +
    loop('flag', shape('M26 42l17 6-17 7z', TOMATO));
  const wizard =
    shape('M48 110l9-38h34l11 38z', '#8e63ea') +
    shape('M91 78l19 4v12l-16 2z', '#7448d6') +
    dot(74, 62, 15, '#f2b48a') +
    shape('M57 62q17 9 34 0 2 28-17 38-19-10-17-38z', CREAM) +
    shape('M62 67q6-7 12-1 6-6 12 1-6 6-12 2-6 4-12-2z', '#e8d3a4') +
    dot(68, 60, 2.6, INK) +
    dot(81, 60, 2.6, INK) +
    dot(74.5, 64, 4, '#d98a6a') +
    at(
      'translate(0 -5)',
      shape('M54 52l12-36q4-10 19-8l-8 10 16 34z', '#8e63ea') +
        shape('M56 46l2-6q15 5 31-1l3 7q-18 7-36 0z', MUSTARD) +
        shape('M40 53q34-12 68 0 2 7-34 7t-34-7z', '#b797ff') +
        shape('M74 22l2 5 5 1-4 3 1 5-4-3-5 3 1-5-3-3 5-1z', CREAM),
    );
  const staff =
    line('M113 108V46', '#a9653a', 5) +
    dot(113, 88, 6, '#f2b48a') +
    line('M104 42q0 10 9 10t9-10', '#a9653a', 5) +
    loop('orb', dot(113, 33, 10, MINT) + dot(110, 30, 3, CREAM));
  return (
    backdrop('#2b1a5e') +
    dot(24, 24, 14, MUSTARD) +
    dot(29, 20, 3.5, '#d99a1f') +
    dot(20, 29, 2.5, '#d99a1f') +
    dot(52, 16, 1.8, CREAM) +
    dot(128, 12, 1.8, CREAM) +
    dot(131, 64, 1.8, CREAM) +
    tower +
    wizard +
    staff
  );
}

function fruitninja() {
  // Media sandía con la cara cortada hacia arriba, centrada en 0,0.
  const half =
    shape('M-38 0a38 38 0 0 0 76 0z', '#2fa860') +
    shape('M-32 0a32 32 0 0 0 64 0z', '#e3f2b4') +
    shape('M-28 0a28 28 0 0 0 56 0z', '#ff5a4f') +
    [
      [-15, 7],
      [-5, 15],
      [6, 7],
      [15, 12],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.2" fill="${INK}"/>`)
      .join('');
  const bomb =
    dot(118, 88, 14, INK) +
    rect(113, 70, 10, 7, INK, 2) +
    line('M118 70q2-9 10-8', CREAM, 3) +
    line('M112 84q1-5 5-6', '#6d5fa8', 3) +
    loop('spark', shape('M129 53l2 6 6 2-6 3-2 6-3-6-5-3 5-2z', MUSTARD));
  return (
    backdrop('#8a4a2a') +
    rect(0, 35, 140, 3, '#6d3619') +
    rect(0, 72, 140, 3, '#6d3619') +
    at('translate(58 40) rotate(142)', loop('half-a', half)) +
    at('translate(72 60) rotate(-38)', loop('half-b', half)) +
    loop(
      'juice',
      dot(22, 52, 4, '#ff5a4f') +
        dot(14, 64, 2.5, '#ff5a4f') +
        dot(103, 24, 4.5, '#ff5a4f') +
        dot(115, 36, 2.5, '#ff5a4f'),
    ) +
    bomb +
    loop('slash', shape('M4 104Q62 46 134 4 76 58 4 104z', '#ffffff'))
  );
}

function arcanoel() {
  const colors = { t: TOMATO, m: MUSTARD, c: MINT, l: LILAC };
  const wall = plan(
    ['tttttt', 'mmmmmm', 'ccc.cc', 'l.l..l'],
    (key, x, y) =>
      rect(7 + x * 21.3, 8 + y * 12, 19.5, 10, colors[key], 2) +
      rect(9 + x * 21.3, 9.5 + y * 12, 15.5, 2.5, '#ffffff55', 1),
  );
  return (
    backdrop('#14254f') +
    wall +
    loop('brick', shape('M77 48l8-3 2 8-9 2z', LILAC) + shape('M90 46l8 4-4 7-7-4z', LILAC)) +
    dot(60, 92, 2, '#5aa9f0') +
    dot(66, 85, 3, '#5aa9f0') +
    dot(73, 77, 4, '#5aa9f0') +
    loop('ball', dot(81, 68, 6, '#ffffff')) +
    loop(
      'paddle',
      rect(34, 96, 46, 9, CREAM, 4.5) +
        shape('M44 96h-5.5a4.5 4.5 0 0 0 0 9H44z', TOMATO) +
        shape('M70 96h5.5a4.5 4.5 0 0 1 0 9H70z', TOMATO),
    )
  );
}

function snake() {
  const spots = [
    [18, 92],
    [34, 92],
    [50, 92],
    [66, 78],
    [52, 64],
    [38, 50],
    [47, 36],
    [62, 36],
    [77, 36],
  ]
    .map(([x, y]) => dot(x, y, 4, '#4ea534'))
    .join('');
  return (
    backdrop('#1f5a36') +
    grid(7, 6, (x, y) => ((x + y) % 2 ? rect(x * 20, y * 20 - 5, 20, 20, '#246640') : '')) +
    loop(
      'snake',
      line('M14 92h52V64H38V36h52', '#8be05d', 17) +
        spots +
        line('M106 36h10l5-4M116 36l5 4', TOMATO, 2.5) +
        shape('M84 28q7-6 15-5 13 2 13 13t-13 13q-8 1-15-5z', '#8be05d') +
        dot(95, 29, 5, '#ffffff') +
        dot(95, 43, 5, '#ffffff') +
        dot(97, 29, 2.5, INK) +
        dot(97, 43, 2.5, INK),
    ) +
    loop(
      'apple',
      shape('M112 78q-12-5-13 8 1 14 9 13 4-2 8 0 8 1 9-13-1-13-13-8z', TOMATO) +
        line('M112 78q0-5 3-8', '#6d3619', 3) +
        shape('M115 73q5-7 12-4-4 7-12 4z', '#8be05d') +
        line('M104 84q0-2 2-3', '#ffb7a8', 2.5),
    )
  );
}

function tetris() {
  const colors = { y: MUSTARD, r: TOMATO, g: '#7ac74f', b: '#5aa9f0', c: MINT, t: LILAC };
  const block = (key, x, y) =>
    rect(x * 12 + 0.5, y * 12 + 0.5, 11, 11, colors[key], 1.5) +
    rect(x * 12 + 2.5, y * 12 + 2.5, 7, 2.5, '#ffffff66', 1);
  return (
    backdrop('#33246b') +
    rect(6, 3, 90, 104, INK, 4) +
    rect(9, 6, 84, 98, '#150e30') +
    at(
      'translate(9 8)',
      plan(['......b', '.....gb', '.....gb', 'yy..ggb', 'yrr.ccc', 'yrr.ttt'], (key, x, y) =>
        block(key, x, y + 2),
      ) + loop('piece', plan(['..ttt', '...t'], block)),
    ) +
    rect(102, 6, 33, 44, INK, 4) +
    at('translate(106.5 10)', plan(['rr', 'rr'], block)) +
    at('translate(112.5 60)', plan(['c', 'c', 'c'], block))
  );
}

function game2048() {
  const tiles = [
    ['2', CREAM],
    ['4', '#ffd9a0'],
    ['8', '#ffab6b'],
    ['16', CORAL],
  ];
  return (
    backdrop('#6d3a2b') +
    grid(4, 1, (x) => rect(8 + x * 31.5, 8, 29.5, 29.5, '#54281c', 5)) +
    loop(
      'tile',
      tiles
        .map(
          ([value, fill], x) =>
            rect(8 + x * 31.5, 8, 29.5, 29.5, fill, 5) + text(22.7 + x * 31.5, 29, value, 17, INK),
        )
        .join(''),
    ) +
    loop(
      'merge',
      rect(8, 46, 124, 57, '#c98a12', 8) +
        rect(8, 42, 124, 56, MUSTARD, 8) +
        text(70, 83, '2048', 38, INK),
    )
  );
}

function minesweeper() {
  const numbers = { 1: '#2279c9', 2: '#2f8a3c', 3: TOMATO };
  const cell = (key, x, y) => {
    const left = 7 + x * 21;
    const top = 3 + y * 21;
    if (key === '#') {
      return (
        rect(left, top, 20, 20, '#5b6b82', 3) +
        rect(left, top, 20, 17, '#a9b8cc', 3) +
        rect(left + 3, top + 2.5, 14, 2.5, '#dbe4ee', 1)
      );
    }
    const number = numbers[key];
    return (
      rect(left, top, 20, 20, '#e8edf2', 2) +
      (number ? text(left + 10, top + 16, key, 16, number) : '')
    );
  };
  const mine =
    line('M69.5 28v34M52.5 45h34M57 32.5l25 25M82 32.5l-25 25', INK, 4.5) +
    dot(69.5, 45, 12, INK) +
    dot(65, 40, 3.5, '#ffffff');
  return (
    backdrop('#3c4a5e') +
    plan(['#1111#', '#1..1-', '#2..2#', '#3112-', '###1--'], cell) +
    rect(49, 24, 41, 41, TOMATO, 4) +
    loop('mine', mine) +
    line('M125 49v10', INK, 3) +
    rect(119, 58, 11, 3, INK, 1) +
    loop('flagged', shape('M126 46v10l-12-5z', TOMATO))
  );
}

function memory() {
  // Monstruo original: tres ojos, pelo a picos y pies enormes.
  const monster =
    rect(-20, -36, 40, 72, CREAM, 6) +
    shape('M-14 20l-1-26 5 3 2-11 6 6 3-10 4 9 6-6 2 10 4-3-1 28z', '#8a3fb0') +
    shape('M-16 24q1-7 8-7t7 7zM1 24q1-7 8-7t7 7z', TOMATO) +
    dot(-7, -2, 4.5, '#ffffff') +
    dot(0, -7, 4.5, '#ffffff') +
    dot(7, -2, 4.5, '#ffffff') +
    dot(-6, -1, 2, INK) +
    dot(0, -6, 2, INK) +
    dot(6, -1, 2, INK) +
    shape('M-9 7H9q-2 9-9 9t-9-9z', INK) +
    shape('M-6 7h4l-2 4zM3 7h4l-2 4z', '#ffffff');
  const back =
    rect(-21, -38, 42, 76, MUSTARD, 6) +
    rect(-16, -33, 32, 66, TOMATO, 4) +
    line('M-8-9q0-9 8-9t8 8q0 5-5 8-3 2-3 6', CREAM, 7) +
    dot(0, 16, 4.5, CREAM);
  return (
    backdrop('#43206b') +
    at('translate(26 60) rotate(-5)', loop('match-a', monster)) +
    at('translate(114 60) rotate(5)', loop('match-b', monster)) +
    at('translate(70 52)', loop('card', back)) +
    dot(47, 10, 2.5, MUSTARD) +
    dot(95, 99, 2.5, MUSTARD) +
    dot(10, 13, 2.5, MINT) +
    dot(130, 12, 2.5, CORAL)
  );
}

function chess() {
  const knight =
    shape(
      'M42 84q0-18 16-30l-13 6q-9 3-12-6l13-20q2-8 10-11l1-11 10 9q22 7 21 39 0 14-5 24z',
      CREAM,
    ) +
    line('M72 29q11 12 8 40', '#d9b878', 4) +
    dot(55, 37, 3, INK) +
    dot(39, 53, 1.8, INK) +
    rect(37, 84, 51, 8, '#d9b878', 3) +
    rect(32, 91, 61, 12, CREAM, 4);
  const king =
    shape('M113 18h5v5h5v5h-5v7h-5v-7h-5v-5h5z', INK) +
    shape('M101 44q0-11 14.5-11T130 44l-5 14h-19z', INK) +
    rect(103, 57, 25, 5, '#4a3b86', 2) +
    shape('M107 62h17l4 24h-25z', INK) +
    rect(99, 84, 33, 7, '#4a3b86', 3) +
    rect(96, 91, 39, 12, INK, 4);
  return (
    backdrop('#b98450') +
    grid(7, 6, (x, y) => ((x + y) % 2 ? rect(x * 20, y * 20 - 5, 20, 20, '#8a5a33') : '')) +
    king +
    loop('knight', knight)
  );
}

function go() {
  const stones = [
    ['b', 1, 1],
    ['w', 2, 1],
    ['b', 3, 0],
    ['w', 1, 2],
    ['b', 2, 2],
    ['w', 3, 2],
    ['w', 2, 3],
    ['b', 4, 1],
    ['b', 4, 3],
    ['b', 5, 2],
    ['w', 0, 3],
  ];
  const stone = (kind, x, y) =>
    dot(x + 1, y + 2, 9.5, '#a8742f') +
    dot(x, y, 9.5, kind === 'b' ? INK : '#ffffff') +
    line(`M${x - 5} ${y - 1}q1-4 5-5`, kind === 'b' ? '#6d5fa8' : '#d8d3e6', 2.5);
  return (
    backdrop('#e5b566') +
    line(
      grid(6, 1, (x) => `M${15 + x * 22} 0v110`),
      '#8a5a1c',
      2,
    ) +
    line(
      grid(1, 5, (x, y) => `M0 ${11 + y * 22}h140`),
      '#8a5a1c',
      2,
    ) +
    dot(81, 77, 4, '#8a5a1c') +
    stones.map(([kind, x, y]) => stone(kind, 15 + x * 22, 11 + y * 22)).join('') +
    loop('stone', stone('b', 81, 33) + dot(81, 33, 3.5, TOMATO))
  );
}

function checkers() {
  const man = (x, y, fill, edge) =>
    dot(x, y + 2, 10, edge) +
    dot(x, y - 1, 10, fill) +
    `<circle cx="${x}" cy="${y - 1}" r="5.5" fill="none" stroke="${edge}" stroke-width="2"/>`;
  const dark = (x, y) => man(x, y, '#3a2c74', '#150e30');
  const light = (x, y) => man(x, y, CREAM, '#d9a86a');
  const crown = shape('M-8 5l-2-11 6 4 4-7 4 7 6-4-2 11z', MUSTARD);
  return (
    backdrop('#5a1620') +
    grid(5, 4, (x, y) =>
      rect(5 + x * 26, 3 + y * 26, 26, 26, (x + y) % 2 ? '#a5303c' : '#ffd9b0'),
    ) +
    dark(44, 16) +
    dark(18, 42) +
    dark(70, 42) +
    dark(122, 42) +
    light(96, 68) +
    light(18, 94) +
    light(70, 94) +
    light(122, 94) +
    `<path d="M44 68L96 16" stroke="${MUSTARD}" stroke-width="4" stroke-dasharray="5 5"/>` +
    loop('king', man(44, 67, TOMATO, '#7a1c10') + at('translate(44 67)', crown))
  );
}

function connect4() {
  const colors = { r: TOMATO, y: MUSTARD, Y: MUSTARD, o: INK };
  const cx = (x) => 20 + x * 20;
  const cy = (y) => 33 + y * 16.8;
  // Las fichas puestas van sobre el tablero; los huecos vacíos son agujeros de verdad, para
  // que la ficha que cae se vea pasar por detrás.
  const piece = (key, x, y) =>
    key === 'o'
      ? ''
      : dot(cx(x), cy(y), 7.5, colors[key]) +
        dot(cx(x), cy(y), 4, key === 'r' ? '#b8301c' : '#d99a1f') +
        (key === 'Y'
          ? `<circle cx="${cx(x)}" cy="${cy(y)}" r="7.5" fill="none" stroke="#fff" stroke-width="2.5"/>`
          : '');
  const frame =
    'M12 21H128A7 7 0 0 1 135 28V103A7 7 0 0 1 128 110H12A7 7 0 0 1 5 103V28A7 7 0 0 1 12 21z';
  const cutouts = grid(
    6,
    5,
    (x, y) => `M${cx(x) - 7.5} ${cy(y)}a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0z`,
  );
  return (
    backdrop('#15102e') +
    shape(frame, INK) +
    loop('disc', dot(120, 11, 7.5, TOMATO) + dot(120, 11, 4, '#b8301c')) +
    `<path d="${frame}${cutouts}" fill="#3f7bea" fill-rule="evenodd"/>` +
    plan(['oooooo', 'ooooYo', 'oooYro', 'orYryo', 'rYryrr'], piece)
  );
}

function tictactoe() {
  const cross = (x, y) => line(`M${x - 8} ${y - 8}l16 16M${x + 8} ${y - 8}l-16 16`, CORAL, 7);
  const ring = (x, y) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${MUSTARD}" stroke-width="6.5"/>`;
  return (
    backdrop('#1d4a3c') +
    line('M53 8v94M87 8v94M22 38h96M22 72h96', CREAM, 5) +
    cross(36, 22) +
    ring(70, 22) +
    cross(70, 55) +
    ring(104, 55) +
    ring(36, 88) +
    loop('mark', cross(104, 88)) +
    loop('line', line('M24 10l92 90', '#ffffff', 4))
  );
}

function battleship() {
  const gun = (x, y) =>
    rect(x, y, 16, 8, '#66788f', 3) + line(`M${x + 14} ${y + 3}l14-5`, '#66788f', 4);
  const ship =
    rect(54, 22, 4, 18, '#66788f') +
    shape('M58 22l14 4-14 5z', TOMATO) +
    rect(44, 38, 36, 12, '#dbe4ee', 2) +
    rect(38, 49, 48, 12, '#a9b8cc', 2) +
    rect(49, 42, 6, 4, INK) +
    rect(60, 42, 6, 4, INK) +
    rect(71, 42, 5, 4, INK) +
    gun(86, 53) +
    at('translate(36 0) scale(-1 1)', gun(0, 53)) +
    shape('M8 60h116l-14 32H22z', '#8193aa') +
    shape('M13 72h106l-9 20H22z', '#b5303c') +
    dot(40, 66, 2.5, INK) +
    dot(56, 66, 2.5, INK) +
    dot(72, 66, 2.5, INK) +
    dot(88, 66, 2.5, INK);
  // Se repite cada 40: de -60 a 200, un periodo entero de margen a cada lado del lienzo.
  const wave = (y, fill) =>
    shape(`M-60 ${y}q10-10 20 0t${'20 0 '.repeat(12).trim()}V130H-60z`, fill);
  return (
    backdrop('#a9dfe8') +
    loop('wave-back', wave(76, '#2f86b8')) +
    loop('ship', ship) +
    loop('wave-front', wave(88, '#20658f')) +
    loop(
      'target',
      `<circle cx="114" cy="26" r="13" fill="none" stroke="${TOMATO}" stroke-width="4"/>` +
        line('M114 7v12M114 33v12M95 26h12M121 26h12', TOMATO, 4),
    )
  );
}

function truco() {
  const card = (x, y) => rect(x, y, 42, 63, INK, 4) + rect(x + 2, y + 2, 38, 59, CREAM, 3);
  return (
    backdrop('#185b4e') +
    rect(6, 8, 128, 94, '#246d5d', 8) +
    at('rotate(-13 53 58)', card(32, 27) + `<circle cx="53" cy="58" r="11" fill="${MUSTARD}"/>`) +
    loop(
      'truco-espada',
      at(
        'rotate(13 87 55)',
        card(66, 23) + shape('M87 31l5 8-4 23h6v4h-5v7h-4v-7h-5v-4h6l-4-23z', INK),
      ),
    )
  );
}

function solitaire() {
  const suits = {
    spade: ['M0-13q13 11 13 18 0 6-6 6-4 0-5-3 0 5 4 7H-6q4-2 4-7-1 3-5 3-6 0-6-6 0-7 13-18z', INK],
    heart: ['M0 12q-13-10-13-18 0-7 6.5-7Q-1-13 0-8q1-5 6.5-5 6.5 0 6.5 7 0 8-13 18z', TOMATO],
    diamond: ['M0-14L11 0 0 14-11 0z', TOMATO],
  };
  const card = (letter, suit, place = 'translate(-8 4) scale(.9)') => {
    const [d, fill] = suits[suit];
    return (
      rect(-25, -37, 50, 74, '#14532f', 6) +
      rect(-23, -35, 46, 70, CREAM, 5) +
      text(-12, -17, letter, 17, fill) +
      at(place, shape(d, fill))
    );
  };
  return (
    backdrop('#23894f') +
    rect(6, 6, 24, 32, '#1a6e3e', 4) +
    rect(110, 6, 24, 32, '#1a6e3e', 4) +
    at('translate(34 66) rotate(-18)', card('Q', 'diamond')) +
    at('translate(70 57)', card('K', 'spade')) +
    at(
      'translate(106 66) rotate(18)',
      loop('ace', card('A', 'heart', 'translate(2 11) scale(1.15)')),
    )
  );
}

function elementTd() {
  const tower = (x, y, crystal) =>
    at(
      `translate(${x} ${y})`,
      shape('M-16 9 0 0 16 9 0 18z', '#183e44') +
        shape('M-11 5v-15l11 6v15z', '#698495') +
        shape('M0-4l11-6V5L0 11z', '#445b79') +
        shape('M-11-10 0-16 11-10 0-4z', CREAM) +
        shape('M0-33l8 13-8 7-8-7z', crystal) +
        shape('M0-33v20l-8-7z', '#ffffff55'),
    );
  return (
    backdrop('#142c40') +
    shape('M0 78 28 51 84 26l56 32v52H0z', '#24675c') +
    line('M-8 103 58 66 103 91 146 66', '#283647', 19) +
    line('M-8 103 58 66 103 91 146 66', '#e4bc85', 12) +
    tower(31, 55, MUSTARD) +
    tower(87, 53, MINT) +
    tower(115, 77, LILAC) +
    loop('element-spark', dot(75, 67, 4, '#aaffef') + dot(69, 64, 2, MINT))
  );
}

function pacman() {
  const wall = (x, y, w, h) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#141a5c" stroke="#3f7bea" stroke-width="3"/>`;
  const dots = [56, 94].map((x) => dot(x, 55, 2, CREAM)).join('');
  const column = [22, 32, 78, 88].map((y) => dot(70, y, 2, CREAM)).join('');
  return (
    backdrop('#0a0d33') +
    `<rect x="5" y="5" width="130" height="100" rx="8" fill="none" stroke="#3f7bea" stroke-width="3"/>` +
    wall(14, 14, 40, 24) +
    wall(86, 14, 40, 24) +
    wall(14, 72, 40, 24) +
    wall(86, 72, 40, 24) +
    dots +
    column +
    dot(75, 55, 4.5, MUSTARD) +
    at(
      'translate(34 55)',
      loop(
        'pacman',
        // Comecocos propio: boca ancha, hoja en la coronilla y mejilla.
        shape('M2 0L14 -5A14 14 0 1 0 14 5z', MUSTARD) +
          line('M-2-13q1-6 7-7', '#4ea534', 3) +
          dot(-3, -5, 2.2, INK) +
          dot(-7, 4, 2.5, '#d99a1f'),
      ),
    ) +
    at(
      'translate(112 55)',
      loop(
        'ghost',
        // Bicho de un solo ojo, con cuernos y base en dientes de sierra.
        shape('M-12 13V0q0-13 12-13T12 0v13l-6-5-6 5-6-5z', LILAC) +
          shape('M-9-8l-3-8 7 4zM9-8l3-8-7 4z', LILAC) +
          dot(0, -2, 6, '#ffffff') +
          dot(-2, -2, 3, INK),
      ),
    )
  );
}

function bakerWoman() {
  const x = (col) => col * 20 + 10;
  const y = (row) => row * 20 + 15;
  // Las mismas piezas que el juego: baldosas de cocina, hornos fijos y cajas de pasteles.
  const floor = grid(7, 5, (c, r) => rect(c * 20, r * 20 + 5, 20, 20, (c + r) % 2 ? '#2b8a8e' : '#23777b'));
  const oven = (c, r) =>
    rect(c * 20 + 1, r * 20 + 6, 18, 18, '#3b4558', 2) +
    rect(c * 20 + 1, r * 20 + 6, 18, 16, '#66788f', 2) +
    rect(c * 20 + 1, r * 20 + 6, 18, 4, '#a9b8cc', 2) +
    rect(c * 20 + 4, r * 20 + 12, 12, 8, INK, 1.5) +
    rect(c * 20 + 6, r * 20 + 14, 8, 4, '#e0793a', 1);
  const box = (c, r) =>
    rect(c * 20 + 2, r * 20 + 7, 16, 16, '#8f3550', 2) +
    rect(c * 20 + 2, r * 20 + 7, 16, 14, '#f4a7b9', 2) +
    rect(c * 20 + 2, r * 20 + 7, 16, 4, '#ffc4d1', 2) +
    rect(x(c) - 1.5, r * 20 + 7, 3, 16, TOMATO) +
    rect(c * 20 + 2, r * 20 + 14, 16, 3, TOMATO);
  const ovens = plan(['.......', '.#.#.#.', '.......', '.#.#.#.', '.......'], (_, c, r) => oven(c, r));
  const boxes = [
    [0, 1],
    [6, 1],
    [4, 0],
    [0, 3],
    [4, 4],
    [6, 3],
    [2, 4],
  ]
    .map(([c, r]) => box(c, r))
    .join('');
  // Nata montada en cruz: el alcance del pastelito.
  const splash =
    rect(x(1) - 8, y(2) - 8, 56, 16, '#ff9fb4', 8) +
    rect(x(2) - 8, y(1) - 8, 16, 56, '#ff9fb4', 8) +
    rect(x(1) - 4, y(2) - 4, 48, 8, CREAM, 4) +
    rect(x(2) - 4, y(1) - 4, 8, 48, CREAM, 4);
  const cx = x(2);
  const cy = y(2);
  const cupcake =
    rect(cx - 1.5, cy - 15, 3, 8, CREAM, 1) +
    rect(cx - 1.5, cy - 12, 3, 1.5, TOMATO) +
    `<ellipse cx="${cx}" cy="${cy}" rx="10" ry="6" fill="#ff9fb4"/>` +
    dot(cx, cy - 4, 6, '#ff9fb4') +
    dot(cx - 3, cy - 5, 2, '#ffd6e0') +
    rect(cx - 6, cy - 1, 2, 1.5, MINT) +
    rect(cx + 3, cy - 3, 2, 1.5, MUSTARD) +
    rect(cx + 5, cy + 1, 2, 1.5, LILAC) +
    shape(`M${cx - 9} ${cy + 3}h18l-3 10h-12z`, TOMATO) +
    line(`M${cx - 4} ${cy + 4}l1 8M${cx} ${cy + 4}v8M${cx + 4} ${cy + 4}l-1 8`, '#a92a17', 1.5) +
    loop('candle', shape(`M${cx} ${cy - 24}q5 5 0 9q-5-4 0-9z`, MUSTARD) + dot(cx, cy - 17.5, 1.6, '#fff8ea'));
  // La niña pastelera, con gorro de chef, delantal y las varillas en alto.
  const gx = x(5);
  const gy = y(2);
  const skin = '#f6c29a';
  const hair = '#9a4a22';
  const hat = '#fff8ea';
  const girl =
    rect(gx - 5, gy + 16, 3, 5, skin) +
    rect(gx + 2, gy + 16, 3, 5, skin) +
    rect(gx - 6, gy + 20, 5, 3, '#5a2a1a', 1.5) +
    rect(gx + 1, gy + 20, 5, 3, '#5a2a1a', 1.5) +
    shape(`M${gx - 10} ${gy + 17}l4-12h12l4 12z`, TOMATO) +
    rect(gx - 4, gy + 6, 8, 10, CREAM, 2) +
    dot(gx - 10, gy + 9, 2.5, skin) +
    line(`M${gx + 11} ${gy + 10}v-7`, MUSTARD, 3) +
    `<ellipse cx="${gx + 11}" cy="${gy - 4}" rx="3.5" ry="6" fill="none" stroke="#dbe4ee" stroke-width="1.5"/>` +
    line(`M${gx + 11} ${gy - 10}v11`, '#dbe4ee', 1.5) +
    dot(gx + 11, gy + 8, 2.5, skin) +
    dot(gx - 10, gy - 2, 3.5, hair) +
    dot(gx + 10, gy - 2, 3.5, hair) +
    dot(gx - 9, gy - 6, 2, MUSTARD) +
    dot(gx + 9, gy - 6, 2, MUSTARD) +
    dot(gx, gy - 4, 9, hair) +
    dot(gx, gy - 2, 7.5, skin) +
    shape(`M${gx - 8} ${gy - 5}q8-7 16 0v-3h-16z`, hair) +
    dot(gx - 3, gy - 2, 1.4, INK) +
    dot(gx + 3, gy - 2, 1.4, INK) +
    dot(gx - 5.5, gy + 1.5, 1.3, '#ff8f7a') +
    dot(gx + 5.5, gy + 1.5, 1.3, '#ff8f7a') +
    line(`M${gx - 1.5} ${gy + 2}q1.5 1.5 3 0`, INK, 1.2) +
    dot(gx - 5, gy - 16, 4.5, hat) +
    dot(gx + 5, gy - 16, 4.5, hat) +
    dot(gx, gy - 19, 5.5, hat) +
    rect(gx - 7, gy - 15, 14, 5, hat, 1.5) +
    rect(gx - 7, gy - 11, 14, 1.5, '#dcc59c');
  return (
    backdrop('#1f6a6e') +
    floor +
    ovens +
    boxes +
    loop('cakebox', box(4, 2)) +
    loop('splash', splash) +
    cupcake +
    loop('baker', girl)
  );
}

function mundial2026() {
  const head =
    dot(48, 65, 33, INK) +
    dot(48, 65, 29, '#efaa70') +
    shape('M17 72Q3 45 26 34L18 24L40 30L45 18L60 30Q77 29 79 49L54 44L38 57L36 73Z', INK) +
    dot(32, 71, 8, '#efaa70') +
    dot(65, 60, 5, INK) +
    line('M56 50l13 3M58 81q8 1 13-6', INK, 4);
  const ball =
    dot(104, 32, 25, INK) +
    dot(104, 32, 22, CREAM) +
    shape('M104 22l10 7-4 11h-12l-4-11zM96 11h16l-8 6zM82 23l8 4-8 10zM126 23l-8 4 8 10zM86 47l8-2 2 9zM122 47l-8-2-2 9z', INK) +
    line('M104 14v10M87 26l9 4M112 30l9-4M100 38l-8 10M108 38l8 10', INK, 2);
  return (
    backdrop('#2859a9') +
    rect(0, 76, 140, 34, '#269959') +
    line('M0 94h140M108 76l22 34', CREAM, 3) +
    shape('M7 110Q42 69 84 110Z', MUSTARD) +
    `<g data-part="head">${head}</g>` +
    line('M81 22l-5-7M86 56l-4 8M96 61v8', MUSTARD, 3) +
    loop('mundial-ball', ball)
  );
}

function badEducation() {
  const wood = '#b9774a';
  const chalk = '#e9e2cf';
  const board =
    rect(5, 5, 130, 76, '#6e4326', 4) +
    rect(8, 8, 124, 70, '#1d3a36', 2) +
    rect(8, 8, 124, 18, '#ffffff0d') +
    rect(12, 79, 116, 4, wood, 2);
  const scribbles =
    line('M16 20h34M16 29h22M16 38h40', chalk, 2.2) +
    line('M92 18l8 8M100 18l-8 8', TOMATO, 2.5) +
    line('M104 38q4-8 10-2t8 4', chalk, 2.2) +
    loop('chalk', text(118, 30, '?', 17, chalk));
  // El profesor: ojos entre sombras, bigote grande y pajarita.
  const teacher =
    shape('M42 110V84q0-12 28-12t28 12v26z', '#0f0a24') +
    dot(70, 62, 17, '#e7b38e') +
    shape('M53 58q0-18 17-18t17 18q-9-8-17-8t-17 8z', '#2a1d4d') +
    rect(55, 55, 11, 4, INK, 2) +
    rect(74, 55, 11, 4, INK, 2) +
    dot(60, 60, 2.6, CREAM) +
    dot(80, 60, 2.6, CREAM) +
    dot(60, 60, 1.2, INK) +
    dot(80, 60, 1.2, INK) +
    shape('M70 66q-6-4-15 0 -3 4 3 4 8 0 12-4 4 4 12 4 6 0 3-4-9-4-15 0z', INK) +
    shape('M58 82l12 5 12-5v10l-12-5-12 5z', TOMATO) +
    dot(70, 87, 3, '#b8301c');
  const ruler =
    at(
      'translate(122 108)',
      loop(
        'ruler',
        rect(-4, -62, 8, 66, wood, 1) +
          line('M-4 -52h4M-4 -42h4M-4 -32h4M-4 -22h4M-4 -12h4', INK, 1.4),
      ),
    );
  return backdrop('#2a1b12') + board + scribbles + teacher + ruler;
}

const drawings = {
  mago,
  'bad-education': badEducation,
  'element-td': elementTd,
  fruitninja,
  arcanoel,
  snake,
  tetris,
  2048: game2048,
  minesweeper,
  memory,
  chess,
  'laberinto-arrakis': () =>
    backdrop('#4a3224') +
    line('M24 24h90v62H46V45h42v19H65', '#d7ad72', 12) +
    dot(24, 24, 6, '#c9efeb') +
    loop('arrakis-worm', line('M59 64q3-5 6 0t6 0', '#ff9a42', 4)),
  go,
  checkers,
  connect4,
  tictactoe,
  battleship,
  truco,
  solitaire,
  pacman,
  'baker-woman': bakerWoman,
  'mundial-2026': mundial2026,
};

export function cabinetArt(gameId) {
  if (!Object.hasOwn(drawings, gameId)) throw new Error(`Sin dibujo para el juego: ${gameId}`);
  return drawings[gameId]();
}
