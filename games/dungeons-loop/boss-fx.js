// Efectos de los poderes de los jefes. Un poder sin entrada en POWER_FX usa el común de su tipo.
// Cada efecto recibe { fx, boss: { x, y, z, h }, hero: { x, y, z }, ground, color }:
//   boss.y es el pecho y boss.h la altura; hero es su pecho; color, el de las partículas del jefe.

export const KIND_COLOR = { fisico: 0xff9a3c, magico: 0xa66bff, invocacion: 0x6fdc7a };

const LEAVES = [0xc8742c, 0xd99a3a, 0x7a8f45];

const dust = ({ fx, boss, ground, color }, n = 14) =>
  fx.burst(boss.x, ground + 0.1, boss.z, { n, color, speed: 3, size: 0.13, life: 0.6, g: 6 });

const chips = ({ fx, hero, color }, n = 18) =>
  fx.burst(hero.x, hero.y, hero.z, { n, color, speed: 3.6, size: 0.12, life: 0.5, g: 6 });

const leaves = ({ fx, boss, ground }, radius, n = 6) =>
  LEAVES.forEach((color) =>
    fx.rise(boss.x, ground + 0.1, boss.z, { n, color, radius, size: 0.13, life: 1.1, speed: 2.4 }),
  );

const howl = ({ fx, boss }, speed) =>
  fx.ring(boss.x, boss.h * 0.8, boss.z, { n: 26, color: KIND_COLOR.invocacion, speed, size: 0.1, life: 0.7 });

// { beats?: [[segundo del aviso, efecto], ...], impacto?: efecto, golpe?: efecto,
//   salida?: efecto del golpe con el que vuelve de estar bajo tierra }
export const POWER_FX = {
  embestida: {
    beats: [[0.12, (c) => dust(c, 6)], [0.35, (c) => dust(c, 6)]],
    impacto(c) {
      chips(c);
      c.fx.ring(c.hero.x, c.ground + 0.06, c.hero.z, { n: 20, color: 0xf2bd79, speed: 4.6, size: 0.11, life: 0.45 });
    },
  },
  pisoton: {
    impacto(c) {
      dust(c, 24);
      for (const speed of [4, 7.5]) {
        c.fx.ring(c.boss.x, c.ground + 0.08, c.boss.z, { n: 30, color: 0x5b5148, speed, size: 0.16, life: 0.6 });
      }
    },
  },
  alud: {
    beats: [[0.4, dust], [0.8, dust]],
    impacto: (c) => dust(c, 30),
  },
  tajo: { impacto: (c) => chips(c, 24) },
  talar: {
    impacto(c) {
      dust(c, 16);
      c.fx.ring(c.boss.x, c.ground + 0.08, c.boss.z, { n: 30, color: KIND_COLOR.magico, speed: 7, size: 0.14, life: 0.8 });
    },
  },
  tocones: {
    beats: [
      [0.95, ({ fx, boss }) => fx.burst(boss.x, boss.y, boss.z, { n: 16, color: 0xff7a1f, speed: 2.2, size: 0.1, life: 0.6, g: 0 })],
    ],
    impacto: ({ fx, boss }) =>
      fx.burst(boss.x, boss.y, boss.z, { n: 26, color: 0xffb040, speed: 4, size: 0.12, life: 0.6, g: 3 }),
  },
  colmillo: {
    impacto(c) {
      c.fx.shoot({ x: c.boss.x, y: c.boss.h * 1.2, z: c.boss.z }, c.hero, { dur: 0.12, arc: 0 });
      chips({ ...c, color: 0xfff0d0 }, 12);
    },
  },
  aullido: {
    beats: [[0.35, (c) => howl(c, 3)], [0.6, (c) => howl(c, 5)]],
    impacto: (c) => howl(c, 8),
  },
  corazon_bosque: {
    beats: [0, 0.3, 0.6, 0.9].map((t, i) => [t, (c) => leaves(c, 2 - i * 0.4, 4)]),
    impacto(c) {
      leaves(c, 1.4, 12);
      c.fx.ring(c.boss.x, c.boss.y, c.boss.z, { n: 30, color: 0x9be06a, speed: 6, size: 0.14, life: 0.8 });
    },
  },
};

const SPORES = 0xb9d65a;
const BONE = 0xe6e0cc;

// Bucle 2
Object.assign(POWER_FX, {
  aguja: { impacto: (c) => chips(c, 22) },
  hilo: {
    impacto(c) {
      const { fx, boss, hero } = c;
      fx.stream(boss, hero, { n: 26, color: 0xf4f0ff, size: 0.08 });
      fx.ring(hero.x, hero.y, hero.z, { n: 20, color: 0xf4f0ff, speed: 1.2, size: 0.09, life: 0.9 });
    },
  },
  crias: { beats: [[0.5, (c) => dust(c, 6)], [0.9, (c) => dust(c, 10)]], impacto: (c) => dust(c, 24) },
  disparo: {
    beats: [[0.3, ({ fx, hero }) => fx.ring(hero.x, hero.y, hero.z, { n: 12, color: BONE, speed: 0.8, size: 0.07, life: 0.4 })]],
    impacto(c) {
      c.fx.shoot(c.boss, c.hero, { dur: 0.1, arc: 0 });
      chips({ ...c, color: BONE }, 16);
    },
  },
  cuerno: { beats: [[0.35, (c) => howl(c, 3)]], impacto: (c) => howl(c, 8) },
  jauria: { beats: [[0.8, (c) => dust({ ...c, color: BONE }, 12)]], impacto: (c) => dust({ ...c, color: BONE }, 28) },
  sombrero: { impacto: (c) => (chips(c, 20), dust(c, 14)) },
  esporas: {
    impacto({ fx, boss, hero }) {
      for (const speed of [3, 5.5]) fx.ring(boss.x, boss.y, boss.z, { n: 28, color: SPORES, speed, size: 0.13, life: 0.9 });
      fx.burst(hero.x, hero.y, hero.z, { n: 14, color: SPORES, speed: 1.4, size: 0.1, life: 0.9, g: 0 });
    },
  },
  red_vida: { beats: [[0.4, (c) => dust(c, 10)], [0.8, (c) => dust(c, 10)]], impacto: (c) => howl(c, 6) },
});

const EMBER = 0xff8a2a;
const HOT = 0xffc36c;
const sparks = ({ fx, hero }, n = 12) =>
  fx.burst(hero.x, hero.y, hero.z, { n, color: HOT, speed: 4, size: 0.08, life: 0.4, g: 8 });
const glow = ({ fx, boss }, n = 12) =>
  fx.burst(boss.x, boss.y, boss.z, { n, color: EMBER, speed: 2, size: 0.1, life: 0.6, g: -1 });
const lava = (c, k) => {
  const { fx, boss, hero, ground } = c;
  const at = (t) => ({ x: boss.x + (hero.x - boss.x) * t, y: ground + 0.1, z: boss.z + (hero.z - boss.z) * t });
  for (const t of [0.4, 0.7, 1]) {
    const p = at(t);
    fx.burst(p.x, p.y, p.z, { n: 6 + 2 * k, color: t === 1 ? HOT : EMBER, speed: 2, size: 0.15, life: 0.6, g: 5 });
  }
};

// Bucle 3. `golpe`: en cada golpe escalonado posterior al impacto
Object.assign(POWER_FX, {
  llavazo: {
    beats: [0.15, 0.35].map((t) => [t, ({ fx, boss, ground }) => fx.burst(boss.x, ground + 0.1, boss.z, { n: 8, color: HOT, speed: 2.4, size: 0.07, life: 0.4, g: 8 })]),
    impacto: (c) => (chips(c, 16), sparks(c, 14)),
  },
  puerta: {
    beats: [[0.4, glow]],
    impacto(c) {
      for (const color of [EMBER, HOT]) c.fx.stream(c.boss, c.hero, { n: 22, color, size: 0.14, life: 0.45 });
      sparks(c, 16);
    },
  },
  cerrojo: {
    beats: [[0.5, glow], [0.9, glow]],
    impacto(c) {
      glow(c, 26);
      c.fx.ring(c.boss.x, c.boss.y, c.boss.z, { n: 30, color: EMBER, speed: 4, size: 0.14, life: 0.7 });
    },
  },
  tenaza: { impacto: (c) => (chips(c, 14), sparks(c, 16)) },
  arma_roja: {
    impacto(c) {
      c.fx.stream(c.boss, c.hero, { n: 18, color: EMBER, size: 0.1 });
      c.fx.ring(c.hero.x, c.hero.y, c.hero.z, { n: 18, color: HOT, speed: 1.4, size: 0.09, life: 0.8 });
    },
  },
  colada: { beats: [[0.6, glow], [0.95, glow]], impacto: (c) => lava(c, 1), golpe: (c) => lava(c, 2) },
  martillos: { impacto: (c) => sparks(c, 12), golpe: (c) => sparks(c, 12) },
  reforjar: { beats: [[0.35, glow]], impacto: (c) => (glow(c, 24), howl(c, 4)) },
  armas: { beats: [[0.7, (c) => glow(c, 16)]], impacto: (c) => (glow(c, 26), howl(c, 6)) },
});

const SALT = 0xf4f1ea;
const SAND = 0xe0c48a;
const WATER = 0x58c8ff;
const LIGHT = 0xcfeaf2;
const sand = (c, n = 20) => dust({ ...c, color: SAND }, n);

// Bucle 4
Object.assign(POWER_FX, {
  puno: { beats: [[0.4, (c) => dust({ ...c, color: SALT }, 8)]], impacto: (c) => (chips({ ...c, color: SALT }, 24), dust(c, 10)) },
  polvo: {
    beats: [[0.45, ({ fx, boss }) => fx.burst(boss.x, boss.y, boss.z, { n: 8, color: SALT, speed: 1, size: 0.08, life: 0.5, g: 5 })]],
    impacto({ fx, boss, hero }) {
      fx.stream(boss, hero, { n: 30, color: SALT, size: 0.12, life: 0.5 });
      fx.ring(hero.x, hero.y, hero.z, { n: 22, color: SALT, speed: 1.8, size: 0.12, life: 1 });
    },
  },
  recristalizar: {
    impacto: ({ fx, boss }) => fx.ring(boss.x, boss.y, boss.z, { n: 30, color: 0x4fc3e8, speed: 4, size: 0.14, life: 0.7 }),
  },
  palada: {
    beats: [[0.36, (c) => sand(c, 8)]],
    impacto(c) {
      const from = { ...c.boss, y: c.ground + 0.2 };
      c.fx.stream(from, { ...c.hero, y: c.hero.y + 1 }, { n: 30, color: SAND, size: 0.13, life: 0.5 });
      chips({ ...c, color: SAND }, 18);
    },
  },
  bajo_arena: { beats: [[0.35, (c) => sand(c, 10)], [0.6, (c) => sand(c, 16)]], impacto: (c) => sand(c, 26), salida: (c) => (sand(c, 34), chips({ ...c, color: SAND }, 14)) },
  tumbas: { beats: [[0.55, (c) => sand(c, 18)]], impacto: (c) => sand(c, 34) },
  rayo: {
    beats: [[0.4, ({ fx, boss }) => fx.ring(boss.x, boss.h, boss.z, { n: 12, color: LIGHT, speed: 0.9, size: 0.08, life: 0.4 })]],
    impacto(c) {
      c.fx.stream(c.boss, c.hero, { n: 40, color: LIGHT, size: 0.09, life: 0.16 });
      chips({ ...c, color: LIGHT }, 16);
    },
  },
  sed: {
    beats: [[0.4, ({ fx, hero }) => fx.ring(hero.x, hero.y, hero.z, { n: 12, color: WATER, speed: 0.8, size: 0.08, life: 0.4 })]],
    impacto: ({ fx, boss, hero }) => fx.stream(hero, boss, { n: 28, color: WATER, size: 0.1, life: 0.7 }),
  },
  reflejos: {
    beats: [[0.6, ({ fx, boss }) => fx.ring(boss.x, boss.y, boss.z, { n: 16, color: LIGHT, speed: 2, size: 0.1, life: 0.5 })]],
    impacto({ fx, boss }) {
      for (const speed of [4, 7]) fx.ring(boss.x, boss.y, boss.z, { n: 28, color: LIGHT, speed, size: 0.12, life: 0.7 });
    },
  },
});

// Común de cada tipo
export const KIND_FX = {
  fisico: { impacto: chips },
  magico: {
    impacto: ({ fx, hero }) =>
      fx.burst(hero.x, hero.y, hero.z, { n: 18, color: KIND_COLOR.magico, speed: 3, size: 0.12, life: 0.6, g: 0 }),
  },
  invocacion: { impacto: (c) => howl(c, 6) },
};
