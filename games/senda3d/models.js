// Modelos low-poly de Senda Eterna 3D construidos con código (sin ficheros externos).
// Cada modelo se fusiona en pocas mallas con color por vértice para gastar pocas llamadas de dibujo.
import * as THREE from '../vendor/three/three.module.js';

const tmpColor = new THREE.Color();
const v3 = new THREE.Vector3();
const sc = new THREE.Vector3();
const quat = new THREE.Quaternion();
const eul = new THREE.Euler();
const mat4 = new THREE.Matrix4();

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Geometría coloreada y transformada: o = { x, y, z, rx, ry, rz, s, sx, sy, sz }
function part(geo, color, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const s = o.s ?? 1;
  eul.set(o.rx || 0, o.ry || 0, o.rz || 0);
  quat.setFromEuler(eul);
  v3.set(o.x || 0, o.y || 0, o.z || 0);
  sc.set((o.sx ?? 1) * s, (o.sy ?? 1) * s, (o.sz ?? 1) * s);
  mat4.compose(v3, quat, sc);
  g.applyMatrix4(mat4);
  g.deleteAttribute('uv');
  tmpColor.set(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = tmpColor.r;
    col[i * 3 + 1] = tmpColor.g;
    col[i * 3 + 2] = tmpColor.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function merge(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  let off = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, off * 3);
    nor.set(g.attributes.normal.array, off * 3);
    col.set(g.attributes.color.array, off * 3);
    off += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg);
const ico = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
const sph = (r, ws = 8, hs = 6) => new THREE.SphereGeometry(r, ws, hs);

// ---------- Material compartido de decorado ----------
export function vertexMaterial(extra = {}) {
  return new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra });
}

// ---------- Decorado ----------
function pine() {
  return merge([
    part(cyl(0.06, 0.09, 0.4, 5), 0x6b4a2b, { y: 0.2 }),
    part(cone(0.4, 0.62, 6), 0x2c6a3b, { y: 0.62 }),
    part(cone(0.32, 0.55, 6), 0x378046, { y: 0.98 }),
    part(cone(0.22, 0.45, 6), 0x44965a, { y: 1.3 }),
  ]);
}
function roundTree() {
  return merge([
    part(cyl(0.07, 0.1, 0.5, 5), 0x6e4c2e, { y: 0.25 }),
    part(ico(0.38, 0), 0x4f9a3e, { y: 0.78, sy: 0.9 }),
    part(ico(0.25, 0), 0x63ae4c, { x: 0.18, y: 0.62, z: 0.1 }),
    part(ico(0.22, 0), 0x468c38, { x: -0.16, y: 0.95, z: -0.08 }),
  ]);
}
function rock() {
  return merge([
    part(ico(0.3, 0), 0x8a8d94, { y: 0.12, sy: 0.7, sx: 1.1, ry: 0.4 }),
    part(ico(0.17, 0), 0x777a82, { x: 0.28, y: 0.06, z: 0.12, sy: 0.7, ry: 1 }),
  ]);
}
function tuft() {
  return merge([
    part(cone(0.04, 0.26, 4), 0x6bb04a, { x: 0, y: 0.13, rz: 0.15 }),
    part(cone(0.04, 0.2, 4), 0x7cc25a, { x: 0.05, y: 0.1, rz: -0.35 }),
    part(cone(0.04, 0.22, 4), 0x5c9f3e, { x: -0.04, y: 0.11, rx: 0.3 }),
  ]);
}
function flower(color) {
  return merge([
    part(cyl(0.012, 0.012, 0.2, 3), 0x4c8c38, { y: 0.1 }),
    part(ico(0.05, 0), color, { y: 0.22 }),
    part(ico(0.02, 0), 0xf6d34a, { y: 0.255 }),
  ]);
}

// ---------- Hoguera ----------
function logs() {
  const list = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    list.push(
      part(cyl(0.055, 0.065, 0.55, 6), i % 2 ? 0x5b3a22 : 0x6e4627, {
        x: Math.cos(a) * 0.13,
        y: 0.14,
        z: Math.sin(a) * 0.13,
        rz: Math.cos(a) * 0.9,
        rx: -Math.sin(a) * 0.9,
      }),
    );
  }
  return merge(list);
}
function stoneRing() {
  const list = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    list.push(
      part(ico(0.1, 0), i % 2 ? 0x8b8d93 : 0x6f7279, {
        x: Math.cos(a) * 0.4,
        y: 0.05,
        z: Math.sin(a) * 0.4,
        sy: 0.7,
        ry: a,
      }),
    );
  }
  return merge(list);
}

// ---------- Personajes ----------
// Convención: el modelo mira hacia +Z, los pies en y = 0.
function heroBody() {
  return merge([
    part(box(0.36, 0.4, 0.22), 0x3b6fb5, { y: 0.64 }), // túnica
    part(box(0.38, 0.06, 0.24), 0x5a3b22, { y: 0.45 }), // cinturón
    part(box(0.3, 0.2, 0.04), 0xaeb8c6, { y: 0.7, z: 0.12 }), // peto
    part(box(0.22, 0.22, 0.22), 0xe8b894, { y: 0.93 }), // cabeza
    part(new THREE.SphereGeometry(0.17, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa5b4, {
      y: 0.96,
      sy: 1.05,
    }), // casco
    part(box(0.26, 0.05, 0.26), 0x7f8a99, { y: 0.97 }), // ala del casco
    part(box(0.04, 0.11, 0.28), 0xc0392b, { y: 1.15, z: -0.02 }), // cresta
    part(box(0.035, 0.1, 0.03), 0x7f8a99, { y: 0.92, z: 0.12 }), // guarda nasal
    part(box(0.035, 0.035, 0.02), 0x2a2018, { x: 0.05, y: 0.94, z: 0.112 }),
    part(box(0.035, 0.035, 0.02), 0x2a2018, { x: -0.05, y: 0.94, z: 0.112 }),
    part(box(0.3, 0.4, 0.04), 0xb8372b, { y: 0.58, z: -0.14, rx: 0.12 }), // capa
  ]);
}
function heroLeg() {
  return merge([
    part(box(0.13, 0.36, 0.15), 0x5a4636, { y: -0.18 }),
    part(box(0.15, 0.1, 0.22), 0x2c2118, { y: -0.37, z: 0.03 }),
  ]);
}
function heroArmSword() {
  return merge([
    part(box(0.1, 0.28, 0.1), 0x3b6fb5, { y: -0.14 }),
    part(box(0.085, 0.085, 0.085), 0xe8b894, { y: -0.32 }),
    part(box(0.17, 0.035, 0.045), 0xd0a73a, { y: -0.34, z: 0.05 }), // guarda
    part(box(0.05, 0.05, 0.14), 0x5a3b22, { y: -0.33, z: -0.02 }), // empuñadura
    part(box(0.055, 0.03, 0.56), 0xdfe6ee, { y: -0.34, z: 0.36 }), // hoja
    part(box(0.02, 0.04, 0.5), 0xffffff, { y: -0.34, z: 0.38 }), // filo
  ]);
}
function heroArmShield() {
  return merge([
    part(box(0.1, 0.28, 0.1), 0x3b6fb5, { y: -0.14 }),
    part(box(0.085, 0.085, 0.085), 0xe8b894, { y: -0.32 }),
    part(cyl(0.22, 0.22, 0.045, 10), 0x8a5a2b, { x: 0.1, y: -0.2, z: 0.04, rz: Math.PI / 2 }),
    part(cyl(0.22, 0.22, 0.015, 10), 0xaeb8c6, {
      x: 0.125,
      y: -0.2,
      z: 0.04,
      rz: Math.PI / 2,
      s: 1.0,
    }),
    part(sph(0.07, 6, 4), 0xc0392b, { x: 0.14, y: -0.2, z: 0.04 }),
  ]);
}

function spiderBody() {
  const list = [
    part(sph(0.2, 8, 6), 0x3b2f4d, { y: 0.24, z: -0.2, sy: 0.85, sz: 1.2 }), // abdomen
    part(sph(0.13, 7, 5), 0x4a3c60, { y: 0.23, z: 0.1 }), // cefalotórax
    part(ico(0.05, 0), 0xd0342c, { y: 0.4, z: -0.2, sy: 0.6, sz: 1.6 }), // marca roja
    part(cone(0.025, 0.1, 4), 0xcab8a0, { x: 0.04, y: 0.15, z: 0.24, rx: Math.PI * 0.9 }), // colmillos
    part(cone(0.025, 0.1, 4), 0xcab8a0, { x: -0.04, y: 0.15, z: 0.24, rx: Math.PI * 0.9 }),
  ];
  for (const [x, y, s] of [
    [0.05, 0.3, 0.03],
    [-0.05, 0.3, 0.03],
    [0.025, 0.27, 0.022],
    [-0.025, 0.27, 0.022],
  ])
    list.push(part(ico(s, 0), 0xff3b2a, { x, y, z: 0.22 }));
  return merge(list);
}
function spiderLeg(side) {
  return merge([
    part(box(0.2, 0.05, 0.05), 0x30263f, { x: 0.09 * side, y: 0.05, rz: 0.5 * side }),
    part(box(0.34, 0.045, 0.045), 0x261e33, { x: 0.25 * side, y: -0.05, rz: -1.13 * side }),
  ]);
}

function skeletonBody() {
  const bone = 0xe6e0cc;
  const dark = 0x2a2530;
  const list = [
    part(box(0.2, 0.08, 0.1), bone, { y: 0.5 }),
    part(box(0.04, 0.32, 0.04), bone, { y: 0.68 }),
    part(box(0.24, 0.035, 0.13), 0xd8d1bb, { y: 0.62 }),
    part(box(0.22, 0.035, 0.12), 0xd8d1bb, { y: 0.7 }),
    part(box(0.2, 0.035, 0.11), 0xd8d1bb, { y: 0.78 }),
    part(box(0.32, 0.04, 0.07), bone, { y: 0.86 }),
    part(sph(0.115, 8, 6), bone, { y: 1.0 }),
    part(box(0.12, 0.04, 0.09), 0xd8d1bb, { y: 0.9, z: 0.03 }),
    part(box(0.035, 0.04, 0.02), dark, { x: 0.04, y: 1.02, z: 0.105 }),
    part(box(0.035, 0.04, 0.02), dark, { x: -0.04, y: 1.02, z: 0.105 }),
    part(box(0.02, 0.05, 0.02), 0x6a3b3b, { y: 0.97, z: 0.11 }),
  ];
  return merge(list);
}
function skeletonLeg() {
  return merge([
    part(box(0.05, 0.46, 0.05), 0xe6e0cc, { y: -0.23 }),
    part(box(0.07, 0.04, 0.14), 0xd8d1bb, { y: -0.48, z: 0.03 }),
  ]);
}
function skeletonArm() {
  return merge([part(box(0.04, 0.34, 0.04), 0xe6e0cc, { y: -0.17 })]);
}
function skeletonArmSword() {
  return merge([
    part(box(0.04, 0.34, 0.04), 0xe6e0cc, { y: -0.17 }),
    part(box(0.15, 0.035, 0.04), 0x8a6a3a, { y: -0.36, z: 0.04 }),
    part(box(0.05, 0.03, 0.5), 0xb7b2a5, { y: -0.36, z: 0.3 }),
    part(box(0.02, 0.03, 0.45), 0xd9d5ca, { y: -0.36, z: 0.32 }),
  ]);
}

// ---------- Losetas de carta ----------
function rand2(x, y, salt) {
  return mulberry32((x * 73856093) ^ (y * 19349663) ^ (salt * 83492791));
}

function mountainTile(x, y) {
  const r = rand2(x, y, 1);
  const list = [
    part(cone(0.44, 0.95, 5), 0x8b8e96, { x: -0.1, y: 0.47, z: -0.05, ry: r() * 3 }),
    part(cone(0.15, 0.26, 5), 0xf4f7fa, { x: -0.1, y: 0.86, z: -0.05, ry: 0 }), // nieve
    part(cone(0.32, 0.62, 5), 0x767a83, { x: 0.27, y: 0.31, z: 0.14, ry: r() * 3 }),
    part(cone(0.26, 0.46, 5), 0x9a9da4, { x: -0.25, y: 0.23, z: 0.27, ry: r() * 3 }),
    part(ico(0.1, 0), 0x70747c, { x: 0.3, y: 0.05, z: -0.3, sy: 0.7 }),
    part(ico(0.08, 0), 0x84888f, { x: -0.38, y: 0.04, z: -0.28, sy: 0.7 }),
  ];
  return merge(list);
}
function meadowTile(x, y) {
  const r = rand2(x, y, 2);
  const list = [];
  for (let i = 0; i < 14; i++)
    list.push(
      part(cone(0.04, 0.2 + r() * 0.1, 4), 0x6bb04a, {
        x: (r() - 0.5) * 0.85,
        y: 0.12,
        z: (r() - 0.5) * 0.85,
        rz: (r() - 0.5) * 0.5,
        rx: (r() - 0.5) * 0.5,
      }),
    );
  const colors = [0xe8564a, 0xf6d34a, 0xf4f1e6, 0xc779e6];
  for (let i = 0; i < 7; i++) {
    const px = (r() - 0.5) * 0.8;
    const pz = (r() - 0.5) * 0.8;
    list.push(part(cyl(0.012, 0.012, 0.2, 3), 0x4c8c38, { x: px, y: 0.1, z: pz }));
    list.push(
      part(ico(0.055, 0), colors[Math.floor(r() * colors.length)], { x: px, y: 0.22, z: pz }),
    );
    list.push(part(ico(0.02, 0), 0xf6d34a, { x: px, y: 0.265, z: pz }));
  }
  return merge(list);
}
function forestTile(x, y) {
  const r = rand2(x, y, 3);
  const spots = [
    [-0.26, -0.22, 1.0],
    [0.26, -0.14, 0.85],
    [-0.04, 0.3, 0.95],
    [0.34, 0.34, 0.65],
    [-0.36, 0.2, 0.6],
  ];
  const list = [];
  for (const [px, pz, s] of spots) {
    const k = s * (0.9 + r() * 0.2);
    list.push(part(cyl(0.06, 0.09, 0.4, 5), 0x6b4a2b, { x: px, z: pz, y: 0.2 * k, s: k }));
    list.push(part(cone(0.4, 0.62, 6), 0x2c6a3b, { x: px, z: pz, y: 0.62 * k, s: k }));
    list.push(part(cone(0.32, 0.55, 6), 0x378046, { x: px, z: pz, y: 0.98 * k, s: k }));
    list.push(part(cone(0.22, 0.45, 6), 0x44965a, { x: px, z: pz, y: 1.3 * k, s: k }));
  }
  return merge(list);
}
function graveyardTile(x, y) {
  const r = rand2(x, y, 4);
  const iron = 0x2b2b35;
  const stone = 0xa9a9b4;
  const list = [part(box(0.92, 0.03, 0.92), 0x4a4458, { y: 0.015 })];
  for (const [px, pz, a] of [
    [-0.18, -0.05, 0.1],
    [0.12, 0.12, -0.15],
    [0.2, -0.22, 0.2],
  ]) {
    list.push(part(box(0.2, 0.3, 0.07), stone, { x: px, y: 0.17, z: pz, ry: a }));
    list.push(
      part(cyl(0.1, 0.1, 0.07, 8), stone, { x: px, y: 0.32, z: pz, rx: Math.PI / 2, ry: a }),
    );
    list.push(part(box(0.05, 0.14, 0.02), 0x77777f, { x: px, y: 0.2, z: pz + 0.045, ry: a }));
  }
  // montículo de tierra
  list.push(part(ico(0.16, 0), 0x5d4a3a, { x: -0.18, y: 0.03, z: 0.2, sy: 0.45, sx: 1.4 }));
  // verja en dos lados
  for (const px of [-0.42, -0.14, 0.14, 0.42]) {
    list.push(part(box(0.035, 0.34, 0.035), iron, { x: px, y: 0.17, z: 0.42 }));
    list.push(part(cone(0.03, 0.08, 4), iron, { x: px, y: 0.38, z: 0.42 }));
  }
  for (const pz of [-0.42, -0.14, 0.14]) {
    list.push(part(box(0.035, 0.34, 0.035), iron, { x: -0.42, y: 0.17, z: pz }));
    list.push(part(cone(0.03, 0.08, 4), iron, { x: -0.42, y: 0.38, z: pz }));
  }
  list.push(part(box(0.9, 0.025, 0.025), iron, { y: 0.26, z: 0.42 }));
  list.push(part(box(0.025, 0.025, 0.9), iron, { x: -0.42, y: 0.26 }));
  // árbol seco
  list.push(part(cyl(0.025, 0.045, 0.42, 4), 0x3b2f2a, { x: 0.3, y: 0.21, z: 0.3, rz: 0.12 }));
  list.push(part(cyl(0.012, 0.02, 0.2, 4), 0x3b2f2a, { x: 0.35, y: 0.4, z: 0.3, rz: -0.8 }));
  list.push(part(cyl(0.012, 0.02, 0.18, 4), 0x3b2f2a, { x: 0.25, y: 0.35, z: 0.3, rz: 0.9 }));
  void r;
  return merge(list);
}
function nestTile() {
  const web = 0xf2f4f7;
  const list = [part(box(0.92, 0.02, 0.92), 0x6c6a70, { y: 0.01 })];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    list.push(part(box(0.86, 0.012, 0.014), web, { y: 0.04, ry: a }));
  }
  for (const R of [0.14, 0.26, 0.38]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const len = 2 * R * Math.sin(Math.PI / 8);
      const rm = R * Math.cos(Math.PI / 8);
      list.push(
        part(box(len, 0.012, 0.014), web, {
          x: Math.cos(a) * rm,
          y: 0.045,
          z: Math.sin(a) * rm,
          ry: -(a + Math.PI / 2),
        }),
      );
    }
  }
  // huevos
  const eggs = [
    [0.0, 0.0],
    [0.12, 0.08],
    [-0.1, 0.11],
    [0.02, -0.13],
    [-0.14, -0.06],
  ];
  for (const [px, pz] of eggs)
    list.push(part(sph(0.075, 6, 5), 0xece3c6, { x: px, y: 0.1, z: pz, sy: 1.15 }));
  list.push(part(sph(0.05, 6, 5), 0xcfc4a2, { x: 0.28, y: 0.06, z: 0.28 }));
  // postes con tela
  for (const [px, pz] of [
    [-0.4, -0.4],
    [0.4, -0.4],
  ]) {
    list.push(part(cyl(0.02, 0.03, 0.5, 4), 0x4a3b30, { x: px, y: 0.25, z: pz }));
    list.push(part(box(0.9, 0.012, 0.012), web, { x: 0, y: 0.45, z: pz, ry: 0 }));
  }
  list.push(part(box(0.012, 0.012, 0.9), web, { x: -0.4, y: 0.45, z: 0 }));
  list.push(part(box(0.012, 0.012, 0.9), web, { x: 0.4, y: 0.45, z: 0 }));
  return merge(list);
}

export const TILE_BUILDERS = {
  montana: mountainTile,
  pradera: meadowTile,
  bosque: forestTile,
  cementerio: graveyardTile,
  nido: nestTile,
};

let cache = null;
export function assets() {
  if (cache) return cache;
  cache = {
    pine: pine(),
    tree: roundTree(),
    rock: rock(),
    tuft: tuft(),
    flowers: [flower(0xe8564a), flower(0xf6d34a), flower(0xf4f1e6)],
    logs: logs(),
    stones: stoneRing(),
    hero: {
      body: heroBody(),
      leg: heroLeg(),
      armR: heroArmSword(),
      armL: heroArmShield(),
    },
    spider: { body: spiderBody(), legR: spiderLeg(1), legL: spiderLeg(-1) },
    skeleton: {
      body: skeletonBody(),
      leg: skeletonLeg(),
      armR: skeletonArmSword(),
      armL: skeletonArm(),
    },
  };
  return cache;
}

function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

// Cada creatura recibe su propio material (para el destello y el desvanecimiento).
export function createHeroModel(mat) {
  const A = assets().hero;
  const root = new THREE.Group();
  const body = new THREE.Group(); // balanceo, inclinación, caída
  root.add(body);
  body.add(mesh(A.body, mat));
  const legL = mesh(A.leg, mat);
  legL.position.set(0.09, 0.44, 0);
  const legR = mesh(A.leg, mat);
  legR.position.set(-0.09, 0.44, 0);
  const armR = mesh(A.armR, mat);
  armR.position.set(-0.24, 0.82, 0);
  const armL = mesh(A.armL, mat);
  armL.position.set(0.24, 0.82, 0);
  body.add(legL, legR, armR, armL);
  return { root, body, legL, legR, armR, armL, height: 1.3 };
}

export function createSpiderModel(mat) {
  const A = assets().spider;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(A.body, mat));
  const legs = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const leg = mesh(side === 1 ? A.legR : A.legL, mat);
      leg.position.set(0.09 * side, 0.23, 0.17 - i * 0.09);
      leg.userData.base = (i - 1.5) * 0.5 * -1;
      leg.userData.side = side;
      leg.userData.idx = i;
      leg.rotation.y = leg.userData.base * side;
      body.add(leg);
      legs.push(leg);
    }
  }
  return { root, body, legs, height: 0.55 };
}

export function createSkeletonModel(mat) {
  const A = assets().skeleton;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(A.body, mat));
  const legL = mesh(A.leg, mat);
  legL.position.set(0.07, 0.5, 0);
  const legR = mesh(A.leg, mat);
  legR.position.set(-0.07, 0.5, 0);
  const armR = mesh(A.armR, mat);
  armR.position.set(-0.19, 0.86, 0);
  armR.rotation.x = -0.9;
  const armL = mesh(A.armL, mat);
  armL.position.set(0.19, 0.86, 0);
  body.add(legL, legR, armR, armL);
  return { root, body, legL, legR, armR, armL, height: 1.2 };
}
