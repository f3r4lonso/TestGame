// Modelo low-poly del Guardián del paso: caballero acorazado con yelmo de cuernos, escudo
// grande y tabardo raído. Convención: mira hacia +Z y los pies en y = 0. Se construye con
// primitivas y color por vértice, como el resto de modelos del juego.
import * as THREE from './lib/three/three.module.js';
import { part, merge, box, cone, cyl, ico, oct } from './models.js';

const STEEL = 0x626e76;
const STEEL_DARK = 0x3a424b;
const STEEL_LIGHT = 0x9ca5a5;
const EDGE = 0x242220;
const CLOTH = 0x753334;
const CLOTH_DARK = 0x482326;
const CLOTH_LIGHT = 0x9e5145;
const LEATHER = 0x463427;
const HORN = 0xcbb98f;
const HORN_DARK = 0x9d8a62;
const GOLD = 0xb69a5e;
const VISOR = 0x0d0c0e;

function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

// Cuerno segmentado: sale del lateral del yelmo, se abre hacia fuera y acaba hacia arriba.
// Las piezas se colocan en coordenadas del grupo de la cabeza (pivote en el cuello).
function horn(side) {
  const spine = [
    [0.19, 0.14, 0.02, 0.117], [0.33, 0.16, 0.01, 0.104], [0.46, 0.22, -0.024, 0.085],
    [0.57, 0.33, -0.05, 0.065], [0.66, 0.47, -0.07, 0.046],
    [0.7, 0.62, -0.082, 0.026], [0.69, 0.78, -0.05, 0.003],
  ];
  const rings = spine.map(([x, y, z, r], i) => {
    const a = spine[Math.max(i - 1, 0)];
    const b = spine[Math.min(i + 1, spine.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return Array.from({ length: 8 }, (_, j) => {
      const k = (j * Math.PI) / 4;
      return [
        side * (x + (Math.cos(k) * r * (b[1] - a[1])) / len),
        y - (Math.cos(k) * r * (b[0] - a[0])) / len,
        z + Math.sin(k) * r * 0.83,
      ];
    });
  });
  const bands = [];
  for (let i = 1; i < rings.length; i++) {
    const vertices = [];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      const a = rings[i - 1][j], b = rings[i - 1][k], c = rings[i][j], d = rings[i][k];
      vertices.push(...(side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]).flat());
      if (i === rings.length - 1) vertices.push(...(side > 0 ? [c, d, [side * 0.69, 0.78, -0.05]] : [d, c, [side * 0.69, 0.78, -0.05]]).flat());
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    bands.push(part(g, i === 1 ? HORN_DARK : HORN));
  }
  bands.push(part(cyl(0.122, 0.14, 0.08, 8), GOLD, { x: side * 0.21, y: 0.14, z: 0.02, rz: -side * 1.44 }));
  return merge(bands);
}

// Contorno de chapa, con arista iluminada sin depender de una textura.
function plate(points, depth, bevel = 0.025) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const p of points.slice(1)) shape.lineTo(...p);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  }).translate(0, 0, -depth / 2);
}

function helmet() {
  return merge([
    part(plate([[-0.14, 0.14], [0.14, 0.14], [0.17, 0.04], [0.13, -0.15], [-0.13, -0.15], [-0.17, 0.04]], 0.27, 0.035), STEEL, { y: 0.11 }),
    part(box(0.29, 0.12, 0.29), STEEL_DARK, { y: -0.04, z: 0.01 }), // mandíbula
    part(box(0.24, 0.07, 0.27), STEEL_LIGHT, { y: 0.28 }), // cimera
    part(box(0.045, 0.12, 0.3), STEEL_DARK, { y: 0.31, z: -0.02 }), // cresta
    part(box(0.36, 0.07, 0.34), STEEL_DARK, { y: 0.18, z: 0.01 }), // ceja
    part(plate([[-0.135, 0.11], [0.135, 0.11], [0.12, -0.055], [0, -0.13], [-0.12, -0.055]], 0.045, 0.017), STEEL_LIGHT, { y: 0.025, z: 0.175 }),
    part(box(0.25, 0.036, 0.016), VISOR, { y: 0.065, z: 0.214 }), // ranura
    part(box(0.2, 0.026, 0.016), VISOR, { x: 0, y: -0.06, z: 0.18 }), // ranura baja
    part(box(0.045, 0.19, 0.045), STEEL_LIGHT, { y: -0.05, z: 0.19 }), // nasal
    part(box(0.06, 0.14, 0.1), STEEL, { x: 0.155, y: -0.02, z: 0.12 }), // carrilleras
    part(box(0.06, 0.14, 0.1), STEEL, { x: -0.155, y: -0.02, z: 0.12 }),
    part(box(0.1, 0.1, 0.1), STEEL_DARK, { x: 0.17, y: 0.13 }), // encaje de los cuernos
    part(box(0.1, 0.1, 0.1), STEEL_DARK, { x: -0.17, y: 0.13 }),
    part(box(0.36, 0.06, 0.32), STEEL_DARK, { y: -0.12 }), // guardacuello
    part(ico(0.03, 0), GOLD, { x: 0.13, y: 0.22, z: 0.145 }), // remaches
    part(ico(0.03, 0), GOLD, { x: -0.13, y: 0.22, z: 0.145 }),
    part(ico(0.025, 0), STEEL_LIGHT, { x: 0.1, y: -0.08, z: 0.19 }),
    part(ico(0.025, 0), STEEL_LIGHT, { x: -0.1, y: -0.08, z: 0.19 }),
    horn(1),
    horn(-1),
  ]);
}

function torso() {
  const list = [
    part(cyl(0.11, 0.12, 0.12, 7), STEEL_DARK, { y: 1.36 }), // cuello
    part(box(0.3, 0.08, 0.26), STEEL, { y: 1.3 }), // gola
    part(plate([[-0.31, 0.17], [-0.16, 0.23], [0.16, 0.23], [0.31, 0.17], [0.24, -0.15], [0, -0.23], [-0.24, -0.15]], 0.34, 0.036), STEEL, { y: 1.05 }),
    part(box(0.5, 0.38, 0.06), STEEL_DARK, { y: 1.05, z: -0.2 }), // espalda
    part(box(0.46, 0.1, 0.36), STEEL_DARK, { y: 1.24, z: 0.01 }), // collarín
    // placas pectorales, nervio central y remates
    part(plate([[-0.29, 0.13], [-0.11, 0.19], [0, 0.12], [0.11, 0.19], [0.29, 0.13], [0.22, -0.07], [0, -0.18], [-0.22, -0.07]], 0.053), STEEL_LIGHT, { y: 1.07, z: 0.208 }),
    part(plate([[0, 0.15], [0.05, 0.01], [0, -0.16], [-0.05, 0.01]], 0.025, 0.016), GOLD, { y: 1.07, z: 0.27 }),
    part(box(0.5, 0.06, 0.05), STEEL, { y: 0.9, z: 0.21 }), // remate del pecho
    part(ico(0.028, 0), GOLD, { x: 0.13, y: 1.16, z: 0.215 }), // remaches
    part(ico(0.028, 0), GOLD, { x: -0.13, y: 1.16, z: 0.215 }),
    part(ico(0.028, 0), STEEL_LIGHT, { x: 0.1, y: 0.99, z: 0.225 }),
    part(ico(0.028, 0), STEEL_LIGHT, { x: -0.1, y: 0.99, z: 0.225 }),
    // abdomen por bandas, cada vez más estrecho
    part(box(0.44, 0.08, 0.32), STEEL_DARK, { y: 0.82 }),
    part(box(0.46, 0.08, 0.33), STEEL, { y: 0.74 }),
    part(box(0.48, 0.08, 0.34), STEEL_DARK, { y: 0.66 }),
    // cinturón con hebilla y remaches
    part(box(0.52, 0.12, 0.36), LEATHER, { y: 0.57 }),
    part(box(0.12, 0.1, 0.035), GOLD, { y: 0.57, z: 0.19 }),
    part(ico(0.026, 0), GOLD, { x: 0.19, y: 0.57, z: 0.185 }),
    part(ico(0.026, 0), GOLD, { x: -0.19, y: 0.57, z: 0.185 }),
    // correas cruzan el pecho
    part(box(0.1, 0.5, 0.04), LEATHER, { x: 0.15, y: 0.95, z: 0.215, rz: 0.5 }),
    // la espalda: nervio, paletillas y flejes
    part(box(0.1, 0.36, 0.05), STEEL_LIGHT, { y: 1.06, z: -0.23 }),
    part(box(0.22, 0.3, 0.05), STEEL, { x: 0.16, y: 1.08, z: -0.23, rz: -0.06 }),
    part(box(0.22, 0.3, 0.05), STEEL, { x: -0.16, y: 1.08, z: -0.23, rz: 0.06 }),
    part(box(0.42, 0.06, 0.04), STEEL_DARK, { y: 0.88, z: -0.23 }),
    part(ico(0.026, 0), STEEL_LIGHT, { x: 0.12, y: 1.18, z: -0.245 }),
    part(ico(0.026, 0), STEEL_LIGHT, { x: -0.12, y: 1.18, z: -0.245 }),
    // falda de malla bajo el cinturón
    part(box(0.44, 0.14, 0.3), STEEL_DARK, { y: 0.46 }),
    part(box(0.46, 0.05, 0.32), STEEL, { y: 0.43 }),
  ];
  for (const side of [1, -1]) {
    // escarcelas en dos capas
    list.push(part(box(0.2, 0.26, 0.27), STEEL_DARK, { x: side * 0.31, y: 0.48, rz: side * 0.1 }));
    list.push(part(box(0.18, 0.11, 0.25), STEEL, { x: side * 0.33, y: 0.32, rz: side * 0.1 }));
    list.push(part(ico(0.024, 0), STEEL_LIGHT, { x: side * 0.32, y: 0.46, z: 0.15 }));
    // hombreras por capas, anchas como en la lámina
    const lame = [[-0.18, 0.01], [-0.1, 0.092], [0.11, 0.092], [0.18, 0.01], [0.12, -0.065], [-0.12, -0.065]];
    list.push(part(plate(lame, 0.39, 0.035), STEEL, { x: side * 0.43, y: 1.26, rz: -side * 0.21 }));
    list.push(part(plate(lame, 0.33, 0.023), STEEL_LIGHT, { x: side * 0.48, y: 1.15, rz: -side * 0.28 }));
    list.push(part(plate(lame, 0.26, 0.02), STEEL_DARK, { x: side * 0.51, y: 1.05, rz: -side * 0.34 }));
    list.push(part(box(0.06, 0.16, 0.42), STEEL_DARK, { x: side * 0.43, y: 1.32, z: -0.01, rz: side * 0.2 }));
    // pincho de la hombrera, hacia fuera y arriba
    list.push(part(cone(0.08, 0.2, 5), STEEL_LIGHT, { x: side * 0.54, y: 1.44, rz: -side * 0.55 }));
    list.push(part(ico(0.034, 0), GOLD, { x: side * 0.45, y: 1.29, z: 0.17 }));
    list.push(part(ico(0.03, 0), STEEL_LIGHT, { x: side * 0.48, y: 1.14, z: 0.18 }));
    list.push(part(ico(0.026, 0), STEEL_LIGHT, { x: side * 0.49, y: 1.04, z: 0.16 }));
    // correa del hombro
    list.push(part(box(0.12, 0.07, 0.36), LEATHER, { x: side * 0.25, y: 1.28, z: 0.03 }));
  }
  return merge(list);
}

function upperArm() {
  return merge([
    part(plate([[-0.1, -0.04], [0.1, -0.04], [0.09, -0.27], [0, -0.34], [-0.09, -0.27]], 0.19), STEEL_DARK),
    part(box(0.17, 0.09, 0.21), STEEL, { y: -0.11 }),
  ]);
}

function forearm() {
  return merge([
    part(oct(0.14), STEEL_LIGHT, { z: 0.06, sy: 0.84 }),
    part(plate([[-0.13, -0.04], [0.13, -0.04], [0.105, -0.28], [-0.105, -0.28]], 0.22), STEEL),
    part(plate([[0, -0.035], [0.074, -0.14], [0.052, -0.25], [-0.052, -0.25], [-0.074, -0.14]], 0.027, 0.014), STEEL_LIGHT, { z: 0.128 }),
    part(box(0.22, 0.06, 0.25), STEEL_DARK, { y: -0.27 }),
  ]);
}

function gauntlet() {
  const knuckles = [-0.083, -0.028, 0.028, 0.083].map((x) =>
    part(box(0.043, 0.054, 0.086), STEEL_LIGHT, { x, y: -0.08, z: 0.085 }),
  );
  return merge([
    part(plate([[-0.11, 0.06], [0.11, 0.06], [0.124, -0.047], [0.084, -0.1], [-0.094, -0.1], [-0.124, -0.047]], 0.19, 0.02), STEEL_DARK),
    part(box(0.072, 0.108, 0.1), STEEL, { x: 0.128, y: -0.022, z: 0.024, rz: -0.27 }),
    ...knuckles,
  ]);
}

function warHammer(mat) {
  const grip = mesh(merge([
    part(cyl(0.048, 0.044, 0.74, 7), LEATHER, { y: 0.17 }),
    part(cyl(0.058, 0.06, 0.045, 7), GOLD, { y: -0.19 }),
    part(cyl(0.065, 0.058, 0.088, 7), STEEL_DARK, { y: 0.35 }),
    ...[-0.13, -0.08, 0.06, 0.11, 0.16].map((y) =>
      part(cyl(0.052, 0.052, 0.017, 7), CLOTH_LIGHT, { y }),
    ),
  ]), mat);
  const face = [[-0.108, -0.07], [-0.064, -0.115], [0.064, -0.115], [0.108, -0.07],
    [0.108, 0.07], [0.064, 0.115], [-0.064, 0.115], [-0.108, 0.07]];
  const head = mesh(merge([
    part(plate(face, 0.35, 0.025), STEEL),
    part(plate(face, 0.07, 0.014), STEEL_LIGHT, { z: 0.19 }),
    part(plate(face, 0.06, 0.013), STEEL_LIGHT, { z: -0.19 }),
    part(box(0.208, 0.233, 0.092), STEEL_DARK),
    part(oct(0.072), GOLD, { x: -0.122, sx: 0.38, sy: 0.83 }),
    part(oct(0.072), GOLD, { x: 0.122, sx: 0.38, sy: 0.83 }),
  ]), mat);
  head.position.y = 0.49;
  grip.add(head);
  return [grip, head];
}

function leg() {
  return merge([
    part(box(0.24, 0.3, 0.26), STEEL_DARK, { y: -0.16 }), // muslo
    part(box(0.25, 0.1, 0.27), STEEL, { y: -0.34 }), // rodilla
    part(plate([[0, 0.085], [0.09, 0.04], [0.08, -0.036], [0, -0.075], [-0.08, -0.036], [-0.09, 0.04]], 0.04), STEEL_LIGHT, { y: -0.34, z: 0.144 }),
    part(box(0.2, 0.28, 0.22), STEEL_DARK, { y: -0.5 }), // espinilla
    part(plate([[-0.085, 0.1], [0, 0.145], [0.085, 0.1], [0.074, -0.11], [-0.074, -0.11]], 0.055), STEEL, { y: -0.49, z: 0.129 }),
    part(box(0.24, 0.12, 0.34), STEEL_DARK, { y: -0.62, z: 0.05 }), // bota
    part(box(0.21, 0.08, 0.1), STEEL, { y: -0.65, z: 0.23 }), // puntera
    part(box(0.24, 0.04, 0.03), STEEL_LIGHT, { y: -0.56, z: 0.22 }), // correa
    part(ico(0.024, 0), STEEL_LIGHT, { x: 0.08, y: -0.15, z: 0.14 }), // remache
    part(ico(0.022, 0), STEEL_LIGHT, { x: -0.08, y: -0.44, z: 0.12 }), // remache
  ]);
}

// Escudo cometa: cara clara con borde oscuro, nervio, jefe y remaches.
function shieldFace(scale, depth, bevel = 0.018) {
  const outline = [[0, 0.39], [0.29, 0.33], [0.36, 0.24], [0.34, -0.08], [0.19, -0.32], [0, -0.49],
    [-0.19, -0.32], [-0.34, -0.08], [-0.36, 0.24], [-0.29, 0.33]];
  return plate(outline.map(([x, y]) => [x * scale, y * scale]), depth, bevel);
}

function shield() {
  const list = [
    part(shieldFace(1.1, 0.05), EDGE, { z: -0.04 }), // borde
    part(shieldFace(1.0, 0.07), GOLD, { z: 0.005 }),
    part(shieldFace(0.87, 0.028), CLOTH_DARK, { z: 0.057 }),
    part(shieldFace(0.78, 0.026), CLOTH, { z: 0.071 }),
    // Emblema del paso: un arco abierto sobre una piedra tallada.
    part(plate([[-0.21, 0.17], [-0.13, 0.1], [0, 0.073], [0.13, 0.1], [0.21, 0.17], [0.17, 0.055], [0, -0.026], [-0.17, 0.055]], 0.024, 0.012), GOLD, { z: 0.102 }),
    part(oct(0.103), STEEL_LIGHT, { y: -0.1, z: 0.12, sx: 0.8, sy: 1.25, sz: 0.55 }),
    part(plate([[0, -0.22], [0.035, -0.27], [0, -0.34], [-0.035, -0.27]], 0.012, 0.007), GOLD, { z: 0.102 }),
    // dorso del escudo: placa, fleje y correas del brazo
    part(shieldFace(0.94, 0.025), STEEL_DARK, { z: -0.07 }),
    part(box(0.5, 0.07, 0.03), STEEL, { y: 0.06, z: -0.09 }),
    part(box(0.07, 0.5, 0.035), LEATHER, { x: -0.12, y: 0.02, z: -0.1 }),
    part(box(0.07, 0.5, 0.035), LEATHER, { x: 0.12, y: 0.02, z: -0.1 }),
    part(ico(0.026, 0), GOLD, { x: 0, y: 0.06, z: -0.1 }),
  ];
  for (const [x, y] of [
    [-0.23, 0.26],
    [0.23, 0.26],
    [-0.27, -0.02],
    [0.27, -0.02],
    [-0.18, -0.22],
    [0.18, -0.22],
  ]) {
    list.push(part(ico(0.023, 0), STEEL_LIGHT, { x, y, z: 0.09 }));
  }
  // marcas de uso
  list.push(part(box(0.012, 0.1, 0.008), STEEL_LIGHT, { x: 0.15, y: -0.17, z: 0.093, rz: -0.4 }));
  return merge(list);
}

// Tiras del tabardo, con la raída desigual de la lámina. Pivote en el cinturón.
function tabard() {
  return merge([
    // delantero
    part(plate([[-0.21, 0], [0.21, 0], [0.2, -0.34], [0.13, -0.41], [0.07, -0.34], [0.035, -0.51], [-0.09, -0.47], [-0.12, -0.37], [-0.16, -0.43], [-0.23, -0.39]], 0.022, 0), CLOTH),
    part(plate([[-0.15, 0], [-0.1, 0], [-0.065, -0.36], [-0.14, -0.37]], 0.012, 0), CLOTH_LIGHT, { z: 0.014 }),
    part(plate([[0.08, -0.02], [0.14, -0.01], [0.17, -0.34], [0.09, -0.36]], 0.012, 0), CLOTH_DARK, { z: 0.014 }),
    // trasero, más largo y colgando por detrás de la espalda: da volumen desde la cámara
    part(box(0.15, 0.58, 0.022), CLOTH_DARK, { x: -0.15, y: -0.29, z: -0.37, rz: -0.03 }),
    part(box(0.14, 0.5, 0.022), CLOTH, { x: 0.0, y: -0.25, z: -0.38, rz: 0.02 }),
    part(box(0.13, 0.44, 0.022), CLOTH_DARK, { x: 0.15, y: -0.22, z: -0.37, rz: 0.04 }),
    // jirones laterales
    part(box(0.07, 0.34, 0.02), CLOTH_LIGHT, { x: -0.24, y: -0.17, z: -0.18, rz: 0.08 }),
    part(box(0.07, 0.3, 0.02), CLOTH_LIGHT, { x: 0.24, y: -0.15, z: -0.18, rz: -0.08 }),
  ]);
}

export function createGuardianModel(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(torso(), mat));

  const head = mesh(helmet(), mat);
  head.position.set(0, 1.4, 0);
  body.add(head);

  const rigArm = (side) => {
    const upper = mesh(upperArm(), mat);
    upper.position.set(side * 0.44, 1.22, 0);
    const lower = mesh(forearm(), mat);
    lower.position.y = -0.33;
    const hand = mesh(gauntlet(), mat);
    hand.position.y = -0.34;
    upper.add(lower);
    lower.add(hand);
    return [upper, lower, hand];
  };
  const [armL, forearmL] = rigArm(1);
  const [armR, forearmR, fistR] = rigArm(-1);
  const [hammer, hammerHead] = warHammer(mat);
  hammer.position.set(-0.02, -0.04, 0.065);
  fistR.add(hammer);

  const shieldMesh = mesh(shield(), mat);
  shieldMesh.position.set(-0.076, -0.19, 0.2);
  forearmL.add(shieldMesh);

  const legL = mesh(leg(), mat);
  legL.position.set(0.19, 0.7, 0);
  legL.rotation.z = 0.04;
  const legR = mesh(leg(), mat);
  legR.position.set(-0.19, 0.7, 0);
  legR.rotation.z = -0.04;

  const cloth = mesh(tabard(), mat);
  cloth.position.set(0, 0.6, 0.17);

  body.add(armR, armL, legL, legR, cloth);
  return {
    root, body, head, armL, armR, forearmL, forearmR, fistR, hammer, hammerHead,
    legL, legR, shield: shieldMesh, tabard: cloth, height: 2.18,
  };
}
