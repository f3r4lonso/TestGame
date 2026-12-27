// Aspecto de los jefes y de sus invocaciones: el rig del laboratorio y cómo se coloca. Un jefe
// nuevo es una entrada aquí (y su perfil en sim/boss-data.js).
import carnero from './assets/rigs/carnero_granito.json' with { type: 'json' };
import lenador from './assets/rigs/lenador_hueco.json' with { type: 'json' };
import bruma from './assets/rigs/bruma.json' with { type: 'json' };
import cabrito from './assets/rigs/cabrito.json' with { type: 'json' };
import tocon from './assets/rigs/tocon.json' with { type: 'json' };
import loboHojas from './assets/rigs/lobo_hojas.json' with { type: 'json' };
import tejedora from './assets/rigs/tejedora_anciana.json' with { type: 'json' };
import montero from './assets/rigs/montero_palido.json' with { type: 'json' };
import micelio from './assets/rigs/rey_micelio.json' with { type: 'json' };
import aranita from './assets/rigs/aranita.json' with { type: 'json' };
import bestia from './assets/rigs/bestia_hueso.json' with { type: 'json' };
import seta from './assets/rigs/seta_viva.json' with { type: 'json' };
import portero from './assets/rigs/portero_brasas.json' with { type: 'json' };
import fundidor from './assets/rigs/fundidor.json' with { type: 'json' };
import forjadora from './assets/rigs/forjadora_cautiva.json' with { type: 'json' };
import armaViva from './assets/rigs/arma_viva.json' with { type: 'json' };
import coloso from './assets/rigs/coloso_sal.json' with { type: 'json' };
import sepulturero from './assets/rigs/sepulturero_dunas.json' with { type: 'json' };
import reina from './assets/rigs/reina_espejismo.json' with { type: 'json' };
import momia from './assets/rigs/momia.json' with { type: 'json' };

// size: escala; gap: distancia al héroe en unidades del modelo; barW: ancho de la barra de vida;
// color: el de sus partículas; shadow: false la quita (solo la Reina de verdad proyecta sombra)
export const BOSS_LOOKS = {
  carnero: { rig: carnero, size: 2.35, gap: 1.18, barW: 1.3, color: 0x9ca6a4 },
  lenador: { rig: lenador, size: 1.9, gap: 1.15, barW: 1.4, color: 0x8c6a48 },
  bruma: { rig: bruma, size: 1.8, gap: 1.4, barW: 1.4, color: 0xd99a3a },
  // Bucle 2
  tejedora: { rig: tejedora, size: 1.9, gap: 1.3, barW: 1.3, color: 0x6a5a78 },
  montero: { rig: montero, size: 1.8, gap: 1.5, barW: 1.4, color: 0xcfd6d2 },
  micelio: { rig: micelio, size: 1.9, gap: 1.5, barW: 1.4, color: 0xb06a8c },
  // Bucle 3
  portero: { rig: portero, size: 1.75, gap: 1.35, barW: 1.3, color: 0xa8623a },
  fundidor: { rig: fundidor, size: 1.65, gap: 1.75, barW: 1.4, color: 0xff8a2a },
  forjadora: { rig: forjadora, size: 1.8, gap: 1.4, barW: 1.4, color: 0xc47a4c },
  // Bucle 4
  coloso: { rig: coloso, size: 1.65, gap: 1.6, barW: 1.4, color: 0xf4f1ea },
  sepulturero: { rig: sepulturero, size: 1.75, gap: 1.45, barW: 1.4, color: 0xe0c48a },
  reina: { rig: reina, size: 1.7, gap: 1.6, barW: 1.4, color: 0x9fe0f0 },
};

export const ADD_LOOKS = {
  cabrito: { rig: cabrito, size: 1.5, barW: 0.6, color: 0x777e81 },
  tocon: { rig: tocon, size: 1.5, barW: 0.6, color: 0x6b4d35 },
  lobo_hojas: { rig: loboHojas, size: 1.6, barW: 0.6, color: 0xc8742c },
  aranita: { rig: aranita, size: 1.6, barW: 0.6, color: 0x4a3f58 },
  bestia: { rig: bestia, size: 1.5, barW: 0.6, color: 0xe6e0cc },
  seta: { rig: seta, size: 1.5, barW: 0.6, color: 0xb06a8c },
  arma_viva: { rig: armaViva, size: 1.4, barW: 0.6, color: 0xff7a1f },
  momia: { rig: momia, size: 1.4, barW: 0.6, color: 0xe0c48a },
  reflejo: { rig: reina, size: 1.35, barW: 0.6, color: 0x9fe0f0, shadow: false },
};
