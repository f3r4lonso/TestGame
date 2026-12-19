// Arte de la caja de objetos perdidos. Planos y gruesos, con canto tinta, como el resto del salón.
// Todo es propio y genérico: ningún aparato, juguete ni baraja copia una marca concreta.
//
// Cada exportación es una cadena SVG completa, sin nombre accesible: `aria-hidden` lo pone quien la inserta.
// Las piezas que se mueven con CSS (bobinas del walkman) no llevan atributo `transform`: las coloca un <g> padre,
// de modo que su 0,0 es su eje y basta con `transform: rotate(...)` sin tocar `transform-origin`.

const INK = '#201744';
const CREAM = '#fff1d2';
const MUSTARD = '#f7c23c';
const TOMATO = '#e9472f';
const MINT = '#4dc9b8';
const LILAC = '#9d7bf0';
const SCREEN = '#8fe3ee';

// Cartón de la caja: de lo más oscuro (fondo, en sombra) a lo más claro (canto delantero).
const CARD_SHADE = '#9c6a36';
const CARD_DARK = '#b47c40';
const CARD = '#c98f4e';
const CARD_LIGHT = '#dba566';

const svg = (viewBox, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" focusable="false">${body}</svg>`;
const poly = (points, fill, sw = 4) =>
  `<polygon points="${points}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const box = (x, y, w, h, fill, rx = 0, sw = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const flat = (x, y, w, h, fill, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"/>`;
const ring = (cx, cy, r, fill, sw = 4) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const shape = (d, fill, sw = 0) =>
  `<path d="${d}" fill="${fill}"${sw ? ` stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`;
const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const text = (x, y, value, size, fill) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Bungee, sans-serif" font-size="${size}" fill="${fill}">${value}</text>`;
const at = (transform, content) => `<g transform="${transform}">${content}</g>`;

// Icono de la barra: una caja abierta con las solapas fuera. Solo trazo, lo pinta `.push-icon svg`.
export const lostIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
<path d="M4 11h16v10H4z"/><path d="M4 11 2 6M20 11l2-5M7.5 11V4h9v7"/></svg>`;

// Interior de la caja de cartón, visto desde arriba. El suelo (x 60-340, y 80-270) es donde caen los objetos.
export const boxArt = svg(
  '0 0 400 300',
  // Paredes: fondo en sombra, laterales a media luz y el canto delantero, el más claro.
  poly('10,10 390,10 340,80 60,80', CARD_SHADE) +
    poly('10,10 60,80 60,270 10,290', CARD_DARK) +
    poly('390,10 340,80 340,270 390,290', CARD_DARK) +
    box(60, 80, 280, 190, CARD, 0) +
    poly('10,290 60,270 340,270 390,290', CARD_LIGHT) +
    // Ondas del cartón en las paredes y arrugas en el suelo.
    line('M30 44v214M44 62v196M356 62v196M370 44v214', CARD_SHADE, 3) +
    line('M86 120q40 10 70 0M220 230q38 8 90-4M250 112l30 14M96 236l26-10', CARD_DARK, 3) +
    // Sello de «este lado arriba» en la pared del fondo, en tinta corrida.
    line('M178 64V36M168 46l10-10 10 10M222 64V36M212 46l10-10 10 10', '#5e3a22', 5) +
    // Cinta de embalar despegada en los cantos.
    shape('M150 4h60l-4 14h-52z', '#e9c98a', 3) +
    shape('M4 140h16l-2 50H6z', '#e9c98a', 3) +
    shape('M380 200h16l-2 46h-12z', '#e9c98a', 3),
);

// Mazo de cartas españolas con su goma: el As de oros arriba y el dorso tomate asomando.
function truco() {
  return (
    at('rotate(-6 60 60)', box(28, 18, 60, 88, TOMATO, 6)) +
    line('M36 26h44v72H36z', '#f26b54', 3) +
    at('rotate(4 60 60)', box(32, 14, 60, 88, CREAM, 6)) +
    at(
      'rotate(4 60 60)',
      // Los cortes del marco dicen el palo, como en la baraja de verdad.
      line('M40 22h12M72 22h12M40 94h12M72 94h12', TOMATO, 3) +
        ring(62, 58, 18, MUSTARD) +
        ring(62, 58, 9, '#ffd970', 3) +
        line('M62 44v6M62 66v6M48 58h6M70 58h6', INK, 2.5) +
        text(44, 38, '1', 13, INK),
    ) +
    // La goma que le pone el Tato.
    line('M24 60c20 4 52 6 72-2', '#6a3fc4', 6)
  );
}

// Baraja francesa en abanico: picas y corazones, el As de corazones delante.
function solitaire() {
  const card = (rotate, suit, color) =>
    at(
      `rotate(${rotate} 60 104)`,
      box(38, 16, 46, 68, CREAM, 5) +
        text(48, 33, 'A', 12, color) +
        at('translate(61 54)', suit),
    );
  const spade = shape('M0 -14c-8 9-14 13-14 19 0 6 7 9 12 4l-3 9h10l-3-9c5 5 12 2 12-4 0-6-6-10-14-19z', INK);
  const heart = shape('M0 12C-10 4-15-1-15-6c0-5 4-8 8-8 3 0 6 2 7 5 1-3 4-5 7-5 4 0 8 3 8 8 0 5-5 10-15 18z', TOMATO);
  return (
    at('rotate(-26 60 104)', box(38, 16, 46, 68, LILAC, 5) + line('M45 23h32v54H45z', CREAM, 2.5)) +
    card(-10, spade, INK) +
    card(12, heart, TOMATO)
  );
}

// Cubo de puzle 3 x 3, el mismo dibujo que el botón del gaspacho, a tamaño de objeto.
function cubo() {
  return at(
    'translate(6 6) scale(3)',
    `<g stroke="${INK}" stroke-width="1.4" stroke-linejoin="round">
<path fill="#ffda54" d="M18 1.5 33 9 18 16.5 3 9Z"/>
<path fill="#ff5949" d="M3 9 18 16.5v18L3 27Z"/>
<path fill="#39b9fa" d="M33 9 18 16.5v18L33 27Z"/>
<path fill="none" stroke-width="1" d="M8 29.5v-18L23 4M13 32V14l15-7.5M28 29.5v-18L13 4M23 32V14L8 6.5M3 15l15 7.5L33 15M3 21l15 7.5L33 21"/>
</g>`,
  );
}

// Aparato rojo plegable, abierto: pantalla a la izquierda y teclado a la derecha. Sin logotipos.
function pokedex() {
  return (
    box(10, 22, 52, 80, TOMATO, 8) +
    box(58, 22, 52, 80, TOMATO, 8) +
    flat(56, 26, 6, 72, '#b5303c') +
    ring(22, 33, 6, SCREEN, 3) +
    dot(20, 31, 2, '#fff') +
    box(18, 46, 36, 28, SCREEN, 4, 3) +
    line('M24 53h12', '#fff', 3) +
    ring(26, 88, 5, MUSTARD, 3) +
    ring(44, 88, 5, CREAM, 3) +
    box(66, 32, 36, 16, INK, 3, 3) +
    line('M71 40h14', MINT, 3) +
    [0, 1, 2]
      .flatMap((c) => [0, 1].map((r) => box(67 + c * 12, 56 + r * 12, 9, 9, CREAM, 2, 2.5)))
      .join('') +
    box(67, 84, 34, 8, MUSTARD, 3, 2.5)
  );
}

// Bola mágica por la cara del ocho.
function eight() {
  return (
    ring(60, 62, 46, INK, 4) +
    line('M30 44a34 34 0 0 1 24-20', '#4a3c8c', 6) +
    dot(60, 62, 20, CREAM) +
    text(60, 72, '8', 26, INK)
  );
}

// Laberinto de bolita en una bandeja de madera, con agujeros y una bola de acero.
export const MAZE_COLORS = {
  board: '#e8c48a',
  wall: '#8a5a33',
  hole: '#201744',
  ball: '#c9d3e0',
  shine: '#ffffff',
};

function maze() {
  const c = MAZE_COLORS;
  return (
    box(10, 10, 100, 100, '#b47c40', 10) +
    box(20, 20, 80, 80, c.board, 3, 3) +
    line('M20 44h30M44 44v22M70 20v24M70 44h18M30 66h40M88 66v22M50 88v12M56 76h20', c.wall, 5) +
    dot(34, 32, 6, c.hole) +
    dot(80, 56, 6, c.hole) +
    dot(38, 82, 6, c.hole) +
    ring(86, 30, 7, c.ball, 3) +
    dot(84, 28, 2.5, c.shine)
  );
}

// Walkman de cinta, genérico: carcasa menta, ventana con dos bobinas y cable de auriculares.
function walkman() {
  const reel = (cx) => ring(cx, 64, 9, '#5e3a22', 3) + dot(cx, 64, 3.5, CREAM);
  return (
    box(30, 10, 10, 10, CREAM, 2, 3) +
    box(44, 10, 10, 10, MUSTARD, 2, 3) +
    box(58, 10, 10, 10, TOMATO, 2, 3) +
    box(14, 18, 92, 72, MINT, 10) +
    box(24, 28, 72, 50, INK, 6, 3) +
    flat(30, 34, 60, 14, CREAM, 2) +
    line('M34 41h36', TOMATO, 3) +
    flat(36, 54, 48, 20, '#3a2e6e', 4) +
    reel(46) +
    reel(74) +
    line('M60 90v8c0 10 18 6 18 16', INK, 3) +
    line('M78 114c0-6 12-6 12 0', INK, 3)
  );
}

const object = (body) => svg('0 0 120 120', body);

export const objectArt = {
  truco: object(truco()),
  solitaire: object(solitaire()),
  cubo: object(cubo()),
  pokedex: object(pokedex()),
  eight: object(eight()),
  maze: object(maze()),
  walkman: object(walkman()),
};

// Etiqueta de cartón con cordel. Es crema para que el texto (tinta, lo pone el DOM) tenga contraste:
// el hueco libre para el texto va de x 28 a x 114.
export const tagArt = svg(
  '0 0 120 40',
  line('M19 20C12 13 7 9 1 3', '#8a5a33', 2.5) +
    shape('M24 4h88a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H24L12 20z', CREAM, 3) +
    ring(20, 20, 3, CARD_DARK, 2),
);

// Walkman grande para el reproductor.
// - `[data-reel]`: bobinas con su 0,0 en el eje; giran con `transform: rotate()` sin más ajustes.
// - `[data-tape-side]`: vacío, su 0,0 es el centro del óvalo crema de la etiqueta (cabe una letra de 22 px).
export const walkmanArt = svg(
  '0 0 320 200',
  (() => {
    const teeth = [0, 60, 120, 180, 240, 300]
      .map((a) => at(`rotate(${a})`, flat(-2.5, -13, 5, 6, INK)))
      .join('');
    const reel = (side, cx, tape) =>
      at(
        `translate(${cx} 128)`,
        `<g data-reel="${side}">${ring(0, 0, tape, '#5e3a22', 3)}${line(`M0 ${-tape + 6}a${tape - 6} ${tape - 6} 0 0 1 ${tape - 8} 6`, '#7d5236', 3)}${ring(0, 0, 13, CREAM, 3)}${teeth}${dot(0, 0, 3, INK)}</g>`,
      );
    return (
      // Teclas de arriba: rebobinar, reproducir y parar.
      box(70, 6, 40, 22, CREAM, 4) +
      shape('M98 12v10l-7-5zM88 12v10l-7-5z', INK) +
      box(116, 6, 40, 22, MUSTARD, 4) +
      shape('M131 11v12l10-6z', INK) +
      box(162, 6, 40, 22, CREAM, 4) +
      flat(176, 12, 11, 10, INK) +
      // Carcasa y rueda de volumen a la derecha.
      box(10, 22, 300, 168, MINT, 18, 5) +
      line('M22 176h276', '#38a898', 4) +
      box(298, 70, 16, 56, '#38a898', 5, 4) +
      line('M302 80h8M302 92h8M302 104h8M302 116h8', INK, 2.5) +
      // Cinta: cuerpo tinta, etiqueta crema con raya y óvalo para la cara, ventana con las bobinas.
      box(48, 44, 224, 124, INK, 12, 4) +
      flat(62, 54, 196, 40, CREAM, 4) +
      line('M74 66h132M74 80h96', TOMATO, 4) +
      shape('M222 74a14 14 0 0 1 28 0a14 14 0 0 1-28 0z', '#fff', 3) +
      at('translate(236 74)', '<g data-tape-side></g>') +
      flat(82, 102, 156, 52, '#3a2e6e', 10) +
      line('M108 154h104', '#5e3a22', 4) +
      reel('left', 120, 26) +
      reel('right', 200, 20) +
      // Rejilla del altavoz y la clavija del auricular.
      dot(30, 60, 4, INK) +
      dot(30, 76, 4, INK) +
      dot(30, 92, 4, INK) +
      box(22, 140, 16, 16, CREAM, 8, 3) +
      dot(30, 148, 3, INK)
    );
  })(),
);

// Bola mágica grande, vista por la ventana. `[data-window]` está vacío y su 0,0 es el centro del líquido:
// el triángulo con la respuesta cabe en un círculo de radio 44.
export const eightBallArt = svg(
  '0 0 240 240',
  // Borde lila: la bola es tinta y tiene que verse también sobre el fondo de la página.
  `<circle cx="120" cy="120" r="114" fill="${INK}" stroke="#6a5cb0" stroke-width="4"/>` +
    line('M44 86a84 84 0 0 1 56-56', '#4a3c8c', 12) +
    dot(60, 64, 6, '#6a5cb0') +
    ring(120, 128, 54, '#120c2c', 6) +
    dot(120, 128, 48, '#1d3f8f') +
    line('M92 106a36 36 0 0 1 22-14', '#2f5bb5', 5) +
    at('translate(120 128)', '<g data-window></g>'),
);
