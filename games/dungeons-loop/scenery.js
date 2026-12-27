// Modelos del decorado de los temas de terreno (low-poly, color por vértice).
// Cada tipo: { geo, glow? (brilla, sin sombreado), cast? (proyecta sombra) }.
import { assets, part, merge, box, cone, cyl, ico, oct, sph } from './models.js';

const model = (...parts) => merge(parts);
const solid = (geo) => ({ geo, cast: true });
const flat = (geo) => ({ geo });
const glow = (geo) => ({ geo, glow: true });

const pineShape = (trunk, leaves, snow) =>
  model(
    part(cyl(0.09, 0.13, 0.4, 5), trunk, { y: 0.2 }),
    part(cone(0.55, 0.9, 6), leaves, { y: 0.75 }),
    part(cone(0.4, 0.75, 6), snow ?? leaves, { y: 1.2 }),
  );

const deadTree = () =>
  model(
    part(cyl(0.07, 0.15, 1.1, 5), 0x5a4b3c, { y: 0.55 }),
    part(cyl(0.03, 0.06, 0.6, 4), 0x5a4b3c, { x: 0.22, y: 0.9, rz: -0.9 }),
    part(cyl(0.025, 0.05, 0.5, 4), 0x4a3d31, { x: -0.18, y: 0.75, rz: 1 }),
  );

const crystal = (color, tip) =>
  model(
    part(oct(0.3), color, { y: 0.45, sy: 2 }),
    part(oct(0.18), tip, { x: 0.3, y: 0.25, sy: 1.8, rz: -0.35 }),
    part(oct(0.14), color, { x: -0.28, y: 0.2, sy: 1.7, rz: 0.4 }),
  );

const tuftShape = (color) =>
  model(
    part(cone(0.05, 0.26, 3), color, { x: -0.06, y: 0.13, rz: 0.2 }),
    part(cone(0.05, 0.32, 3), color, { y: 0.16 }),
    part(cone(0.05, 0.24, 3), color, { x: 0.07, y: 0.12, rz: -0.2 }),
  );

let cache = null;

export function scenery() {
  if (cache) return cache;
  const A = assets();
  cache = {
    // Bosque (los modelos de siempre)
    pine: solid(A.pine),
    tree: solid(A.tree),
    rock: solid(A.rock),
    tuft: flat(A.tuft),
    flowerRed: flat(A.flowers[0]),
    flowerYellow: flat(A.flowers[1]),
    flowerWhite: flat(A.flowers[2]),
    // Bosque oscuro
    darkPine: solid(pineShape(0x2b2019, 0x14392f, 0x1b4a3c)),
    deadTree: solid(deadTree()),
    mushroom: solid(
      model(
        part(cyl(0.09, 0.12, 0.35, 6), 0xd8cdb6, { y: 0.18 }),
        part(sph(0.3, 7, 5), 0x7b3f8c, { y: 0.38, sy: 0.55 }),
      ),
    ),
    glowShroom: glow(
      model(
        part(cyl(0.02, 0.03, 0.14, 5), 0x6fd6c4, { y: 0.07 }),
        part(sph(0.09, 6, 4), 0x8ff5df, { y: 0.15, sy: 0.6 }),
      ),
    ),
    darkTuft: flat(tuftShape(0x1f4a3a)),
    // Volcán
    blackRock: solid(
      model(
        part(ico(0.36), 0x2b2527, { y: 0.2 }),
        part(ico(0.2), 0x3a3033, { x: 0.3, y: 0.1 }),
      ),
    ),
    vent: solid(
      model(
        part(cone(0.45, 0.5, 7), 0x332a2a, { y: 0.25 }),
        part(cyl(0.12, 0.12, 0.08, 7), 0xff6a1f, { y: 0.48 }),
      ),
    ),
    volcano: solid(
      model(
        part(cyl(0.35, 1.5, 1.9, 8), 0x3b2c2a, { y: 0.95 }),
        part(cyl(0.3, 0.3, 0.12, 8), 0xff7a1a, { y: 1.9 }),
        part(box(0.12, 1.2, 0.08), 0xff5a14, { y: 1.25, z: 0.8, rx: -0.52 }),
      ),
    ),
    lava: glow(
      model(
        part(cyl(0.45, 0.45, 0.04, 9), 0xff5a14, { y: 0.02 }),
        part(cyl(0.24, 0.24, 0.05, 8), 0xffb21f, { x: 0.08, y: 0.035 }),
      ),
    ),
    ember: glow(part(oct(0.05), 0xffa13a, { y: 0.12 })),
    // Desierto
    cactus: solid(
      model(
        part(cyl(0.14, 0.16, 1, 7), 0x3f8a4a, { y: 0.5 }),
        part(cyl(0.08, 0.08, 0.3, 6), 0x3f8a4a, { x: 0.24, y: 0.5, rz: Math.PI / 2 }),
        part(cyl(0.08, 0.09, 0.36, 6), 0x4a9a55, { x: 0.38, y: 0.66 }),
        part(cyl(0.07, 0.07, 0.26, 6), 0x3f8a4a, { x: -0.22, y: 0.4, rz: Math.PI / 2 }),
        part(cyl(0.07, 0.08, 0.28, 6), 0x4a9a55, { x: -0.32, y: 0.52 }),
      ),
    ),
    dune: flat(model(part(sph(0.85, 9, 5), 0xdbbd7c, { y: -0.12, sy: 0.38 }))),
    sandRock: solid(
      model(
        part(cyl(0.22, 0.38, 0.5, 6), 0xb98a52, { y: 0.25 }),
        part(cyl(0.28, 0.2, 0.22, 6), 0xc99b62, { y: 0.6 }),
      ),
    ),
    bones: flat(
      model(
        part(cyl(0.035, 0.035, 0.5, 5), 0xeee6d2, { y: 0.05, rz: Math.PI / 2, ry: 0.5 }),
        part(cyl(0.03, 0.03, 0.36, 5), 0xeee6d2, { y: 0.05, rz: Math.PI / 2, ry: -0.8 }),
        part(sph(0.1, 6, 5), 0xf4eedc, { x: 0.28, y: 0.08 }),
      ),
    ),
    dryTuft: flat(tuftShape(0x9c7f3f)),
    // Ciudad
    house: solid(
      model(
        part(box(1.1, 0.75, 0.95), 0xd9c7a3, { y: 0.38 }),
        part(cone(0.92, 0.6, 4), 0xa8452f, { y: 1.05, ry: Math.PI / 4 }),
        part(box(0.24, 0.4, 0.04), 0x5b3a22, { y: 0.2, z: 0.49 }),
        part(box(0.2, 0.2, 0.04), 0x5f87a8, { x: 0.33, y: 0.46, z: 0.49 }),
        part(box(0.2, 0.2, 0.04), 0x5f87a8, { x: -0.33, y: 0.46, z: 0.49 }),
      ),
    ),
    tower: solid(
      model(
        part(cyl(0.45, 0.5, 1.9, 8), 0x9d9a94, { y: 0.95 }),
        part(cone(0.6, 0.8, 8), 0x3f5878, { y: 2.3 }),
        part(box(0.18, 0.3, 0.04), 0x2c333d, { y: 1.35, z: 0.47 }),
      ),
    ),
    lamp: solid(
      model(
        part(cyl(0.03, 0.05, 0.8, 5), 0x2e3238, { y: 0.4 }),
        part(box(0.17, 0.2, 0.17), 0xffd56a, { y: 0.88 }),
        part(cone(0.15, 0.12, 4), 0x2e3238, { y: 1.04, ry: Math.PI / 4 }),
      ),
    ),
    crate: solid(
      model(
        part(box(0.34, 0.34, 0.34), 0x9a6c3c, { y: 0.17 }),
        part(box(0.36, 0.06, 0.36), 0x6e4a26, { y: 0.17 }),
      ),
    ),
    // Glaciar
    snowPine: solid(pineShape(0x4d3b2c, 0x4f7d78, 0xeef6fb)),
    iceCrystal: solid(crystal(0x8fd3f2, 0xd8f4ff)),
    snowMound: flat(model(part(sph(0.55, 8, 5), 0xf2f8fc, { y: -0.05, sy: 0.5 }))),
    iceShard: flat(part(oct(0.12), 0xbfe9fb, { y: 0.1, sy: 1.8 })),
    // Pantano
    puddle: flat(
      model(
        part(cyl(0.6, 0.6, 0.03, 10), 0x3f5f4a, { y: 0.02 }),
        part(cyl(0.36, 0.36, 0.04, 9), 0x587a52, { x: 0.12, y: 0.025 }),
      ),
    ),
    reed: flat(
      model(
        part(cyl(0.015, 0.02, 0.55, 4), 0x7c8a3c, { y: 0.27 }),
        part(cyl(0.015, 0.02, 0.4, 4), 0x6c7a34, { x: 0.1, y: 0.2, rz: -0.15 }),
        part(cyl(0.045, 0.045, 0.14, 5), 0x6e4a26, { y: 0.55 }),
      ),
    ),
    lily: flat(
      model(
        part(cyl(0.2, 0.2, 0.03, 8), 0x5c9a46, { y: 0.03 }),
        part(sph(0.06, 6, 4), 0xf29ac1, { x: 0.05, y: 0.08 }),
      ),
    ),
    // Montaña
    peak: solid(
      model(
        part(cone(1.25, 2.1, 6), 0x7c746a, { y: 1.05 }),
        part(cone(0.5, 0.86, 6), 0xf4f7fa, { y: 1.68 }),
        part(cone(0.7, 1.1, 5), 0x6b645b, { x: 0.75, y: 0.55 }),
      ),
    ),
    pebble: flat(
      model(
        part(ico(0.09), 0x9a948a, { y: 0.05 }),
        part(ico(0.06), 0x827c73, { x: 0.14, y: 0.04 }),
      ),
    ),
    // Abismo
    obelisk: solid(
      model(
        part(cyl(0.16, 0.34, 1.6, 4), 0x2a2140, { y: 0.8 }),
        part(cone(0.23, 0.35, 4), 0x7d52c9, { y: 1.75 }),
        part(box(0.06, 0.8, 0.05), 0xc38bff, { y: 0.7, z: 0.2 }),
      ),
    ),
    voidCrystal: solid(crystal(0x8a4fd0, 0xd79bff)),
    rift: glow(
      model(
        part(box(0.75, 0.03, 0.09), 0xa45cff, { y: 0.03, ry: 0.4 }),
        part(box(0.4, 0.03, 0.07), 0xd9a6ff, { x: 0.2, y: 0.035, z: 0.12, ry: -0.6 }),
      ),
    ),
    spark: glow(part(oct(0.05), 0xc9a0ff, { y: 0.3 })),
  };
  return cache;
}
