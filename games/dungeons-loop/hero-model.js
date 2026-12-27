// Héroe principal: el Caballero de Acero diseñado en el laboratorio (game/assets/rigs/caballero_de_acero.json).
// Se reescala a la altura del guerrero anterior para que la barra de vida, los efectos y el encuadre no cambien.
import * as THREE from './lib/three/three.module.js';
import { buildRigModel } from './rig/rig-model.js';
import HERO_RIG from './assets/rigs/caballero_de_acero.json' with { type: 'json' };

export { HERO_RIG };
export const HERO_HEIGHT = 1.3; // altura del modelo en unidades de personaje (como el guerrero anterior)
export const HERO_ATTACK_TIME = 0.45; // s que dura el tajo en pantalla (el clip se comprime si es más largo)

export function createHeroRigModel(mat) {
  const rig = buildRigModel(HERO_RIG, mat);
  const root = new THREE.Group();
  rig.root.scale.setScalar(HERO_HEIGHT / rig.height);
  root.add(rig.root);
  const durAtaque = rig.duracion('atacar');
  return {
    root,
    rig,
    height: HERO_HEIGHT,
    walkDur: rig.duracion('andar') || 0.8,
    deathDur: rig.duracion('morir'),
    // ritmo al que se reproduce `atacar` para que dure HERO_ATTACK_TIME como máximo
    attackRate: durAtaque > HERO_ATTACK_TIME ? durAtaque / HERO_ATTACK_TIME : 1,
    attackTime: Math.min(durAtaque, HERO_ATTACK_TIME),
    setPose: (nombre, t, bucle) => rig.setPose(nombre, t, bucle),
    dispose: () => rig.dispose(),
  };
}
