// Aspecto de las criaturas del camino: modelos del laboratorio. Solo cambia el dibujo; las reglas
// de cada tipo siguen en sim/data.js. Los modelos clásicos (creatures.js) quedan de reserva.
import { buildRigModel } from './rig/rig-model.js';
import { createLootGem } from './creatures.js';
import aranita from './assets/rigs/aranita.json' with { type: 'json' };
import tomo from './assets/rigs/tomo.json' with { type: 'json' };
import caballeroEsqueleto from './assets/rigs/caballero_esqueleto.json' with { type: 'json' };
import armadura from './assets/rigs/armadura.json' with { type: 'json' };
import espirituArena from './assets/rigs/espiritu_arena.json' with { type: 'json' };
import loboHojas from './assets/rigs/lobo_hojas.json' with { type: 'json' };
import coagulos from './assets/rigs/coagulos.json' with { type: 'json' };
import volador from './assets/rigs/volador.json' with { type: 'json' };
import anfibio from './assets/rigs/anfibio.json' with { type: 'json' };
import cazadora from './assets/rigs/cazadora.json' with { type: 'json' };
import orco from './assets/rigs/orco.json' with { type: 'json' };
import golem from './assets/rigs/golem.json' with { type: 'json' };
import tirador from './assets/rigs/tirador.json' with { type: 'json' };
import troll from './assets/rigs/troll.json' with { type: 'json' };
import conjurador from './assets/rigs/conjurador.json' with { type: 'json' };
import bruja from './assets/rigs/bruja.json' with { type: 'json' };
import hechicero from './assets/rigs/hechicero.json' with { type: 'json' };

// h: alto en la partida; contact: segundo del clip `atacar` en que golpea; color: sus partículas
const LOOK = {
  aranita: { rig: aranita, h: 0.72, contact: 0.3, color: 0x55466a },
  tomo: { rig: tomo, h: 1.05, contact: 0.66, color: 0x6b4a2e },
  caballeroEsqueleto: { rig: caballeroEsqueleto, h: 1.35, contact: 0.44, color: 0xe6e0cc },
  armadura: { rig: armadura, h: 1.4, contact: 1, color: 0x5a6068 },
  espirituArena: { rig: espirituArena, h: 1.35, contact: 0.44, color: 0xd9a860 },
  loboHojas: { rig: loboHojas, h: 1, contact: 0.3, color: 0xc8742c },
  coagulos: { rig: coagulos, h: 0.85, contact: 0.55, color: 0xa02a24 },
  volador: { rig: volador, h: 0.75, contact: 0.44, color: 0x3f4650 },
  anfibio: { rig: anfibio, h: 1.15, contact: 0.44, color: 0x7fa04a },
  cazadora: { rig: cazadora, h: 1.4, contact: 0.5, color: 0x5f8088 },
  orco: { rig: orco, h: 1.35, contact: 0.58, color: 0x6f9a38 },
  golem: { rig: golem, h: 1.45, contact: 0.55, color: 0xc0562a },
  tirador: { rig: tirador, h: 1.3, contact: 0.75, color: 0x8a7a3a },
  troll: { rig: troll, h: 1.2, contact: 0.54, color: 0x2f7fa8 },
  conjurador: { rig: conjurador, h: 1.45, contact: 0.5, color: 0x9a2434 },
  bruja: { rig: bruja, h: 1.25, contact: 0.55, color: 0xa8803a },
  hechicero: { rig: hechicero, h: 1.45, contact: 0.55, color: 0x4a6078 },
};

// Aspecto de cada tipo según el bucle: [bucles 1, 4 y 7; bucles 2, 5 y 8; bucles 3, 6 y 9]
export const CREATURE_LOOKS = {
  arana: [LOOK.aranita, LOOK.aranita, LOOK.tomo],
  esqueleto: [LOOK.caballeroEsqueleto, LOOK.armadura, LOOK.espirituArena],
  lobo: [LOOK.loboHojas, LOOK.coagulos, LOOK.volador],
  sapo: [LOOK.anfibio, LOOK.cazadora, LOOK.anfibio],
  bandido: [LOOK.orco, LOOK.golem, LOOK.orco],
  arquero: [LOOK.tirador, LOOK.troll, LOOK.tirador],
  cultista: [LOOK.conjurador, LOOK.bruja, LOOK.hechicero],
};
export const creatureLook = (kind, loopIndex) => {
  const looks = CREATURE_LOOKS[kind];
  return looks?.[loopIndex % looks.length];
};

export function createCreatureRig(kind, look, mat) {
  const model = buildRigModel(look.rig, mat, { compartir: true });
  const size = look.h / model.height;
  if (kind === 'bandido') {
    model.gem = createLootGem();
    model.gem.position.y = model.gemY = model.height + 0.2 / size;
    model.gem.scale.setScalar(1 / size);
    model.root.add(model.gem);
  }
  return { ...model, look, size };
}

// Instante del clip `atacar`, o null si toca reposo. El contacto cae justo cuando la simulación
// golpea (cd = 0) y el clip se acelera si no cabe entre dos golpes.
// cd: s hasta su próximo golpe; period: s entre golpes; swung: ya golpeó en esta pelea;
// heal: s desde su última cura (solo el cultista), que usa el mismo gesto entre golpe y golpe
export function attackPose({ cd, period, swung, heal = Infinity }, contact, duration) {
  const rate = Math.max(1, duration / period);
  const before = contact - Math.max(0, cd) * rate;
  if (before >= 0) return before;
  const after = contact + (period - cd) * rate;
  if (swung && after < duration) return after;
  return heal < duration ? Math.max(0, heal) : null;
}
