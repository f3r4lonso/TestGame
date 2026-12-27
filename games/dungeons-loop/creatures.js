// Modelos low-poly de las criaturas nuevas (originales, construidos con primitivas).
// Convención: el modelo mira hacia +Z, los pies en y = 0.
import * as THREE from './lib/three/three.module.js';
import { part, merge, box, cone, cyl, ico, sph, oct } from './models.js';

const PI = Math.PI;

// Tamaño relativo, alto de la barra de vida y ancho de barra de cada criatura
export const CREATURE_INFO = {
  arana: { size: 1.05, bar: 0.62, barW: 0.5, biped: false },
  esqueleto: { size: 0.95, bar: 1.28, barW: 0.6, biped: true },
  lobo: { size: 1.1, bar: 0.82, barW: 0.55, biped: false },
  sapo: { size: 1.1, bar: 0.62, barW: 0.5, biped: false },
  bandido: { size: 0.98, bar: 1.3, barW: 0.6, biped: true },
  arquero: { size: 0.95, bar: 1.3, barW: 0.6, biped: true },
  cultista: { size: 1.0, bar: 1.3, barW: 0.6, biped: true },
};
// Color de las partículas de muerte y de impacto de cada criatura
export const CREATURE_COLOR = {
  arana: 0x3b2f4d,
  esqueleto: 0xe6e0cc,
  lobo: 0x7b7f88,
  sapo: 0x7fc24a,
  bandido: 0x8a5e32,
  arquero: 0xe6e0cc,
  cultista: 0x8a46c8,
};

function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.userData.ownsGeo = true; // cada modelo crea las suyas
  return m;
}

// ---------- Lobo ----------
function wolfBody() {
  const fur = 0x7b7f88;
  const dark = 0x5c6068;
  return merge([
    part(box(0.3, 0.26, 0.56), fur, { y: 0.44, z: -0.02 }),
    part(sph(0.19, 7, 5), fur, { y: 0.48, z: 0.2, sy: 0.95 }), // pecho
    part(box(0.2, 0.06, 0.5), dark, { y: 0.58, z: -0.02 }), // lomo
    part(box(0.14, 0.14, 0.1), 0xc9ccd2, { y: 0.42, z: 0.3 }), // peto claro
  ]);
}
function wolfHead() {
  return merge([
    part(box(0.22, 0.2, 0.24), 0x7b7f88, { y: 0, z: 0 }),
    part(box(0.12, 0.1, 0.18), 0x5c6068, { y: -0.04, z: 0.19 }),
    part(box(0.05, 0.05, 0.03), 0x15151a, { y: -0.01, z: 0.29 }),
    part(cone(0.055, 0.14, 4), 0x5c6068, { x: 0.075, y: 0.16, z: -0.04, rz: -0.15 }),
    part(cone(0.055, 0.14, 4), 0x5c6068, { x: -0.075, y: 0.16, z: -0.04, rz: 0.15 }),
    part(box(0.035, 0.035, 0.02), 0xffd24a, { x: 0.07, y: 0.04, z: 0.115 }),
    part(box(0.035, 0.035, 0.02), 0xffd24a, { x: -0.07, y: 0.04, z: 0.115 }),
    part(box(0.012, 0.04, 0.012), 0xf2f2f2, { x: 0.04, y: -0.1, z: 0.26 }), // colmillos
    part(box(0.012, 0.04, 0.012), 0xf2f2f2, { x: -0.04, y: -0.1, z: 0.26 }),
  ]);
}
function wolfLeg() {
  return merge([
    part(box(0.09, 0.3, 0.09), 0x6a6e76, { y: -0.15 }),
    part(box(0.1, 0.05, 0.14), 0x3a3d44, { y: -0.31, z: 0.02 }),
  ]);
}
function wolfTail() {
  return merge([part(cone(0.07, 0.38, 5), 0x7b7f88, { y: -0.17, rx: 0.0, sy: 1 })]);
}

export function createWolfModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(wolfBody(), mat));
  const head = mesh(wolfHead(), mat);
  head.position.set(0, 0.54, 0.4);
  body.add(head);
  const tail = mesh(wolfTail(), mat);
  tail.position.set(0, 0.52, -0.3);
  tail.rotation.x = 2.2;
  body.add(tail);
  const legs = [];
  for (const [x, z] of [
    [0.1, 0.18],
    [-0.1, 0.18],
    [0.1, -0.22],
    [-0.1, -0.22],
  ]) {
    const leg = mesh(wolfLeg(), mat);
    leg.position.set(x, 0.33, z);
    body.add(leg);
    legs.push(leg);
  }
  return { root, body, head, tail, legs, height: 0.75 };
}

// ---------- Sapo venenoso ----------
function toadBody() {
  const skin = 0x5a8f3a;
  const list = [
    part(sph(0.3, 9, 6), skin, { y: 0.26, sx: 1.1, sy: 0.78 }),
    part(sph(0.25, 8, 5), 0xc8d88a, { y: 0.2, z: 0.05, sx: 1.0, sy: 0.6 }), // vientre
    part(sph(0.17, 7, 5), skin, { y: 0.4, z: 0.2, sy: 0.8 }), // cabeza
    part(box(0.26, 0.015, 0.03), 0x2a3a1c, { y: 0.34, z: 0.34 }), // boca
  ];
  for (const x of [0.12, -0.12]) {
    list.push(part(sph(0.07, 6, 5), 0xf4e04a, { x, y: 0.52, z: 0.2 }));
    list.push(part(sph(0.035, 5, 4), 0x15151a, { x, y: 0.53, z: 0.26 }));
  }
  for (const [x, y, z, s] of [
    [0.18, 0.38, -0.12, 0.05],
    [-0.2, 0.34, -0.05, 0.045],
    [0.0, 0.45, -0.2, 0.05],
    [0.22, 0.28, 0.1, 0.04],
    [-0.14, 0.44, 0.0, 0.04],
  ]) {
    list.push(part(ico(s, 0), 0x8a4fb0, { x, y, z })); // verrugas tóxicas
  }
  return merge(list);
}
function toadHind() {
  return merge([
    part(box(0.1, 0.1, 0.26), 0x4d7f31, { y: 0.05, z: -0.04 }),
    part(box(0.12, 0.05, 0.16), 0x4d7f31, { y: -0.04, z: 0.1 }),
  ]);
}
function toadFront() {
  return merge([
    part(box(0.07, 0.16, 0.07), 0x4d7f31, { y: -0.08 }),
    part(box(0.12, 0.03, 0.1), 0x4d7f31, { y: -0.17, z: 0.03 }),
  ]);
}
export function createToadModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(toadBody(), mat));
  const sac = mesh(new THREE.SphereGeometry(0.1, 7, 5), mat);
  // el color del saco va por material compartido: se usa un vértice-color
  const c = new Float32Array(sac.geometry.attributes.position.count * 3);
  const col = new THREE.Color(0xe0cc60);
  for (let i = 0; i < c.length; i += 3) {
    c[i] = col.r;
    c[i + 1] = col.g;
    c[i + 2] = col.b;
  }
  sac.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
  sac.geometry.deleteAttribute('uv');
  sac.userData = { ownsGeo: true };
  sac.position.set(0, 0.3, 0.28);
  body.add(sac);
  const legs = [];
  for (const x of [0.25, -0.25]) {
    const l = mesh(toadHind(), mat);
    l.position.set(x, 0.14, -0.14);
    body.add(l);
    legs.push(l);
  }
  for (const x of [0.17, -0.17]) {
    const l = mesh(toadFront(), mat);
    l.position.set(x, 0.2, 0.18);
    body.add(l);
    legs.push(l);
  }
  return { root, body, sac, legs, height: 0.6 };
}

// ---------- Bandido ----------
function bandBody() {
  return merge([
    part(box(0.32, 0.4, 0.2), 0x7a5230, { y: 0.66 }), // chaleco de cuero
    part(box(0.3, 0.34, 0.04), 0xa07a4a, { y: 0.66, z: 0.11 }),
    part(box(0.36, 0.06, 0.22), 0x2c2118, { y: 0.47 }), // cinturón
    part(box(0.06, 0.07, 0.03), 0xd0a73a, { y: 0.47, z: 0.12 }),
    part(box(0.2, 0.2, 0.2), 0xe0b48c, { y: 0.97 }), // cabeza
    part(sph(0.16, 8, 5, 0), 0x3a4a30, { y: 1.0, sy: 0.95 }), // capucha
    part(box(0.24, 0.1, 0.22), 0x3a4a30, { y: 1.06 }),
    part(cone(0.1, 0.2, 5), 0x3a4a30, { y: 1.16, z: -0.12, rx: -0.8 }), // pico de la capucha
    part(box(0.22, 0.1, 0.04), 0xb8372b, { y: 0.93, z: 0.105 }), // pañuelo rojo
    part(box(0.035, 0.035, 0.02), 0x15151a, { x: 0.05, y: 1.0, z: 0.105 }),
    part(box(0.035, 0.035, 0.02), 0x15151a, { x: -0.05, y: 1.0, z: 0.105 }),
    part(ico(0.17, 0), 0xb8a77a, { y: 0.66, z: -0.2, sy: 1.1 }), // saco al hombro
    part(box(0.06, 0.04, 0.04), 0x6e4627, { y: 0.84, z: -0.2 }),
    part(box(0.34, 0.14, 0.24), 0x4a5a3a, { y: 0.8 }), // capa corta
  ]);
}
function bandLeg() {
  return merge([
    part(box(0.12, 0.34, 0.14), 0x3b3a42, { y: -0.17 }),
    part(box(0.14, 0.1, 0.2), 0x2c2118, { y: -0.36, z: 0.03 }),
  ]);
}
function bandArm(dagger) {
  const list = [
    part(box(0.09, 0.28, 0.09), 0x7a5230, { y: -0.14 }),
    part(box(0.08, 0.08, 0.08), 0xe0b48c, { y: -0.31 }),
  ];
  if (dagger) {
    list.push(part(box(0.1, 0.03, 0.04), 0x5a3b22, { y: -0.33, z: 0.04 }));
    list.push(part(box(0.045, 0.025, 0.3), 0xdfe6ee, { y: -0.33, z: 0.22 }));
  }
  return merge(list);
}
export function createBanditModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(bandBody(), mat));
  const legL = mesh(bandLeg(), mat);
  legL.position.set(0.08, 0.46, 0);
  const legR = mesh(bandLeg(), mat);
  legR.position.set(-0.08, 0.46, 0);
  const armR = mesh(bandArm(true), mat);
  armR.position.set(-0.2, 0.84, 0);
  armR.rotation.x = -0.9;
  const armL = mesh(bandArm(false), mat);
  armL.position.set(0.2, 0.84, 0);
  body.add(legL, legR, armR, armL);
  const gem = createLootGem();
  gem.position.set(0, 1.45, 0);
  root.add(gem);
  return { root, body, legL, legR, armR, armL, gem, height: 1.2 };
}

// ---------- Esqueleto arquero ----------
function archerBody() {
  const boneC = 0xe6e0cc;
  const dark = 0x2a2530;
  return merge([
    part(box(0.2, 0.08, 0.1), boneC, { y: 0.5 }),
    part(box(0.04, 0.32, 0.04), boneC, { y: 0.68 }),
    part(box(0.24, 0.035, 0.13), 0xd8d1bb, { y: 0.62 }),
    part(box(0.22, 0.035, 0.12), 0xd8d1bb, { y: 0.7 }),
    part(box(0.2, 0.035, 0.11), 0xd8d1bb, { y: 0.78 }),
    part(box(0.32, 0.04, 0.07), boneC, { y: 0.86 }),
    part(sph(0.115, 8, 6), boneC, { y: 1.0 }),
    part(box(0.12, 0.04, 0.09), 0xd8d1bb, { y: 0.9, z: 0.03 }),
    part(box(0.035, 0.04, 0.02), dark, { x: 0.04, y: 1.02, z: 0.105 }),
    part(box(0.035, 0.04, 0.02), dark, { x: -0.04, y: 1.02, z: 0.105 }),
    part(box(0.02, 0.05, 0.02), 0x3f6a4a, { y: 0.97, z: 0.11 }),
    // capa verde raída y carcaj con flechas
    part(box(0.34, 0.5, 0.03), 0x3f6a4a, { y: 0.72, z: -0.1, rx: 0.1 }),
    part(box(0.34, 0.1, 0.03), 0x2f5238, { y: 0.45, z: -0.12, rx: 0.12 }),
    part(cyl(0.05, 0.05, 0.36, 6), 0x6e4627, { x: -0.08, y: 0.78, z: -0.17, rx: 0.2 }),
    part(box(0.012, 0.1, 0.06), 0xb8372b, { x: -0.08, y: 0.99, z: -0.2 }),
    part(box(0.012, 0.1, 0.06), 0xf2f2f2, { x: -0.04, y: 0.98, z: -0.2 }),
  ]);
}
function archerLeg() {
  return merge([
    part(box(0.05, 0.46, 0.05), 0xe6e0cc, { y: -0.23 }),
    part(box(0.07, 0.04, 0.14), 0xd8d1bb, { y: -0.48, z: 0.03 }),
  ]);
}
function archerArmBow() {
  const list = [part(box(0.04, 0.34, 0.04), 0xe6e0cc, { y: -0.17 })];
  const N = 7;
  for (let k = 0; k < N; k++) {
    const t = (k / (N - 1)) * 2 - 1;
    const z = t * 0.34;
    const y = -0.34 - 0.07 * (1 - t * t);
    const slope = 0.14 * t * -1;
    list.push(part(box(0.03, 0.03, 0.12), 0x7a4a24, { y, z, rx: Math.atan(-slope) }));
  }
  list.push(part(box(0.012, 0.012, 0.7), 0xe9e6d8, { y: -0.34, z: 0 })); // cuerda
  return merge(list);
}
function archerArmDraw() {
  return merge([
    part(box(0.04, 0.3, 0.04), 0xe6e0cc, { y: -0.15 }),
    part(box(0.012, 0.012, 0.4), 0xb8a77a, { y: -0.3, z: 0.18 }), // flecha en la cuerda
    part(cone(0.02, 0.05, 4), 0xcfd3d8, { y: -0.3, z: 0.4, rx: PI / 2 }),
  ]);
}
export function createArcherModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(archerBody(), mat));
  const legL = mesh(archerLeg(), mat);
  legL.position.set(0.07, 0.5, 0);
  const legR = mesh(archerLeg(), mat);
  legR.position.set(-0.07, 0.5, 0);
  const armL = mesh(archerArmBow(), mat); // sostiene el arco
  armL.position.set(0.19, 0.86, 0);
  armL.rotation.x = -1.35;
  const armR = mesh(archerArmDraw(), mat); // tensa la cuerda
  armR.position.set(-0.19, 0.86, 0);
  armR.rotation.x = -1.2;
  body.add(legL, legR, armR, armL);
  return { root, body, legL, legR, armR, armL, height: 1.2 };
}

// ---------- Cultista ----------
function cultBody() {
  const robe = 0x5a2b86;
  const trim = 0xd0a73a;
  return merge([
    part(cyl(0.14, 0.34, 0.9, 8), robe, { y: 0.45 }),
    part(cyl(0.345, 0.35, 0.07, 8), 0x3e1d5e, { y: 0.04 }),
    part(cyl(0.2, 0.2, 0.05, 8), trim, { y: 0.62 }), // cinto dorado
    part(box(0.05, 0.62, 0.012), trim, { y: 0.4, z: 0.2 }),
    part(sph(0.17, 8, 6), 0x3e1d5e, { y: 1.02, sy: 1.05 }), // capucha
    part(cone(0.18, 0.3, 7), 0x3e1d5e, { y: 1.22, z: -0.03 }),
    part(box(0.17, 0.15, 0.1), 0x0a0710, { y: 1.0, z: 0.1 }), // rostro vacío
    part(box(0.035, 0.03, 0.02), 0xffd24a, { x: 0.04, y: 1.01, z: 0.155 }),
    part(box(0.035, 0.03, 0.02), 0xffd24a, { x: -0.04, y: 1.01, z: 0.155 }),
    part(oct(0.05), 0xd0a73a, { y: 0.78, z: 0.17, sy: 1.4 }), // colgante
  ]);
}
function cultArm(staff) {
  const list = [
    part(cone(0.07, 0.34, 6), 0x5a2b86, { y: -0.14, rx: PI }),
    part(box(0.075, 0.075, 0.075), 0xcaa786, { y: -0.31 }),
  ];
  if (staff) {
    list.push(part(cyl(0.02, 0.025, 1.1, 5), 0x5a3b22, { y: -0.3, z: 0.02 }));
    list.push(part(cyl(0.05, 0.03, 0.06, 5), 0xd0a73a, { y: 0.28, z: 0.02 }));
  }
  return merge(list);
}
export function createCultistModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(cultBody(), mat));
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  const armR = mesh(cultArm(true), mat); // báculo
  armR.position.set(-0.24, 0.84, 0);
  armR.rotation.x = -0.4;
  const armL = mesh(cultArm(false), mat);
  armL.position.set(0.24, 0.84, 0);
  armL.rotation.x = -0.3;
  body.add(armR, armL);
  // orbe verde del báculo (brilla al curar)
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0x6bff9a, fog: false }),
  );
  orb.userData = { ownsGeo: true, ownsMat: true };
  armR.add(orb);
  orb.position.set(0, 0.42, 0.02);
  return { root, body, legL, legR, armR, armL, orb, height: 1.4 };
}

// Ítem robado: gema dorada sobre la cabeza (se muestra solo si lleva botín)
export function createLootGem() {
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd24a, fog: false }),
  );
  gem.visible = false;
  gem.userData = { ownsGeo: true, ownsMat: true };
  return gem;
}

// Modelos clásicos: los usa render3d.js cuando un tipo no tiene modelo del laboratorio
export const CREATURE_MODELS = {
  lobo: createWolfModel,
  sapo: createToadModel,
  bandido: createBanditModel,
  arquero: createArcherModel,
  cultista: createCultistModel,
};
