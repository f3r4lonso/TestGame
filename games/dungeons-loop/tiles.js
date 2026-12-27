// Modelos 3D de las cartas colocadas, todos ORIGINALES y construidos con primitivas de Three.js.
// Cada modelo ocupa un bloque de 2 × 2 casillas: coordenadas locales (x, z) ∈ [-1, 1], y = 0 es el
// suelo (o la losa del camino). Las cartas de camino dejan libre el centro, donde pelea el héroe.
import * as THREE from './lib/three/three.module.js';
import { part, merge, box, cone, cyl, ico, sph, oct, rand2 } from './models.js';

const PI = Math.PI;

// ---- Piezas reutilizables ----
const PINE_OK = [0x2c6a3b, 0x378046, 0x44965a];
const PINE_DEAD = [0x4a3b45, 0x5a4852, 0x6b5764];

function pine(list, px, pz, k, pal = PINE_OK, trunk = 0x6b4a2b) {
  list.push(part(cyl(0.06, 0.09, 0.4, 5), trunk, { x: px, z: pz, y: 0.2 * k, s: k }));
  list.push(part(cone(0.4, 0.62, 6), pal[0], { x: px, z: pz, y: 0.62 * k, s: k }));
  list.push(part(cone(0.32, 0.55, 6), pal[1], { x: px, z: pz, y: 0.98 * k, s: k }));
  list.push(part(cone(0.22, 0.45, 6), pal[2], { x: px, z: pz, y: 1.3 * k, s: k }));
}
function roundTree(list, px, pz, k, leaf = [0x4f9a3e, 0x63ae4c], trunk = 0x6e4c2e) {
  list.push(part(cyl(0.07, 0.1, 0.5, 5), trunk, { x: px, z: pz, y: 0.25 * k, s: k }));
  list.push(part(ico(0.4, 0), leaf[0], { x: px, z: pz, y: 0.8 * k, sy: 0.9, s: k }));
  list.push(part(ico(0.26, 0), leaf[1], { x: px + 0.2 * k, z: pz + 0.1 * k, y: 0.65 * k, s: k }));
}
function deadTree(list, px, pz, k, color = 0x3b2f2a) {
  list.push(part(cyl(0.035, 0.08, 0.9 * k, 5), color, { x: px, z: pz, y: 0.45 * k, rz: 0.1 }));
  list.push(
    part(cyl(0.015, 0.035, 0.45 * k, 4), color, { x: px + 0.1 * k, z: pz, y: 0.78 * k, rz: -0.9 }),
  );
  list.push(
    part(cyl(0.015, 0.03, 0.4 * k, 4), color, { x: px - 0.09 * k, z: pz, y: 0.65 * k, rz: 1.0 }),
  );
  list.push(
    part(cyl(0.012, 0.025, 0.3 * k, 4), color, { x: px, z: pz + 0.07 * k, y: 0.85 * k, rx: 0.9 }),
  );
}
function rockAt(list, px, pz, s, color = 0x8a8d94, ry = 0, sy = 0.75) {
  list.push(part(ico(0.3, 0), color, { x: px, z: pz, y: 0.3 * s * sy * 0.6, s, sy, ry }));
}
function tuft(list, px, pz, s = 1, color = 0x6bb04a) {
  list.push(part(cone(0.04, 0.26 * s, 4), color, { x: px, z: pz, y: 0.13 * s, rz: 0.15 }));
  list.push(part(cone(0.04, 0.2 * s, 4), 0x7cc25a, { x: px + 0.05, z: pz, y: 0.1 * s, rz: -0.35 }));
  list.push(part(cone(0.04, 0.22 * s, 4), 0x5c9f3e, { x: px - 0.04, z: pz, y: 0.11 * s, rx: 0.3 }));
}
function flower(list, px, pz, color, h = 0.22) {
  list.push(part(cyl(0.012, 0.012, h, 3), 0x4c8c38, { x: px, z: pz, y: h / 2 }));
  list.push(part(ico(0.055, 0), color, { x: px, z: pz, y: h + 0.02 }));
  list.push(part(ico(0.02, 0), 0xf6d34a, { x: px, z: pz, y: h + 0.06 }));
}
function mushroom(list, px, pz, cap, s = 1) {
  list.push(part(cyl(0.025 * s, 0.035 * s, 0.1 * s, 5), 0xece3c6, { x: px, z: pz, y: 0.05 * s }));
  list.push(
    part(new THREE.SphereGeometry(0.07 * s, 7, 4, 0, PI * 2, 0, PI / 2), cap, {
      x: px,
      z: pz,
      y: 0.1 * s,
    }),
  );
}
const ring = (n, R, f) => {
  for (let i = 0; i < n; i++)
    f((i / n) * PI * 2, i, Math.cos((i / n) * PI * 2) * R, Math.sin((i / n) * PI * 2) * R);
};
const bone = 0xe6e0cc;

function tombstone(list, px, pz, ry, stone = 0xa9a9b4, kind = 0) {
  if (kind === 0) {
    list.push(part(box(0.26, 0.38, 0.09), stone, { x: px, y: 0.19, z: pz, ry }));
    list.push(part(cyl(0.13, 0.13, 0.09, 8), stone, { x: px, y: 0.38, z: pz, rx: PI / 2, ry }));
    list.push(part(box(0.06, 0.18, 0.02), 0x77777f, { x: px, y: 0.24, z: pz, ry }));
  } else {
    // cruz
    list.push(part(box(0.09, 0.5, 0.09), stone, { x: px, y: 0.25, z: pz, ry }));
    list.push(part(box(0.3, 0.09, 0.09), stone, { x: px, y: 0.36, z: pz, ry }));
  }
  list.push(part(ico(0.16, 0), 0x5d4a3a, { x: px, y: 0.03, z: pz + 0.2, sy: 0.4, sx: 1.4 }));
}

// ---------- CAMINO ----------
function nido(x, y) {
  const web = 0xf2f4f7;
  const list = [];
  for (let i = 0; i < 4; i++)
    list.push(part(box(1.8, 0.012, 0.022), web, { y: 0.03, ry: (i / 4) * PI }));
  for (const R of [0.4, 0.68, 0.95]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      const len = 2 * R * Math.sin(PI / 8);
      const rm = R * Math.cos(PI / 8);
      list.push(
        part(box(len, 0.012, 0.022), web, {
          x: Math.cos(a) * rm,
          y: 0.032,
          z: Math.sin(a) * rm,
          ry: -(a + PI / 2),
        }),
      );
    }
  }
  const r = rand2(x, y, 11);
  for (const [cx, cz] of [
    [-0.74, -0.72],
    [0.76, 0.74],
  ]) {
    list.push(part(ico(0.28, 0), 0x4a4552, { x: cx, y: 0.08, z: cz, sy: 0.4 }));
    for (let i = 0; i < 6; i++) {
      list.push(
        part(sph(0.09 + r() * 0.03, 6, 5), i % 3 ? 0xece3c6 : 0xcfc4a2, {
          x: cx + (r() - 0.5) * 0.36,
          y: 0.17 + r() * 0.06,
          z: cz + (r() - 0.5) * 0.36,
          sy: 1.15,
        }),
      );
    }
  }
  // árbol seco con capullo y telarañas
  deadTree(list, 0.78, -0.78, 1.05, 0x4a3b30);
  list.push(part(sph(0.12, 6, 5), 0xe9ecef, { x: 0.78, y: 0.55, z: -0.62, sy: 2.1 }));
  list.push(part(cyl(0.008, 0.008, 0.4, 3), web, { x: 0.78, y: 0.9, z: -0.62 }));
  list.push(part(box(0.9, 0.012, 0.012), web, { x: 0.35, y: 0.7, z: -0.78, rz: -0.35 }));
  list.push(part(box(0.012, 0.012, 0.8), web, { x: 0.78, y: 0.55, z: -0.4, rz: 0.2 }));
  return merge(list);
}

function cementerio(x, y, variant) {
  const nec = variant === 'necropolis';
  const stone = nec ? 0x7d7195 : 0xa9a9b4;
  const iron = 0x2b2b35;
  const list = [part(box(1.7, 0.02, 1.7), nec ? 0x3a2f4d : 0x4a4458, { y: 0.012 })];
  tombstone(list, -0.74, -0.7, 0.1, stone, 0);
  tombstone(list, 0.74, 0.72, -0.15, stone, 1);
  tombstone(list, -0.72, 0.74, 0.2, stone, 0);
  tombstone(list, 0.72, -0.5, -0.1, stone, 0);
  // verja trasera y lateral
  for (const px of [-0.9, -0.45, 0, 0.45, 0.9]) {
    list.push(part(box(0.05, 0.4, 0.05), iron, { x: px, y: 0.2, z: -0.97 }));
    list.push(part(cone(0.04, 0.1, 4), iron, { x: px, y: 0.45, z: -0.97 }));
  }
  list.push(part(box(1.85, 0.03, 0.03), iron, { y: 0.3, z: -0.97 }));
  for (const pz of [-0.5, 0, 0.5]) {
    list.push(part(box(0.05, 0.4, 0.05), iron, { x: -0.97, y: 0.2, z: pz }));
    list.push(part(cone(0.04, 0.1, 4), iron, { x: -0.97, y: 0.45, z: pz }));
  }
  list.push(part(box(0.03, 0.03, 1.1), iron, { x: -0.97, y: 0.3, z: 0 }));
  deadTree(list, 0.85, -0.86, 1.15);
  list.push(part(sph(0.06, 6, 5), bone, { x: 0.25, y: 0.05, z: 0.9 })); // calavera
  if (nec) {
    for (const [px, pz, h] of [
      [-0.35, -0.82, 0.55],
      [0.4, 0.88, 0.45],
      [-0.9, 0.2, 0.4],
    ]) {
      list.push(part(oct(0.12), 0xb36bff, { x: px, y: h, z: pz, sy: 2 }));
    }
  }
  return merge(list);
}

function guarida(x, y) {
  const r = rand2(x, y, 13);
  const list = [];
  // peñasco con la boca de la guarida
  rockAt(list, -0.72, -0.68, 1.9, 0x75747c, 0.3, 0.8);
  rockAt(list, -0.35, -0.9, 1.3, 0x84838b, 1.1, 0.8);
  rockAt(list, -1.0, -0.2, 1.2, 0x6d6c74, 2, 0.8);
  list.push(part(box(0.5, 0.42, 0.06), 0x15131a, { x: -0.62, y: 0.26, z: -0.34, rx: -0.1 }));
  rockAt(list, 0.82, 0.8, 1.0, 0x7d7c84, 0.5);
  rockAt(list, 0.55, 0.95, 0.6, 0x908f98, 1.5);
  // paja y huesos
  for (let i = 0; i < 9; i++) {
    list.push(
      part(cone(0.03, 0.2, 4), 0xb59a55, {
        x: -0.5 + (r() - 0.5) * 0.7,
        y: 0.1,
        z: -0.1 + (r() - 0.5) * 0.4,
        rz: (r() - 0.5) * 1.4,
        rx: (r() - 0.5) * 1.4,
      }),
    );
  }
  for (let i = 0; i < 7; i++) {
    const px = (r() - 0.5) * 1.7;
    const pz = (r() - 0.5) * 1.7;
    if (Math.hypot(px, pz) < 0.6) continue;
    list.push(
      part(cyl(0.02, 0.025, 0.2, 4), bone, { x: px, y: 0.03, z: pz, rz: PI / 2, ry: r() * 3 }),
    );
    list.push(part(sph(0.03, 5, 4), bone, { x: px + 0.1, y: 0.04, z: pz }));
  }
  list.push(part(sph(0.08, 6, 5), bone, { x: 0.7, y: 0.07, z: -0.7, sy: 0.9 }));
  for (const [px, pz] of [
    [0.4, 0.5],
    [0.55, 0.65],
    [-0.5, 0.65],
    [-0.65, 0.78],
  ]) {
    list.push(part(ico(0.04, 0), 0x4a4136, { x: px, y: 0.012, z: pz, sy: 0.3 }));
  }
  return merge(list);
}

function pantano(x, y, variant) {
  const rot = variant === 'podrido';
  const r = rand2(x, y, 15);
  const water = rot ? 0x3c5a24 : 0x4f7a2a;
  const list = [];
  for (const [px, pz, s] of [
    [-0.62, -0.5, 1],
    [0.55, 0.62, 0.9],
    [0.72, -0.62, 0.7],
    [-0.62, 0.72, 0.6],
  ]) {
    list.push(part(cyl(0.42 * s, 0.42 * s, 0.025, 9), 0x3b3a22, { x: px, y: 0.012, z: pz }));
    list.push(part(cyl(0.36 * s, 0.36 * s, 0.03, 9), water, { x: px, y: 0.016, z: pz }));
    list.push(
      part(cyl(0.2 * s, 0.2 * s, 0.032, 8), 0x7fb24a, { x: px + 0.06, y: 0.018, z: pz - 0.04 }),
    );
  }
  for (const [px, pz] of [
    [-0.55, -0.45],
    [0.55, 0.58],
    [0.7, -0.6],
  ]) {
    list.push(part(cyl(0.11, 0.11, 0.03, 7), 0x5f8f33, { x: px + 0.15, y: 0.034, z: pz + 0.1 }));
    list.push(
      part(sph(0.05 + r() * 0.03, 6, 5), 0xa9e052, { x: px - 0.12, y: 0.06, z: pz + 0.12 }),
    );
    list.push(part(sph(0.04, 6, 5), 0xa9e052, { x: px + 0.05, y: 0.07, z: pz - 0.2 }));
  }
  // juncos con espiga
  for (const [cx, cz] of [
    [-0.9, 0.0],
    [0.92, 0.2],
    [0.1, -0.92],
  ]) {
    for (let i = 0; i < 5; i++) {
      const px = cx + (r() - 0.5) * 0.3;
      const pz = cz + (r() - 0.5) * 0.3;
      const h = 0.5 + r() * 0.3;
      list.push(
        part(cyl(0.012, 0.015, h, 3), 0x5e7a3a, { x: px, y: h / 2, z: pz, rz: (r() - 0.5) * 0.3 }),
      );
      list.push(part(cyl(0.03, 0.03, 0.12, 5), 0x6b4a2b, { x: px, y: h, z: pz }));
    }
  }
  // tocón con musgo
  list.push(part(cyl(0.14, 0.17, 0.3, 6), 0x4a3b2c, { x: -0.85, y: 0.15, z: -0.9 }));
  list.push(part(ico(0.14, 0), 0x5f8f33, { x: -0.85, y: 0.31, z: -0.9, sy: 0.4 }));
  mushroom(list, 0.85, 0.95, rot ? 0x9be06a : 0xd8523f, 1.2);
  if (rot) deadTree(list, -0.9, 0.8, 1.2, 0x2f2a28);
  return merge(list);
}

function campamento(x, y) {
  const list = [];
  // tienda
  list.push(
    part(cone(0.66, 0.85, 4), 0xc7a96c, { x: -0.62, y: 0.43, z: -0.6, ry: PI / 4, sx: 1.1 }),
  );
  list.push(
    part(cone(0.67, 0.2, 4), 0xa93a2f, { x: -0.62, y: 0.78, z: -0.6, ry: PI / 4, sx: 1.1 }),
  );
  list.push(part(box(0.24, 0.4, 0.03), 0x2a1f18, { x: -0.62, y: 0.2, z: -0.2 }));
  list.push(part(cyl(0.02, 0.02, 0.35, 4), 0x5a3b22, { x: -0.62, y: 0.98, z: -0.6 }));
  // hoguera pequeña apagada-encendida
  ring(7, 0.2, (a, i, cx, cz) =>
    list.push(
      part(ico(0.07, 0), i % 2 ? 0x8b8d93 : 0x6f7279, {
        x: 0.68 + cx,
        y: 0.04,
        z: -0.62 + cz,
        sy: 0.7,
      }),
    ),
  );
  for (let i = 0; i < 3; i++) {
    list.push(
      part(cyl(0.035, 0.04, 0.4, 5), 0x5b3a22, {
        x: 0.68,
        y: 0.08,
        z: -0.62,
        rz: PI / 2 - 0.3,
        ry: (i / 3) * PI,
      }),
    );
  }
  list.push(part(cone(0.1, 0.32, 5), 0xff6a1f, { x: 0.68, y: 0.26, z: -0.62 }));
  list.push(part(cone(0.06, 0.24, 5), 0xffd25a, { x: 0.68, y: 0.22, z: -0.62 }));
  // cajas, barril y saco
  list.push(part(box(0.34, 0.3, 0.34), 0x8a5e32, { x: 0.74, y: 0.15, z: 0.74, ry: 0.3 }));
  list.push(part(box(0.26, 0.24, 0.26), 0x9a6c3c, { x: 0.45, y: 0.12, z: 0.92, ry: -0.2 }));
  list.push(part(cyl(0.16, 0.16, 0.34, 8), 0x6e4627, { x: 0.95, y: 0.17, z: 0.36 }));
  list.push(part(cyl(0.17, 0.17, 0.03, 8), 0x3a3a42, { x: 0.95, y: 0.2, z: 0.36 }));
  list.push(part(ico(0.17, 0), 0xb8a77a, { x: -0.9, y: 0.12, z: 0.7, sy: 0.9 }));
  // estandarte andrajoso y espada clavada
  list.push(part(cyl(0.025, 0.03, 1.4, 5), 0x4a3b2c, { x: -0.92, y: 0.7, z: 0.2 }));
  list.push(part(box(0.5, 0.32, 0.02), 0x8d2a22, { x: -0.68, y: 1.22, z: 0.2 }));
  list.push(part(box(0.14, 0.16, 0.02), 0x8d2a22, { x: -0.38, y: 1.14, z: 0.2, rz: -0.3 }));
  list.push(part(box(0.05, 0.5, 0.012), 0xb7b2a5, { x: 0.15, y: 0.3, z: 0.95, rz: 0.15 }));
  list.push(part(box(0.2, 0.04, 0.03), 0x8a6a3a, { x: 0.15, y: 0.5, z: 0.95, rz: 0.15 }));
  return merge(list);
}

function cripta(x, y) {
  const stone = 0x7a7a86;
  const list = [];
  list.push(part(box(1.7, 0.1, 0.8), 0x5e5e69, { y: 0.05, z: -0.6 })); // zócalo
  list.push(part(box(1.5, 0.8, 0.66), stone, { y: 0.5, z: -0.62 }));
  list.push(
    part(cone(0.7, 0.55, 4), 0x45454f, { y: 1.18, z: -0.62, ry: PI / 4, sx: 1.55, sz: 0.95 }),
  );
  list.push(part(box(0.44, 0.62, 0.06), 0x15151a, { y: 0.41, z: -0.27 })); // puerta
  list.push(part(cyl(0.22, 0.22, 0.06, 8), 0x15151a, { y: 0.72, z: -0.27, rx: PI / 2 }));
  list.push(part(box(0.62, 0.08, 0.09), 0x666672, { y: 0.8, z: -0.26 }));
  list.push(part(sph(0.08, 6, 5), bone, { y: 0.93, z: -0.25 })); // calavera sobre la puerta
  for (const px of [-0.7, 0.7])
    list.push(part(box(0.1, 0.86, 0.1), 0x666672, { x: px, y: 0.5, z: -0.26 }));
  // antorchas de llama verde
  for (const px of [-0.55, 0.55]) {
    list.push(part(cyl(0.025, 0.03, 0.7, 4), 0x3a3a42, { x: px, y: 0.35, z: -0.08 }));
    list.push(part(cone(0.07, 0.24, 5), 0x66ff7a, { x: px, y: 0.8, z: -0.08 }));
    list.push(part(cone(0.04, 0.17, 5), 0xd2ffd8, { x: px, y: 0.78, z: -0.08 }));
  }
  // columnas rotas y huesos
  list.push(part(cyl(0.12, 0.14, 0.55, 7), 0x9a9aa6, { x: 0.85, y: 0.28, z: 0.7 }));
  list.push(part(ico(0.13, 0), 0x9a9aa6, { x: 0.85, y: 0.57, z: 0.7, sy: 0.6 }));
  list.push(part(cyl(0.12, 0.14, 0.3, 7), 0x9a9aa6, { x: -0.85, y: 0.15, z: 0.75 }));
  for (let i = 0; i < 5; i++) {
    list.push(
      part(cyl(0.02, 0.025, 0.2, 4), bone, {
        x: 0.35 + i * 0.07,
        y: 0.03 + (i % 2) * 0.03,
        z: 0.9,
        rz: PI / 2,
        ry: i,
      }),
    );
  }
  list.push(part(sph(0.07, 6, 5), bone, { x: 0.55, y: 0.09, z: 0.85 }));
  return merge(list);
}

function altar(x, y, variant) {
  const nec = variant === 'necropolis';
  const list = [];
  ring(14, 0.92, (a, i, px, pz) =>
    list.push(
      part(box(0.3, 0.012, 0.03), nec ? 0xc08bff : 0x8a46c8, {
        x: px,
        y: 0.025,
        z: pz,
        ry: -a + PI / 2,
      }),
    ),
  );
  for (const [px, pz] of [
    [-0.82, -0.82],
    [0.82, -0.82],
    [-0.82, 0.82],
    [0.82, 0.82],
  ]) {
    list.push(part(cyl(0.07, 0.15, 1.05, 4), 0x1d1826, { x: px, y: 0.52, z: pz, ry: PI / 4 }));
    list.push(part(oct(nec ? 0.17 : 0.13), 0xb36bff, { x: px, y: 1.3, z: pz, sy: 1.7 }));
  }
  // ara con calavera y velas
  list.push(part(box(0.95, 0.28, 0.45), 0x2a2433, { y: 0.14, z: -0.78 }));
  list.push(part(box(1.05, 0.08, 0.55), 0x3a3246, { y: 0.32, z: -0.78 }));
  list.push(part(sph(0.1, 6, 5), bone, { x: 0.0, y: 0.45, z: -0.78 }));
  for (const px of [-0.35, 0.35]) {
    list.push(part(cyl(0.04, 0.04, 0.22, 5), 0xd8d0b8, { x: px, y: 0.47, z: -0.78 }));
    list.push(part(cone(0.03, 0.09, 4), 0xffd25a, { x: px, y: 0.62, z: -0.78 }));
  }
  list.push(part(box(0.18, 0.012, 0.3), 0x7a1f2a, { x: 0.45, y: 0.365, z: -0.78 }));
  return merge(list);
}

// ---------- JUNTO AL CAMINO ----------
function torre(x, y, variant) {
  const up = variant.startsWith('montana') ? 0.6 : 0;
  const level = Number(/nv(\d)/.exec(variant)?.[1] ?? 1);
  const list = [];
  // Un anillo dorado por cada nivel ganado
  for (let i = 1; i < level; i++) {
    list.push(part(cyl(0.64, 0.64, 0.09, 8), 0xf2c14e, { y: up + 0.28 + i * 0.28 }));
  }
  if (up) {
    list.push(part(cone(0.98, 0.75, 6), 0x7d7a74, { y: 0.375, ry: 0.4 }));
    list.push(part(cone(0.55, 0.7, 5), 0x6d6a65, { x: 0.55, y: 0.25, z: 0.45 }));
    list.push(part(cone(0.45, 0.5, 5), 0x8d8a84, { x: -0.6, y: 0.2, z: 0.5 }));
    list.push(part(cone(0.3, 0.12, 6), 0xf4f7fa, { y: 0.72 }));
  } else {
    list.push(part(cyl(0.72, 0.8, 0.14, 8), 0x7d7d88, { y: 0.07 }));
    rockAt(list, 0.7, 0.55, 0.8, 0x8a8d94);
    rockAt(list, -0.72, 0.62, 0.6, 0x777a82, 1);
  }
  list.push(part(cyl(0.48, 0.58, 1.4, 8), 0x9a9aa4, { y: up + 0.84 }));
  for (const [yy, c] of [
    [0.4, 0x84848f],
    [0.9, 0x8c8c97],
    [1.4, 0x84848f],
  ]) {
    list.push(part(cyl(0.55 - yy * 0.05, 0.55 - yy * 0.05, 0.06, 8), c, { y: up + yy }));
  }
  list.push(part(box(0.26, 0.46, 0.06), 0x2a1f18, { y: up + 0.37, z: 0.55 }));
  for (const a of [0, PI / 2, PI, -PI / 2]) {
    list.push(
      part(box(0.07, 0.24, 0.06), 0x1c1a22, {
        x: Math.sin(a) * 0.5,
        y: up + 1.12,
        z: Math.cos(a) * 0.5,
        ry: a,
      }),
    );
  }
  list.push(part(cyl(0.7, 0.58, 0.16, 8), 0x7d7d88, { y: up + 1.62 }));
  ring(8, 0.62, (a, i, px, pz) =>
    list.push(
      part(box(0.22, 0.22, 0.14), 0x8c8c97, { x: px, y: up + 1.82, z: pz, ry: -a + PI / 2 }),
    ),
  );
  list.push(part(cyl(0.02, 0.025, 0.8, 4), 0x4a3b2c, { x: 0.0, y: up + 2.0 }));
  list.push(part(box(0.3, 0.2, 0.02), 0xc0392b, { x: 0.17, y: up + 2.28 }));
  const g = merge(list);
  g.userData = { top: up + 1.95 };
  return g;
}

function posada() {
  const list = [];
  list.push(part(box(1.5, 0.9, 1.1), 0xe8dcc0, { y: 0.45, z: -0.12 }));
  list.push(part(box(0.5, 0.7, 0.8), 0xe0d2b2, { x: 0.95, y: 0.35, z: 0.1 }));
  list.push(
    part(cone(0.5, 0.42, 4), 0x9c3b2a, { x: 0.95, y: 0.9, z: 0.1, ry: PI / 4, sx: 0.95, sz: 1.2 }),
  );
  for (const [px, pz] of [
    [-0.75, -0.67],
    [0.75, -0.67],
    [-0.75, 0.43],
    [0.75, 0.43],
  ]) {
    list.push(part(box(0.1, 0.92, 0.1), 0x6b4a2b, { x: px, y: 0.46, z: pz }));
  }
  list.push(part(box(1.52, 0.08, 0.04), 0x6b4a2b, { y: 0.9, z: 0.43 }));
  list.push(part(box(1.52, 0.06, 0.04), 0x6b4a2b, { y: 0.45, z: 0.44 }));
  list.push(
    part(cone(0.95, 0.7, 4), 0xb8442f, { y: 1.25, z: -0.12, ry: PI / 4, sx: 1.12, sz: 0.96 }),
  );
  list.push(part(box(0.2, 0.55, 0.2), 0x8a8a92, { x: 0.45, y: 1.3, z: -0.35 }));
  list.push(part(box(0.28, 0.5, 0.05), 0x6e4627, { x: 0.0, y: 0.25, z: 0.45 })); // puerta
  for (const px of [-0.5, 0.5])
    list.push(part(box(0.24, 0.24, 0.05), 0xffd36a, { x: px, y: 0.58, z: 0.45 }));
  list.push(part(cyl(0.025, 0.03, 0.9, 4), 0x4a3b2c, { x: -0.92, y: 0.45, z: 0.78 })); // cartel
  list.push(part(box(0.36, 0.22, 0.03), 0x7a4a24, { x: -0.74, y: 0.8, z: 0.78 }));
  list.push(part(cyl(0.05, 0.05, 0.08, 6), 0xe6c25a, { x: -0.74, y: 0.8, z: 0.8, rx: PI / 2 }));
  list.push(part(cyl(0.16, 0.16, 0.34, 8), 0x6e4627, { x: -0.78, y: 0.17, z: 0.2 }));
  list.push(part(box(0.38, 0.22, 0.28), 0xc7a64e, { x: 0.3, y: 0.11, z: 0.9, ry: 0.15 }));
  return merge(list);
}

function santuario() {
  const list = [];
  list.push(part(cyl(0.95, 1.0, 0.12, 10), 0xd9d6cc, { y: 0.06 }));
  list.push(part(cyl(0.6, 0.6, 0.02, 12), 0xe6c25a, { y: 0.13 }));
  ring(6, 0.72, (a, i, px, pz) => {
    list.push(part(cyl(0.07, 0.09, 0.8, 6), 0xece8de, { x: px, y: 0.52, z: pz }));
    list.push(part(box(0.2, 0.07, 0.2), 0xd9d6cc, { x: px, y: 0.95, z: pz, ry: -a }));
    list.push(part(box(0.16, 0.07, 0.16), 0xd9d6cc, { x: px, y: 0.15, z: pz, ry: -a }));
  });
  list.push(part(cyl(0.2, 0.28, 0.42, 6), 0xece8de, { y: 0.33 }));
  list.push(part(box(0.3, 0.06, 0.3), 0xe6c25a, { y: 0.56, ry: PI / 4 }));
  list.push(part(oct(0.22), 0xffd24a, { y: 0.98, sy: 1.5 }));
  list.push(part(oct(0.1), 0xfff4b0, { y: 0.98, sy: 1.5 }));
  return merge(list);
}

function faro() {
  const list = [];
  rockAt(list, 0.72, 0.5, 1.2, 0x777a82, 0.4);
  rockAt(list, -0.7, 0.62, 1.0, 0x8a8d94, 1.5);
  rockAt(list, -0.1, 0.9, 0.7, 0x6e7178, 2);
  list.push(part(cyl(0.62, 0.7, 0.16, 8), 0x8a8d94, { y: 0.08 }));
  for (let i = 0; i < 4; i++) {
    const bot = 0.46 - i * 0.045;
    list.push(
      part(cyl(bot - 0.045, bot, 0.5, 10), i % 2 ? 0xc83a32 : 0xf4f1ea, { y: 0.41 + i * 0.5 }),
    );
  }
  list.push(part(box(0.2, 0.34, 0.06), 0x3a2418, { y: 0.34, z: 0.46 }));
  list.push(part(cyl(0.4, 0.34, 0.08, 10), 0x4a4e57, { y: 2.46 }));
  ring(8, 0.38, (a, i, px, pz) =>
    list.push(part(box(0.03, 0.18, 0.03), 0x4a4e57, { x: px, y: 2.58, z: pz })),
  );
  list.push(part(cyl(0.22, 0.22, 0.34, 8), 0xffe9a0, { y: 2.68 }));
  list.push(part(cone(0.3, 0.3, 8), 0xc83a32, { y: 3.0 }));
  list.push(part(sph(0.05, 5, 4), 0x4a4e57, { y: 3.18 }));
  return merge(list);
}

// ---------- PAISAJE ----------
function baliza() {
  const list = [];
  for (const [x, z, h] of [[-0.58, -0.3, 1.48], [0.61, 0.39, 1.11]]) {
    rockAt(list, x, z, 0.88, 0x747478);
    list.push(
      part(cyl(0.026, 0.045, h, 5), 0x66503b, { x, y: h / 2, z }),
      part(box(0.5, 0.035, 0.035), 0x735844, { x, y: h - 0.25, z }),
      part(box(0.34, 0.36, 0.025), 0xb74632, { x, y: h - 0.43, z }),
      part(box(0.34, 0.07, 0.029), 0xe9bc6a, { x, y: h - 0.32, z }),
    );
  }
  list.push(part(oct(0.095), 0xffc777, { x: -0.58, y: 1.52, z: -0.3 }));
  return merge(list);
}

function roca() {
  const list = [];
  rockAt(list, -0.22, -0.21, 2.45, 0x838a91, 0.3, 0.59);
  rockAt(list, 0.47, 0.19, 1.72, 0x9ca1a7, -0.4, 0.66);
  rockAt(list, -0.39, 0.44, 1.37, 0x6a737c, 1.1, 0.57);
  tuft(list, 0.56, -0.55, 0.52, 0x71845d);
  return merge(list);
}

function montana(x, y, variant) {
  const r = rand2(x, y, 21);
  const cord = variant === 'cordillera';
  const H = cord ? 1.35 : 1;
  const list = [];
  const peak = (px, pz, rad, h, snow, color) => {
    list.push(part(cone(rad, h, 6), color, { x: px, y: h / 2, z: pz, ry: r() * 3 }));
    const hs = h * snow;
    list.push(
      part(cone(rad * snow * 1.03, hs, 6), 0xf4f7fa, {
        x: px,
        y: h - hs / 2 + 0.005,
        z: pz,
        ry: 0,
      }),
    );
  };
  peak(-0.1, -0.05, 0.98, 1.95 * H, cord ? 0.42 : 0.28, 0x8b8e96);
  peak(0.58, 0.38, 0.62, 1.3 * H, cord ? 0.38 : 0.22, 0x767a83);
  peak(-0.62, 0.55, 0.52, 0.98 * H, cord ? 0.36 : 0.0001, 0x9a9da4);
  if (cord) {
    // cadena de picos hasta el borde del bloque: se unen con las Montañas vecinas
    peak(0.95, -0.35, 0.58, 1.25, 0.4, 0x80848c);
    peak(-0.95, 0.0, 0.55, 1.15, 0.38, 0x8e9199);
    peak(0.2, -0.95, 0.58, 1.3, 0.4, 0x777a83);
    peak(-0.15, 0.95, 0.5, 1.0, 0.36, 0x9396a0);
    peak(0.95, 0.75, 0.42, 0.8, 0.34, 0x888b93);
  }
  list.push(part(ico(0.16, 0), 0x70747c, { x: 0.65, y: 0.07, z: -0.7, sy: 0.7 }));
  list.push(part(ico(0.13, 0), 0x84888f, { x: -0.85, y: 0.06, z: -0.7, sy: 0.7 }));
  if (!cord) pine(list, 0.85, 0.85, 0.55, PINE_OK);
  return merge(list);
}

function pradera(x, y, variant) {
  const r = rand2(x, y, 22);
  const vergel = variant === 'vergel';
  const list = [];
  list.push(
    part(ico(0.8, 1), vergel ? 0x7cc457 : 0x6fbf4f, {
      x: -0.3,
      y: -0.2,
      z: -0.25,
      sy: 0.4,
      sx: 1.2,
    }),
  );
  list.push(
    part(ico(0.7, 1), vergel ? 0x86cf60 : 0x78c656, {
      x: 0.45,
      y: -0.15,
      z: 0.4,
      sy: 0.35,
      sx: 1.2,
    }),
  );
  for (let i = 0; i < 30; i++) tuft(list, (r() - 0.5) * 1.8, (r() - 0.5) * 1.8, 0.9 + r() * 0.5);
  const colors = vergel
    ? [0xf29ac1, 0xffe27a, 0xf6f2e8, 0xc779e6, 0xff8a6a]
    : [0xe8564a, 0xf6d34a, 0xf4f1e6, 0xc779e6];
  const n = vergel ? 26 : 14;
  for (let i = 0; i < n; i++)
    flower(list, (r() - 0.5) * 1.8, (r() - 0.5) * 1.8, colors[Math.floor(r() * colors.length)]);
  if (vergel) {
    // cerezos en flor
    for (const [px, pz, k] of [
      [-0.55, -0.5, 1.0],
      [0.6, -0.1, 0.85],
    ]) {
      roundTree(list, px, pz, k, [0xf2a0c0, 0xf7bdd4], 0x7a5a44);
      for (let i = 0; i < 6; i++)
        list.push(
          part(ico(0.025, 0), 0xf7bdd4, {
            x: px + (r() - 0.5) * 0.8,
            y: 0.02,
            z: pz + (r() - 0.5) * 0.8,
          }),
        );
    }
  } else {
    rockAt(list, 0.7, -0.7, 0.6, 0x8a8d94, 1);
  }
  return merge(list);
}

function bosque(x, y, variant) {
  const r = rand2(x, y, 23);
  const rot = variant === 'podrido';
  const list = [];
  const spots = [
    [-0.6, -0.55, 1.1],
    [0.58, -0.5, 1.0],
    [0.0, 0.05, 1.25],
    [-0.55, 0.62, 0.9],
    [0.62, 0.62, 1.0],
    [0.05, -0.9, 0.7],
    [-0.95, 0.0, 0.6],
    [0.95, 0.1, 0.6],
  ];
  for (const [px, pz, s] of spots) {
    const k = s * (0.92 + r() * 0.16);
    if (rot) {
      if (r() < 0.45) deadTree(list, px, pz, k * 1.1, 0x2f2a28);
      else pine(list, px, pz, k * 0.95, PINE_DEAD, 0x3b2f2a);
    } else if (r() < 0.78) pine(list, px, pz, k);
    else roundTree(list, px, pz, k * 0.95);
  }
  if (rot) {
    for (let i = 0; i < 5; i++) mushroom(list, (r() - 0.5) * 1.7, (r() - 0.5) * 1.7, 0x9be06a, 1.3);
    list.push(part(ico(0.12, 0), 0x3d4a2c, { x: 0.3, y: 0.03, z: 0.5, sy: 0.3 }));
  } else {
    for (let i = 0; i < 5; i++)
      mushroom(list, (r() - 0.5) * 1.6, (r() - 0.5) * 1.6, i % 2 ? 0xd8523f : 0xe8b04a, 1);
    if (variant === 'pradera') {
      for (let i = 0; i < 7; i++)
        flower(list, (r() - 0.5) * 1.8, (r() - 0.5) * 1.8, i % 2 ? 0xf6d34a : 0xf4f1e6, 0.18);
    }
  }
  return merge(list);
}

function lago(x, y, variant) {
  const r = rand2(x, y, 24);
  const list = [];
  list.push(part(cyl(1.0, 1.02, 0.06, 12), 0xd9c48a, { y: 0.03 }));
  list.push(part(cyl(0.86, 0.86, 0.075, 12), 0x3c8ed8, { y: 0.034 }));
  list.push(part(cyl(0.62, 0.62, 0.08, 12), 0x4aa0e8, { y: 0.036 }));
  list.push(part(cyl(0.34, 0.34, 0.082, 10), 0x68b8f2, { y: 0.038 }));
  for (const [px, pz] of [
    [-0.35, -0.3],
    [0.4, 0.25],
    [0.0, 0.55],
  ]) {
    list.push(part(cyl(0.13, 0.13, 0.02, 7), 0x5f9f3d, { x: px, y: 0.085, z: pz }));
    list.push(
      part(ico(0.04, 0), variant === 'vergel' ? 0xf29ac1 : 0xf6f2e8, {
        x: px + 0.03,
        y: 0.11,
        z: pz,
      }),
    );
  }
  for (const [cx, cz] of [
    [-0.85, 0.7],
    [0.9, -0.75],
  ]) {
    for (let i = 0; i < 4; i++) {
      const h = 0.45 + r() * 0.3;
      list.push(
        part(cyl(0.012, 0.015, h, 3), 0x5e7a3a, {
          x: cx + (r() - 0.5) * 0.25,
          y: h / 2,
          z: cz + (r() - 0.5) * 0.25,
        }),
      );
    }
  }
  rockAt(list, -0.88, -0.6, 0.8, 0x8a8d94);
  rockAt(list, 0.8, 0.8, 0.6, 0x777a82, 1);
  if (variant === 'vergel') {
    for (let i = 0; i < 8; i++) {
      const a = r() * PI * 2;
      flower(
        list,
        Math.cos(a) * 1.05 * 0.88,
        Math.sin(a) * 1.05 * 0.88,
        i % 2 ? 0xf29ac1 : 0xffe27a,
        0.16,
      );
    }
  }
  return merge(list);
}

function dunas() {
  const crestas = [
    { x: -0.5, y: -0.08, z: -0.43, sx: 1.3, sy: 0.39, sz: 0.61, ry: -0.32 },
    { x: 0.33, y: -0.12, z: 0.14, sx: 1.46, sy: 0.47, sz: 0.68, ry: -0.32 },
    { x: -0.27, y: -0.13, z: 0.64, sx: 1.12, sy: 0.33, sz: 0.54, ry: -0.32 },
  ];
  return merge(crestas.map((p, i) => part(sph(0.82, 10, 5), [0xdba257, 0xf2cc81, 0xe9b567][i], p)));
}

function desierto(x, y) {
  const r = rand2(x, y, 25);
  const list = [];
  list.push(part(sph(0.95, 9, 5), 0xe4c477, { x: -0.35, y: -0.1, z: -0.3, sy: 0.3 }));
  list.push(part(sph(0.8, 9, 5), 0xd9b86a, { x: 0.45, y: -0.08, z: 0.45, sy: 0.28 }));
  list.push(part(sph(0.6, 8, 5), 0xe9cc84, { x: 0.65, y: -0.05, z: -0.6, sy: 0.3 }));
  const cactus = (px, pz, k) => {
    list.push(part(cyl(0.09, 0.11, 0.85 * k, 6), 0x5c9a4a, { x: px, y: 0.43 * k, z: pz }));
    list.push(part(cone(0.09, 0.14, 6), 0x5c9a4a, { x: px, y: 0.92 * k, z: pz }));
    list.push(
      part(cyl(0.055, 0.055, 0.3 * k, 5), 0x5c9a4a, {
        x: px + 0.17 * k,
        y: 0.5 * k,
        z: pz,
        rz: PI / 2,
      }),
    );
    list.push(
      part(cyl(0.055, 0.055, 0.28 * k, 5), 0x5c9a4a, { x: px + 0.3 * k, y: 0.65 * k, z: pz }),
    );
    list.push(
      part(cyl(0.05, 0.05, 0.26 * k, 5), 0x5c9a4a, {
        x: px - 0.15 * k,
        y: 0.42 * k,
        z: pz,
        rz: PI / 2,
      }),
    );
    list.push(
      part(cyl(0.05, 0.05, 0.24 * k, 5), 0x5c9a4a, { x: px - 0.27 * k, y: 0.54 * k, z: pz }),
    );
    list.push(part(ico(0.035, 0), 0xf29ac1, { x: px, y: 0.97 * k, z: pz }));
  };
  cactus(0.5, -0.45, 1.1);
  cactus(-0.7, 0.45, 0.8);
  rockAt(list, 0.2, 0.8, 0.9, 0xb59a6a, 0.8);
  rockAt(list, -0.9, -0.7, 0.7, 0xc4a977, 1.6);
  // calavera de vaca y arbusto seco
  list.push(part(box(0.18, 0.1, 0.24), bone, { x: -0.2, y: 0.07, z: 0.2, ry: 0.5 }));
  list.push(part(cone(0.03, 0.2, 4), bone, { x: -0.1, y: 0.12, z: 0.14, rz: -1.2, ry: 0.5 }));
  list.push(part(cone(0.03, 0.2, 4), bone, { x: -0.3, y: 0.12, z: 0.26, rz: 1.2, ry: 0.5 }));
  for (let i = 0; i < 6; i++) {
    list.push(
      part(cyl(0.008, 0.012, 0.28, 3), 0x7a5a36, {
        x: 0.0 + (r() - 0.5) * 0.15,
        y: 0.12,
        z: -0.85 + (r() - 0.5) * 0.15,
        rz: (r() - 0.5) * 1.6,
        rx: (r() - 0.5) * 1.6,
      }),
    );
  }
  return merge(list);
}

function arrabal() {
  const list = [];
  for (const [x, z, techo] of [
    [-0.48, -0.37, 0x855144],
    [0.48, -0.37, 0x87674e],
    [0.43, 0.51, 0x704638],
  ]) {
    list.push(
      part(box(0.55, 0.38, 0.45), 0xc2ad87, { x, y: 0.19, z }),
      part(cone(0.42, 0.32, 4), techo, { x, y: 0.53, z, ry: PI / 4 }),
      part(box(0.1, 0.13, 0.02), 0xe9a954, { x, y: 0.22, z: z + 0.23 }),
    );
  }
  list.push(part(box(0.46, 0.08, 0.29), 0x77583b, { x: -0.48, y: 0.12, z: 0.53 }));
  return merge(list);
}

function ruinas(x, y) {
  const r = rand2(x, y, 26);
  const stone = 0xb0ad9f;
  const list = [part(box(1.6, 0.04, 1.6), 0x8a8878, { y: 0.02 })];
  for (let i = 0; i < 6; i++) {
    list.push(
      part(box(0.42 + r() * 0.3, 0.045, 0.02), 0x6e6c60, {
        x: (r() - 0.5) * 1.2,
        y: 0.045,
        z: (r() - 0.5) * 1.2,
        ry: r() * 3,
      }),
    );
  }
  const column = (px, pz, h, broken) => {
    list.push(part(box(0.42, 0.12, 0.42), 0x9a978a, { x: px, y: 0.1, z: pz }));
    list.push(part(cyl(0.14, 0.17, h, 8), stone, { x: px, y: 0.16 + h / 2, z: pz }));
    if (broken)
      list.push(part(ico(0.15, 0), stone, { x: px, y: 0.16 + h, z: pz, sy: 0.5, ry: r() * 3 }));
    else list.push(part(box(0.4, 0.12, 0.4), 0x9a978a, { x: px, y: 0.22 + h, z: pz }));
  };
  column(-0.6, -0.55, 0.95, true);
  column(0.55, -0.6, 0.55, true);
  column(0.65, 0.5, 1.15, false);
  column(-0.2, -0.75, 1.0, false);
  list.push(part(box(0.9, 0.14, 0.4), 0xa29f91, { x: 0.15, y: 1.45, z: -0.72, rz: 0.1 })); // dintel caído
  list.push(
    part(cyl(0.14, 0.16, 0.95, 8), stone, { x: -0.3, y: 0.15, z: 0.55, rz: PI / 2, ry: 0.3 }),
  );
  for (let i = 0; i < 9; i++) {
    list.push(
      part(box(0.16 + r() * 0.14, 0.12, 0.16 + r() * 0.1), r() < 0.5 ? 0x9a978a : 0x8a8878, {
        x: (r() - 0.5) * 1.8,
        y: 0.08,
        z: (r() - 0.5) * 1.8,
        ry: r() * 3,
      }),
    );
  }
  for (let i = 0; i < 4; i++)
    list.push(
      part(ico(0.1, 0), 0x5f8f33, { x: (r() - 0.5) * 1.6, y: 0.05, z: (r() - 0.5) * 1.6, sy: 0.3 }),
    );
  list.push(part(oct(0.09), 0x6ee0e0, { x: 0.1, y: 0.28, z: 0.1, sy: 1.5 })); // runa luminosa
  return merge(list);
}

// ---------- CARTAS DEL PASO 4.9 (modelos propios) ----------
// Casita con tejado a dos aguas (camino y borde)
function house(list, px, pz, k, wall = 0xc9b38c, roof = 0x8a4b3a, ry = 0) {
  list.push(part(box(0.5 * k, 0.36 * k, 0.42 * k), wall, { x: px, y: 0.18 * k, z: pz, ry }));
  list.push(part(cone(0.42 * k, 0.3 * k, 4), roof, { x: px, y: 0.51 * k, z: pz, ry: ry + PI / 4 }));
  list.push(part(box(0.1 * k, 0.16 * k, 0.02), 0x4a3020, { x: px, y: 0.08 * k, z: pz + 0.22 * k, ry }));
}

function caserio() {
  const list = [];
  house(list, -0.66, -0.66, 1, 0xc9b38c, 0x8a4b3a);
  house(list, 0.68, -0.62, 0.85, 0xbda57e, 0x7a5a3a);
  house(list, 0.66, 0.7, 0.9, 0xd2bd95, 0x94523c);
  list.push(part(box(0.06, 0.4, 0.06), 0x5a3b22, { x: -0.7, y: 0.2, z: 0.7 }));
  list.push(part(box(0.3, 0.2, 0.02), 0xd9a441, { x: -0.7, y: 0.42, z: 0.72 }));
  return merge(list);
}

function arboleda(x, y) {
  const r = rand2(x, y, 31);
  const list = [];
  for (const [px, pz] of [[-0.68, -0.66], [0.7, -0.6], [-0.66, 0.7], [0.72, 0.68]]) {
    roundTree(list, px, pz, 0.85 + r() * 0.2, [0x5b8f3a, 0x6fa448], 0x6a4a2a);
  }
  for (let i = 0; i < 6; i++) tuft(list, (r() - 0.5) * 1.8, r() < 0.5 ? -0.85 : 0.85, 0.7);
  return merge(list);
}

function trigal(x, y) {
  const r = rand2(x, y, 32);
  const list = [];
  for (const sx of [-0.72, 0.72]) {
    for (let i = 0; i < 9; i++) {
      const pz = -0.85 + i * 0.21;
      const h = 0.32 + r() * 0.1;
      list.push(part(cyl(0.012, 0.018, h, 3), 0xc8a640, { x: sx + (r() - 0.5) * 0.2, y: h / 2, z: pz }));
      list.push(part(cone(0.035, 0.1, 4), 0xe7c35a, { x: sx + (r() - 0.5) * 0.2, y: h + 0.03, z: pz }));
    }
  }
  return merge(list);
}

function mansion() {
  const list = [];
  list.push(part(box(1.1, 0.9, 0.8), 0x5a4a52, { y: 0.45 }));
  list.push(part(cone(0.85, 0.6, 4), 0x2e2430, { y: 1.2, ry: PI / 4, sz: 0.8 }));
  for (const px of [-0.3, 0.3]) {
    list.push(part(box(0.18, 0.24, 0.02), 0xb0303a, { x: px, y: 0.6, z: 0.41 }));
  }
  list.push(part(box(0.22, 0.36, 0.02), 0x231a20, { y: 0.18, z: 0.41 }));
  list.push(part(sph(0.08, 6, 5), 0xc8202c, { y: 0.48, z: 0.43, sz: 0.3 }));
  for (const px of [-0.58, 0.58]) list.push(part(cyl(0.12, 0.14, 1.3, 6), 0x463a42, { x: px, y: 0.65 }));
  return merge(list);
}

function campo(x, y) {
  const r = rand2(x, y, 33);
  const list = [part(cyl(0.8, 0.85, 0.05, 9), 0x6e5e44, { y: 0.02 })];
  for (let i = 0; i < 5; i++) {
    const px = (r() - 0.5) * 1.2;
    const pz = (r() - 0.5) * 1.2;
    const tilt = (r() - 0.5) * 0.6;
    list.push(part(cyl(0.02, 0.025, 1.1, 4), 0x6a4c30, { x: px, y: 0.5, z: pz, rz: tilt }));
    list.push(part(cone(0.05, 0.16, 4), 0xa9adb4, { x: px - tilt * 0.55, y: 1.08, z: pz, rz: tilt }));
  }
  list.push(part(cyl(0.22, 0.22, 0.05, 8), 0x8d939b, { x: 0.3, y: 0.06, z: 0.35, rx: 0.2 }));
  list.push(part(box(0.18, 0.1, 0.12), bone, { x: -0.35, y: 0.06, z: 0.4 }));
  return merge(list);
}

function arbol() {
  const list = [];
  const bark = 0xd8cfb8;
  list.push(part(cyl(0.16, 0.3, 1.1, 7), bark, { y: 0.55, rz: 0.12 }));
  for (const [rz, rx] of [[0.9, 0], [-0.8, 0.3], [0.2, -0.9]]) {
    list.push(part(cyl(0.05, 0.1, 0.7, 5), bark, { y: 1.15, rz, rx }));
  }
  list.push(part(sph(0.26, 8, 6), 0x2a1a1c, { y: 0.75, z: 0.2, sz: 0.5 }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    list.push(part(cone(0.03, 0.12, 3), 0xf2eee2, { x: Math.cos(a) * 0.2, y: 0.75 + Math.sin(a) * 0.2, z: 0.3, rx: PI / 2 }));
  }
  for (const a of [0.3, 2.2, 4.2]) {
    list.push(part(cyl(0.03, 0.07, 0.6, 4), bark, { x: Math.cos(a) * 0.35, y: 0.06, z: Math.sin(a) * 0.35, rz: PI / 2.3, ry: a }));
  }
  return merge(list);
}

function archivo() {
  const list = [part(box(1.2, 0.12, 0.8), 0x6a4a30, { y: 0.06 })];
  list.push(part(box(0.5, 0.08, 0.66), 0xefe4c6, { x: -0.27, y: 0.18, rz: 0.12 }));
  list.push(part(box(0.5, 0.08, 0.66), 0xe8dcbc, { x: 0.27, y: 0.18, rz: -0.12 }));
  list.push(part(box(0.06, 0.1, 0.7), 0x6e2a24, { y: 0.15 }));
  for (const [px, pz, c] of [[0.6, 0.6, 0x4a5f8a], [0.75, 0.55, 0x8a3a2a], [-0.65, 0.6, 0x3e6a42]]) {
    list.push(part(box(0.12, 0.5, 0.35), c, { x: px, y: 0.25, z: pz }));
  }
  return merge(list);
}

function farol() {
  const list = [];
  rockAt(list, 0, 0, 0.7, 0x6f7279);
  list.push(part(cyl(0.04, 0.06, 1.4, 6), 0x2e2f35, { y: 0.7 }));
  list.push(part(box(0.4, 0.04, 0.04), 0x2e2f35, { x: 0.18, y: 1.35 }));
  list.push(part(box(0.18, 0.24, 0.18), 0xffd36a, { x: 0.32, y: 1.18 }));
  list.push(part(cone(0.16, 0.12, 4), 0x2e2f35, { x: 0.32, y: 1.36, ry: PI / 4 }));
  return merge(list);
}

function fragua() {
  const list = [part(cyl(0.7, 0.75, 0.08, 9), 0x5a5048, { y: 0.04 })];
  list.push(part(box(0.5, 0.18, 0.26), 0x3a3d44, { y: 0.5 }));
  list.push(part(cone(0.13, 0.3, 4), 0x3a3d44, { x: 0.38, y: 0.5, rz: -PI / 2 }));
  list.push(part(box(0.26, 0.34, 0.2), 0x2c2e33, { y: 0.25 }));
  list.push(part(box(0.06, 0.55, 0.02), 0xb8c0c8, { x: -0.05, y: 0.85, rz: 0.5 }));
  list.push(part(box(0.5, 0.4, 0.5), 0x7a4e36, { x: -0.6, y: 0.2, z: -0.4 }));
  list.push(part(box(0.3, 0.12, 0.3), 0xff8a3a, { x: -0.6, y: 0.42, z: -0.4 }));
  return merge(list);
}

function reloj() {
  const list = [];
  const wood = 0x7a5232;
  for (const y of [0.06, 1.2]) list.push(part(cyl(0.42, 0.42, 0.1, 8), wood, { y }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    list.push(part(cyl(0.035, 0.035, 1.1, 5), wood, { x: Math.cos(a) * 0.32, y: 0.63, z: Math.sin(a) * 0.32 }));
  }
  list.push(part(cone(0.25, 0.5, 8), 0xcfe6ef, { y: 0.88, rx: PI }));
  list.push(part(cone(0.25, 0.5, 8), 0xcfe6ef, { y: 0.38 }));
  list.push(part(cone(0.2, 0.22, 8), 0xe2b54a, { y: 0.24 }));
  return merge(list);
}

function empalizada() {
  const list = [];
  for (let i = 0; i < 7; i++) {
    const px = -0.9 + i * 0.3;
    list.push(part(cyl(0.07, 0.08, 0.9, 6), 0x7a5634, { x: px, y: 0.45, z: -0.6 }));
    list.push(part(cone(0.07, 0.16, 6), 0x8e6a44, { x: px, y: 0.98, z: -0.6 }));
  }
  for (const px of [-0.35, 0.35]) {
    list.push(part(box(0.36, 0.56, 0.06), 0x8a6a42, { x: px, y: 0.4, z: 0.2, rx: -0.2 }));
    list.push(part(box(0.4, 0.08, 0.08), 0x3e6a9a, { x: px, y: 0.4, z: 0.25, rx: -0.2 }));
  }
  return merge(list);
}

function caldero() {
  const list = [];
  ring(6, 0.42, (a, i, px, pz) => list.push(part(ico(0.1, 0), 0x6f7279, { x: px, y: 0.05, z: pz })));
  list.push(part(sph(0.4, 9, 6), 0x2b2b30, { y: 0.45, sy: 0.85 }));
  list.push(part(cyl(0.32, 0.32, 0.04, 9), 0x9b6ad8, { y: 0.74 }));
  list.push(part(box(0.22, 0.12, 0.22), 0xff9a3c, { y: 0.08 }));
  list.push(part(sph(0.08, 6, 5), 0xb98ae8, { x: 0.55, y: 0.1, z: 0.3 }));
  return merge(list);
}

function zarzal(x, y) {
  const r = rand2(x, y, 34);
  const list = [];
  for (let i = 0; i < 26; i++) {
    list.push(
      part(cyl(0.02, 0.03, 0.9, 3), i % 3 ? 0x5a4a2e : 0x6a5a34, {
        x: (r() - 0.5) * 1.4,
        y: 0.32,
        z: (r() - 0.5) * 1.4,
        rx: (r() - 0.5) * 2.4,
        rz: (r() - 0.5) * 2.4,
      }),
    );
  }
  for (let i = 0; i < 8; i++) list.push(part(ico(0.06, 0), 0x56702e, { x: (r() - 0.5) * 1.2, y: 0.4, z: (r() - 0.5) * 1.2 }));
  return merge(list);
}

function rio() {
  const list = [part(box(2, 0.04, 2), 0x6f5a3e, { y: 0.02 })];
  for (const [px, pz, ry] of [[-0.55, -0.6, 0.5], [0, 0, -0.4], [0.55, 0.6, 0.5]]) {
    list.push(part(box(0.75, 0.06, 0.55), 0x3fb2c8, { x: px, y: 0.045, z: pz, ry }));
    list.push(part(box(0.5, 0.065, 0.25), 0x7fd8e6, { x: px, y: 0.05, z: pz, ry }));
  }
  rockAt(list, 0.75, -0.55, 0.6, 0x8a8d94);
  rockAt(list, -0.75, 0.6, 0.5, 0x777a82);
  return merge(list);
}

function tridente() {
  const list = [part(cyl(0.38, 0.45, 0.2, 8), 0x8a8d94, { y: 0.1 })];
  const metal = 0xb8764a;
  list.push(part(cyl(0.04, 0.05, 1.5, 6), metal, { y: 0.9 }));
  list.push(part(box(0.5, 0.06, 0.06), metal, { y: 1.62 }));
  for (const px of [-0.22, 0, 0.22]) {
    list.push(part(cyl(0.025, 0.03, 0.36, 5), metal, { x: px, y: 1.8 }));
    list.push(part(cone(0.05, 0.16, 5), 0xd9a070, { x: px, y: 2.06 }));
  }
  return merge(list);
}

function rueda() {
  const list = [part(cyl(0.5, 0.55, 0.12, 9), 0x8a8d94, { y: 0.06 })];
  const metal = 0x5c6068;
  list.push(part(new THREE.TorusGeometry(0.55, 0.07, 6, 16), metal, { y: 0.75 }));
  list.push(part(cyl(0.1, 0.1, 0.12, 8), 0x9a9da4, { y: 0.75, rx: PI / 2 }));
  for (let i = 0; i < 6; i++) {
    list.push(part(box(0.04, 1.05, 0.04), metal, { y: 0.75, rz: (i / 6) * PI }));
  }
  return merge(list);
}

function cofre(x, y, variant) {
  const open = variant === 'abierto';
  const list = [part(box(0.9, 0.45, 0.6), 0x5e6670, { y: 0.23 })];
  for (const px of [-0.3, 0.3]) list.push(part(box(0.08, 0.47, 0.62), 0xa8743a, { x: px, y: 0.23 }));
  list.push(part(box(0.14, 0.16, 0.04), 0xd9a441, { y: 0.32, z: 0.31 }));
  list.push(
    part(box(0.9, 0.14, 0.6), 0x6c7580, open ? { y: 0.62, z: -0.38, rx: -1.2 } : { y: 0.52 }),
  );
  if (open) list.push(part(box(0.8, 0.06, 0.5), 0xf2cf5a, { y: 0.45 }));
  return merge(list);
}

function corazon() {
  const list = [part(cyl(0.6, 0.65, 0.1, 9), 0x8a8d94, { y: 0.05 })];
  const stone = 0x9a9ca2;
  list.push(part(sph(0.32, 8, 6), stone, { x: -0.2, y: 0.75 }));
  list.push(part(sph(0.32, 8, 6), stone, { x: 0.2, y: 0.75 }));
  list.push(part(cone(0.46, 0.6, 8), stone, { y: 0.4, rx: PI }));
  list.push(part(box(0.7, 0.04, 0.04), 0xb08a52, { y: 0.7, z: 0.28, rz: 0.6 }));
  list.push(part(box(0.7, 0.04, 0.04), 0xb08a52, { y: 0.7, z: 0.28, rz: -0.6 }));
  return merge(list);
}

function losa() {
  const list = [];
  for (const [px, pz] of [[-0.72, -0.72], [0.72, 0.72]]) {
    list.push(part(box(0.5, 0.08, 0.5), 0x9a9ca2, { x: px, y: 0.04, z: pz, ry: 0.3 }));
    list.push(part(box(0.06, 0.02, 0.36), 0x4a4e57, { x: px, y: 0.09, z: pz, ry: 0.3 + PI / 4 }));
    list.push(part(box(0.06, 0.02, 0.36), 0x4a4e57, { x: px, y: 0.09, z: pz, ry: 0.3 - PI / 4 }));
  }
  return merge(list);
}

function jardin() {
  const list = [part(box(1.8, 0.05, 1.8), 0x7a6a4a, { y: 0.02 })];
  const hedge = 0x4f7a3a;
  list.push(part(box(1.6, 0.4, 0.2), hedge, { y: 0.2, z: -0.7 }));
  list.push(part(box(0.2, 0.4, 1.2), hedge, { x: -0.7, y: 0.2, z: 0.1 }));
  list.push(part(box(0.8, 0.4, 0.2), hedge, { x: 0.3, y: 0.2, z: 0.2 }));
  flower(list, 0.2, -0.2, 0xe2453a, 0.3);
  return merge(list);
}

function seto(x, y) {
  const r = rand2(x, y, 35);
  const list = [];
  const along = r() < 0.5;
  list.push(part(box(along ? 1.8 : 0.3, 0.45, along ? 0.3 : 1.8), 0x4f7a3a, { y: 0.22 }));
  list.push(part(box(along ? 0.3 : 1.2, 0.45, along ? 1.2 : 0.3), 0x5a8a42, { y: 0.22, x: along ? 0.6 : 0, z: along ? 0 : 0.6 }));
  return merge(list);
}

function arnes() {
  const list = [part(cyl(0.5, 0.55, 0.06, 9), 0x6e5e44, { y: 0.03 })];
  const leather = 0x7a4e2e;
  list.push(part(box(0.12, 0.9, 0.04), leather, { x: -0.2, y: 0.5, rz: 0.4 }));
  list.push(part(box(0.12, 0.9, 0.04), leather, { x: 0.2, y: 0.5, rz: -0.4 }));
  list.push(part(box(0.8, 0.12, 0.04), leather, { y: 0.2 }));
  list.push(part(box(0.14, 0.12, 0.05), 0xd9a441, { y: 0.2, z: 0.03 }));
  for (const px of [-0.38, 0.38]) list.push(part(box(0.22, 0.24, 0.14), 0x8a5a34, { x: px, y: 0.12, z: 0.1 }));
  return merge(list);
}

// ---------- ESPECIAL ----------
function hoguera2() {
  const px = 0.62;
  const pz = -0.58;
  const list = [];
  ring(9, 0.3, (a, i, cx, cz) =>
    list.push(
      part(ico(0.1, 0), i % 2 ? 0x8b8d93 : 0x6f7279, {
        x: px + cx,
        y: 0.05,
        z: pz + cz,
        sy: 0.7,
        ry: a,
      }),
    ),
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3;
    list.push(
      part(cyl(0.05, 0.06, 0.5, 6), i % 2 ? 0x5b3a22 : 0x6e4627, {
        x: px + Math.cos(a) * 0.1,
        y: 0.13,
        z: pz + Math.sin(a) * 0.1,
        rz: Math.cos(a) * 0.9,
        rx: -Math.sin(a) * 0.9,
      }),
    );
  }
  // troncos para sentarse, petate y farol
  list.push(
    part(cyl(0.12, 0.12, 0.7, 7), 0x6e4627, {
      x: px - 0.62,
      y: 0.12,
      z: pz + 0.15,
      rz: PI / 2,
      ry: 0.6,
    }),
  );
  list.push(
    part(cyl(0.12, 0.12, 0.6, 7), 0x5b3a22, {
      x: px - 0.1,
      y: 0.12,
      z: pz + 0.75,
      rz: PI / 2,
      ry: -0.2,
    }),
  );
  list.push(part(box(0.5, 0.05, 0.9), 0x3f6f96, { x: -0.55, y: 0.03, z: 0.55, ry: 0.4 }));
  list.push(part(box(0.4, 0.09, 0.2), 0xe8dcc0, { x: -0.62, y: 0.09, z: 0.88, ry: 0.4 }));
  list.push(part(cyl(0.02, 0.025, 0.9, 4), 0x4a3b2c, { x: -0.9, y: 0.45, z: -0.7 }));
  list.push(part(box(0.12, 0.16, 0.12), 0xffd36a, { x: -0.9, y: 0.88, z: -0.7 }));
  list.push(part(cone(0.1, 0.08, 4), 0x3a3a42, { x: -0.9, y: 0.99, z: -0.7, ry: PI / 4 }));
  return merge(list);
}

export const TILE_BUILDERS = {
  nido,
  cementerio,
  guarida,
  pantano,
  campamento,
  cripta,
  altar,
  torre,
  posada,
  santuario,
  faro,
  baliza,
  roca,
  montana,
  pradera,
  bosque,
  lago,
  desierto,
  dunas,
  ruinas,
  arrabal,
  hoguera2,
  caserio,
  arboleda,
  trigal,
  mansion,
  campo,
  arbol,
  archivo,
  farol,
  fragua,
  reloj,
  empalizada,
  caldero,
  zarzal,
  rio,
  tridente,
  rueda,
  cofre,
  corazon,
  losa,
  jardin,
  seto,
  arnes,
};

// Cartas naturales que giran según su bloque (las construcciones miran siempre al frente)
export const ROTATES = new Set([
  'roca', 'montana', 'pradera', 'bosque', 'lago', 'desierto', 'dunas', 'ruinas', 'zarzal', 'rio', 'seto',
]);

// Efectos animados de cada modelo (el renderizador los crea con luces aditivas, sin luces reales)
//   glow: resplandor (flat = sobre el suelo, si no, billboard) · flame · beam (haz del faro)
export function tileFx(card, variant = '') {
  const out = [];
  const glow = (o) => out.push({ type: 'glow', speed: 2, amp: 0.2, ...o });
  switch (card) {
    case 'baliza':
      glow({ x: -0.58, y: 1.52, z: -0.3, r: 0.88, color: 0xffb36a, speed: 2, op: 0.45 });
      break;
    case 'arrabal':
      glow({ x: -0.48, y: 0.25, z: -0.12, r: 0.65, color: 0xffc174, speed: 2, op: 0.28 });
      break;
    case 'dunas':
      glow({ y: 0.24, r: 1.55, color: 0xf2c078, flat: true, speed: 1.3, amp: 0.15, op: 0.25 });
      break;
    case 'farol':
      glow({ x: 0.32, y: 1.18, r: 1.3, color: 0xffd36a, speed: 3, amp: 0.15 });
      break;
    case 'fragua':
      glow({ x: -0.6, y: 0.5, z: -0.4, r: 1.0, color: 0xff8a3a, speed: 6, amp: 0.2 });
      break;
    case 'caldero':
      glow({ y: 0.8, r: 1.0, color: 0xb98ae8, speed: 2.2, amp: 0.25 });
      break;
    case 'tridente':
      glow({ y: 2.0, r: 1.1, color: 0x9ad8ff, speed: 7, amp: 0.3 });
      break;
    case 'mansion':
      glow({ y: 0.6, z: 0.45, r: 0.9, color: 0xd0303a, speed: 1.6, amp: 0.2 });
      break;
    case 'cofre':
      if (variant === 'abierto') glow({ y: 0.6, r: 1.2, color: 0xffd36a, speed: 2, amp: 0.2 });
      break;
    case 'hoguera2':
      out.push({ type: 'flame', x: 0.62, z: -0.58 });
      glow({ x: 0.62, y: 0.5, z: -0.58, r: 1.9, color: 0xff9a3c, speed: 9, amp: 0.15 });
      break;
    case 'faro':
      out.push({ type: 'beam', y: 2.68 });
      glow({ y: 2.68, r: 2.0, color: 0xfff0a0, speed: 3, amp: 0.15 });
      break;
    case 'altar':
      for (const [px, pz] of [
        [-0.82, -0.82],
        [0.82, -0.82],
        [-0.82, 0.82],
        [0.82, 0.82],
      ]) {
        glow({
          x: px,
          y: 1.3,
          z: pz,
          r: variant === 'necropolis' ? 1.1 : 0.8,
          color: 0xb36bff,
          speed: 3,
        });
      }
      break;
    case 'santuario':
      glow({ y: 0.98, r: 1.6, color: 0xffd24a, speed: 2.4, amp: 0.25, name: 'aura' });
      glow({ y: 0.15, r: 2.0, color: 0xffe69a, flat: true, speed: 2, amp: 0.2, op: 0.45 });
      break;
    case 'cripta':
      glow({ y: 0.45, z: -0.1, r: 1.2, color: 0x66ff7a, speed: 5, amp: 0.2 });
      break;
    case 'bosque':
      if (variant === 'podrido')
        glow({ y: 0.12, r: 2.3, color: 0x9be06a, flat: true, speed: 1.5, amp: 0.2, op: 0.35 });
      break;
    case 'pantano':
      glow({
        y: 0.08,
        r: variant === 'podrido' ? 2.2 : 1.8,
        color: 0x9bd64a,
        flat: true,
        speed: 1.2,
        amp: 0.2,
        op: 0.35,
      });
      break;
    default:
  }
  if (variant === 'necropolis') {
    glow({ y: 0.06, r: 2.3, color: 0x9b4dff, flat: true, speed: 2.2, amp: 0.2, op: 0.38 });
  }
  return out;
}
