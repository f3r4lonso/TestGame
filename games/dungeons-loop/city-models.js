// Modelos de la ciudad, hechos con código. Cada edificio se reconoce por su color y un detalle
// propio. Una casilla = 1 unidad; la geometría se construye en coordenadas de la ciudad.
import { part, merge, box, cone, cyl, ico, sph, oct } from './models.js';

const STONE = 0x9a978c;
const WOOD = 0x7a5230;
const DARK = 0x3a2c22;
const LEAF = 0x3d8a45;

// Casa que ocupa sus casillas, unidas entre sí
function house(cells, wall, roof, h = 0.55) {
  const list = [];
  const has = (x, y) => cells.some(([cx, cy]) => cx === x && cy === y);
  for (const [x, y] of cells) {
    const cx = x + 0.5;
    const cz = y + 0.5;
    list.push(part(box(0.82, h, 0.82), wall, { x: cx, y: h / 2, z: cz }));
    list.push(part(box(0.9, 0.12, 0.9), roof, { x: cx, y: h + 0.06, z: cz }));
    list.push(part(cone(0.56, 0.34, 4), roof, { x: cx, y: h + 0.29, z: cz, ry: Math.PI / 4 }));
    if (has(x + 1, y)) {
      list.push(part(box(0.3, h, 0.62), wall, { x: x + 1, y: h / 2, z: cz }));
      list.push(part(box(0.36, 0.12, 0.7), roof, { x: x + 1, y: h + 0.06, z: cz }));
    }
    if (has(x, y + 1)) {
      list.push(part(box(0.62, h, 0.3), wall, { x: cx, y: h / 2, z: y + 1 }));
      list.push(part(box(0.7, 0.12, 0.36), roof, { x: cx, y: h + 0.06, z: y + 1 }));
    }
  }
  const [dx, dy] = cells.reduce((a, b) => (b[1] > a[1] ? b : a));
  list.push(part(box(0.24, 0.32, 0.04), DARK, { x: dx + 0.5, y: 0.16, z: dy + 0.92 }));
  return list;
}

const chimney = (x, z, y = 0.95) => [
  part(box(0.16, 0.5, 0.16), STONE, { x, y, z }),
  part(ico(0.1), 0xcfd2d6, { x, y: y + 0.42, z }),
];
const sign = (x, z, color, y = 1.25) => [
  part(cyl(0.025, 0.025, 0.6, 5), DARK, { x, y: y - 0.2, z }),
  part(box(0.3, 0.2, 0.04), color, { x: x + 0.16, y: y + 0.02, z }),
];
const tree = (x, z, s = 1) => [
  part(cyl(0.05, 0.08, 0.35, 5), WOOD, { x, y: 0.17 * s, z, s }),
  part(ico(0.3), LEAF, { x, y: 0.55 * s, z, s }),
];

// `a` y `b`: primera y última casilla del edificio (centro)
const MODELS = {
  granja: (cells) => {
    const list = [];
    cells.forEach(([x, y], i) => {
      if (i === 0) return list.push(...house([[x, y]], 0xd8c39a, 0xb4452f, 0.45));
      list.push(part(box(0.94, 0.08, 0.94), 0x6b4a2b, { x: x + 0.5, y: 0.04, z: y + 0.5 }));
      for (const dz of [0.22, 0.5, 0.78]) {
        for (const dx of [0.22, 0.5, 0.78]) {
          list.push(part(cone(0.08, 0.24, 5), 0xe2c24a, { x: x + dx, y: 0.2, z: y + dz }));
        }
      }
    });
    return list;
  },
  herbolario: (cells, a, b) => [
    ...house(cells, 0xcdd8b4, 0x4f7a3a),
    ...sign(a[0], a[1], 0x6fbf4a),
    part(ico(0.18), 0x6fbf4a, { x: b[0] + 0.3, y: 0.14, z: b[1] + 0.3 }),
  ],
  carpinteria: (cells, a, b) => [
    ...house(cells, 0xb98a55, 0x7a5230, 0.45),
    ...[-0.12, 0.12].map((dz) =>
      part(cyl(0.09, 0.09, 0.8, 7), 0x8a5f36, { x: b[0], y: 0.95, z: b[1] + dz, rz: Math.PI / 2 }),
    ),
  ],
  mina: (cells, a) => [
    ...cells.map(([x, y], i) =>
      part(ico(0.55), i % 2 ? 0x7d7f86 : 0x8d9098, { x: x + 0.5, y: 0.2, z: y + 0.5, sy: 0.8 }),
    ),
    part(box(0.6, 0.55, 0.2), DARK, { x: a[0] + 0.5, y: 0.28, z: a[1] + 1.4 }),
    part(box(0.76, 0.12, 0.26), WOOD, { x: a[0] + 0.5, y: 0.62, z: a[1] + 1.4 }),
  ],
  cocina: (cells, a) => [
    ...house(cells, 0xe3cfa8, 0xc0672f),
    ...chimney(a[0], a[1]),
    ...chimney(a[0] + 1, a[1], 0.9),
  ],
  herreria: (cells, a, b) => [
    ...house(cells, 0x8b8680, 0x3b3f4a),
    ...chimney(a[0], a[1], 1.1),
    part(box(0.36, 0.16, 0.16), 0x2b2e35, { x: b[0] + 0.3, y: 0.95, z: b[1] }),
    part(box(0.14, 0.12, 0.1), 0xff7a1f, { x: b[0] + 0.3, y: 1.1, z: b[1] }),
  ],
  almacen: (cells, a, b) => [
    ...house(cells, 0xa9865c, 0x5d6b75, 0.7),
    part(box(0.26, 0.26, 0.26), WOOD, { x: a[0] - 0.2, y: 0.13, z: a[1] + 0.4 }),
    part(box(0.2, 0.2, 0.2), 0x8a5f36, { x: b[0] + 0.25, y: 0.1, z: b[1] + 0.4 }),
  ],
  molino: (cells, a) => [
    part(cyl(0.26, 0.38, 1.1, 8), 0xe8dcc0, { x: a[0], y: 0.55, z: a[1] }),
    part(cone(0.34, 0.35, 8), 0x9a4a32, { x: a[0], y: 1.27, z: a[1] }),
    ...[Math.PI / 4, -Math.PI / 4].map((rz) =>
      part(box(0.12, 1.1, 0.04), 0xf2ead8, { x: a[0], y: 0.95, z: a[1] + 0.38, rz }),
    ),
  ],
  dormitorios: (cells) => [
    ...house(cells, 0xd5c0b0, 0x7b4b6b),
    ...cells.map(([x, y]) =>
      part(box(0.04, 0.18, 0.2), 0xffe28a, { x: x + 0.92, y: 0.32, z: y + 0.5 }),
    ),
  ],
  guardia: (cells, a) => [
    part(box(0.5, 1.2, 0.5), STONE, { x: a[0], y: 0.6, z: a[1] }),
    part(box(0.72, 0.14, 0.72), 0x7f7c72, { x: a[0], y: 1.27, z: a[1] }),
    ...sign(a[0], a[1], 0xc23b32, 1.8),
  ],
  taberna: (cells, a, b) => [
    ...house(cells, 0xd9b27a, 0x8a3b2a),
    ...chimney(a[0], a[1]),
    part(cyl(0.17, 0.17, 0.3, 8), WOOD, { x: b[0] + 0.38, y: 0.15, z: b[1] + 0.3 }),
    ...sign(b[0], b[1], 0xf2c14e),
  ],
  templo: (cells, a, b) => [
    ...house(cells, 0xece7da, 0xd0a93a, 0.7),
    part(cone(0.2, 0.9, 8), 0xf6e7a8, { x: b[0], y: 1.55, z: b[1] }),
    part(sph(0.1), 0xffe36a, { x: b[0], y: 2.08, z: b[1] }),
  ],
  mascotas: (cells, a, b) => [
    ...house(cells, 0xd8b99a, 0x3f8f8a),
    part(sph(0.17), 0xc99a62, { x: b[0] + 0.28, y: 0.2, z: b[1] + 0.34 }),
    part(sph(0.1), 0xc99a62, { x: b[0] + 0.4, y: 0.36, z: b[1] + 0.42 }),
  ],
  libreria: (cells, a, b) => [
    ...house(cells, 0xc7c3d8, 0x3d4a8a, 0.65),
    part(box(0.3, 0.08, 0.24), 0xb23b3b, { x: b[0], y: 1.2, z: b[1] }),
    part(box(0.28, 0.08, 0.22), 0x3b8a52, { x: b[0], y: 1.29, z: b[1], ry: 0.4 }),
  ],
  taller: (cells, a, b) => [
    ...house(cells, 0xb7a58c, 0x6a5a8a),
    part(cyl(0.24, 0.24, 0.1, 8), 0x8a8d94, { x: b[0], y: 1.2, z: b[1], rx: Math.PI / 2 }),
    part(cyl(0.08, 0.08, 0.14, 6), DARK, { x: b[0], y: 1.2, z: b[1], rx: Math.PI / 2 }),
  ],
  liceo: (cells, a) => [
    ...house(cells, 0xdedacb, 0x2f6f96, 0.65),
    ...cells.map(([x, y]) =>
      part(cyl(0.07, 0.07, 0.65, 8), 0xf2efe6, { x: x + 0.5, y: 0.32, z: y + 0.94 }),
    ),
  ],
  estatua: (cells, a) => [
    part(box(0.6, 0.3, 0.6), STONE, { x: a[0], y: 0.15, z: a[1] }),
    part(cyl(0.12, 0.2, 0.55, 7), 0xd0a93a, { x: a[0], y: 0.57, z: a[1] }),
    part(sph(0.15), 0xd0a93a, { x: a[0], y: 0.99, z: a[1] }),
  ],
  fuente: (cells, a) => [
    part(cyl(0.45, 0.45, 0.2, 10), STONE, { x: a[0], y: 0.1, z: a[1] }),
    part(cyl(0.38, 0.38, 0.06, 10), 0x4aa3ff, { x: a[0], y: 0.21, z: a[1] }),
    part(cyl(0.07, 0.1, 0.5, 6), STONE, { x: a[0], y: 0.4, z: a[1] }),
    part(oct(0.14), 0x9fd4ff, { x: a[0], y: 0.78, z: a[1] }),
  ],
  armas: (cells) => [
    ...cells.map(([x, y]) =>
      part(box(0.96, 0.06, 0.96), 0xc2a36a, { x: x + 0.5, y: 0.03, z: y + 0.5 }),
    ),
    ...cells.flatMap(([x, y], i) =>
      i % 3
        ? [
            part(cyl(0.05, 0.05, 0.6, 5), WOOD, { x: x + 0.5, y: 0.3, z: y + 0.5 }),
            part(box(0.4, 0.08, 0.08), WOOD, { x: x + 0.5, y: 0.45, z: y + 0.5 }),
            part(sph(0.12), 0xb4452f, { x: x + 0.5, y: 0.68, z: y + 0.5 }),
          ]
        : [part(cyl(0.2, 0.2, 0.08, 10), 0xc23b32, { x: x + 0.5, y: 0.4, z: y + 0.5, rx: 1.4 })],
    ),
  ],
  fundicion: (cells, a) => [
    ...house(cells, 0x6d625c, 0x2f2a28),
    ...chimney(a[0], a[1], 1.2),
    ...chimney(a[0] + 1, a[1] + 1, 1.2),
    part(box(0.4, 0.28, 0.06), 0xff8a2a, { x: a[0] + 0.5, y: 0.24, z: a[1] + 1.44 }),
  ],
  torre: (cells, a) => [
    part(cyl(0.3, 0.38, 1.3, 8), 0x9a9aa4, { x: a[0], y: 0.65, z: a[1] }),
    part(cyl(0.44, 0.36, 0.18, 8), 0x7d7d88, { x: a[0], y: 1.39, z: a[1] }),
    part(box(0.16, 0.3, 0.05), DARK, { x: a[0], y: 0.25, z: a[1] + 0.36 }),
    ...sign(a[0], a[1], 0xc23b32, 1.95),
  ],
  arboleda: (cells, a) => [
    ...tree(a[0] - 0.2, a[1] - 0.15),
    ...tree(a[0] + 0.22, a[1] + 0.05, 0.8),
    ...tree(a[0] - 0.05, a[1] + 0.25, 0.65),
  ],
};

export function buildingGeometry(type, cells) {
  const center = ([x, y]) => [x + 0.5, y + 0.5];
  return merge(MODELS[type](cells, center(cells[0]), center(cells[cells.length - 1])));
}

// Castillo de `w` × `h` casillas con cuatro torres y torre del homenaje
export function castleGeometry({ x, y, w, h }) {
  const cx = x + w / 2;
  const cz = y + h / 2;
  const list = [
    part(box(w - 0.3, 1, h - 0.3), 0xb9b4a6, { x: cx, y: 0.5, z: cz }),
    part(box(0.9, 1.6, 0.9), 0xcac5b6, { x: cx, y: 0.8, z: cz }),
    part(cone(0.75, 0.9, 4), 0x8f2f3a, { x: cx, y: 2.05, z: cz, ry: Math.PI / 4 }),
    part(box(0.5, 0.6, 0.06), DARK, { x: cx, y: 0.3, z: cz + h / 2 - 0.14 }),
    ...sign(cx, cz, 0xf2c14e, 2.9),
  ];
  for (const px of [x + 0.2, x + w - 0.2]) {
    for (const pz of [y + 0.2, y + h - 0.2]) {
      list.push(part(cyl(0.26, 0.3, 1.5, 8), 0xaaa597, { x: px, y: 0.75, z: pz }));
      list.push(part(cone(0.34, 0.55, 8), 0x8f2f3a, { x: px, y: 1.77, z: pz }));
    }
  }
  return merge(list);
}

// Muralla alrededor de un mapa de `size` × `size`
export function wallGeometry(size) {
  const list = [];
  for (let i = 0; i <= size; i += 2) {
    for (const [px, pz] of [
      [i, -0.4],
      [i, size + 0.4],
      [-0.4, i],
      [size + 0.4, i],
    ]) {
      list.push(part(box(0.7, 0.9, 0.7), STONE, { x: px, y: 0.45, z: pz }));
    }
  }
  const mid = size / 2;
  for (const z of [-0.4, size + 0.4]) {
    list.push(part(box(size, 0.5, 0.35), 0x8a877d, { x: mid, y: 0.25, z }));
  }
  for (const x of [-0.4, size + 0.4]) {
    list.push(part(box(0.35, 0.5, size), 0x8a877d, { x, y: 0.25, z: mid }));
  }
  return merge(list);
}
