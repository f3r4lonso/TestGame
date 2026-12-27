// Niebla de guerra de los bucles bloqueados: negro cerrado con un borde irregular y difuminado.
// Es una máscara sobre el mundo (en bloques) que oscurece cada punto según su posición, así
// árboles y montañas se apagan con su suelo y nada asoma por encima.
import * as THREE from './lib/three/three.module.js';
import { generateWorld, mapOrigin } from './sim/world.js';
import { WORLD_MAP } from './sim/data.js';

const { width, height, border } = WORLD_MAP;
export const WORLD_BLOCKS = { x: 3 * (width + 2 * border), y: 3 * (height + 2 * border) };

const TEXELS = 4; // muestras de la máscara por bloque
const CLEAR = 2; // bloques despejados alrededor de un mapa abierto (su marco)
const DARK = 5.5; // a esta distancia ya es negro
const RAGGED = 1.6; // cuánto se recorta el borde, en bloques

// Retirada de la niebla al vencer a un Guardián por primera vez: un frente irregular que entra
// por el camino de enlace y llega al fondo del bucle nuevo
export const REVEAL_SECONDS = 1;
const FRONT = 0.25; // anchura del frente, como fracción del recorrido
const FRONT_NOISE = 0.07;

// Un bucle entra en la partida cuando está disponible
export const isLoopLocked = (state, index) => !state.loops[index];

// Ruido de valor determinista en [-1, 1]
function noise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const hash = (a, b) => {
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const fx = ease(x - ix);
  const top = mix(hash(ix, iy), hash(ix + 1, iy), fx);
  const bottom = mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx);
  return mix(top, bottom, ease(y - iy)) * 2 - 1;
}

// Rectángulos (en bloques del mundo) de los mapas abiertos
export function openRects(state) {
  return generateWorld()
    .loops.filter((_, i) => !isLoopLocked(state, i))
    .map((loop) => {
      const { x, y } = mapOrigin(loop);
      return { x0: x, y0: y, x1: x + width, y1: y + height };
    });
}

// Distancia (en bloques) del punto al mapa abierto más cercano
function openDistance(x, y, rects) {
  let d = Infinity;
  for (const r of rects) {
    const dx = Math.max(r.x0 - x, 0, x - r.x1);
    const dy = Math.max(r.y0 - y, 0, y - r.y1);
    d = Math.min(d, Math.hypot(dx, dy));
  }
  return d;
}

// Negro seguro: la niebla es 0 en todo el círculo de radio `margin` (bloques), sea cual sea el
// ruido del borde. Lo que cae ahí no hace falta dibujarlo. El margen de 2 cubre el filtrado de la
// máscara (≈0,35), la montaña más grande del marco (≈1,25 de radio) y su sombra.
export function isDark(x, y, rects, margin = 2) {
  return openDistance(x, y, rects) >= DARK + RAGGED + margin;
}

// 1 = a la vista, 0 = negro. `x`, `y` en bloques del mundo.
export function visibility(x, y, rects) {
  const d = openDistance(x, y, rects);
  if (d === 0) return 1; // el mapa abierto nunca se oscurece
  if (d >= DARK + RAGGED) return 0; // ahí el ruido ya no cambia nada
  const wobble = noise(x * 0.55, y * 0.55) * 0.7 + noise(x * 1.7, y * 1.7) * 0.3;
  const t = (d + wobble * RAGGED * Math.min(1, d) - CLEAR) / (DARK - CLEAR);
  const k = Math.min(1, Math.max(0, t));
  return 1 - k * k * (3 - 2 * k);
}

// Punto del mundo por el que se entra al bucle `index` y distancia hasta su esquina más lejana
export function entranceOf(index) {
  const c = generateWorld().links[index - 1].cells.at(-1);
  const x = c.x + 0.5;
  const y = c.y + 0.5;
  const o = mapOrigin(generateWorld().loops[index]);
  const span = (p, a, size) => Math.max(Math.abs(p - a + DARK), Math.abs(a + size + DARK - p));
  return { x, y, reach: Math.hypot(span(x, o.x, width), span(y, o.y, height)) };
}

// Cuánto se ha retirado la niebla de un punto (0..1) con avance `k` (0..1)
export function revealAt(x, y, entrance, k) {
  const d = Math.hypot(x - entrance.x, y - entrance.y) / entrance.reach + noise(x * 0.55, y * 0.55) * FRONT_NOISE;
  const front = k * (1 + FRONT + 2 * FRONT_NOISE) - FRONT_NOISE;
  const t = Math.min(1, Math.max(0, (front - d) / FRONT));
  return t * t * (3 - 2 * t);
}

// `unit`: lo que mide un bloque en la escena que se va a cubrir
export function createFog(unit) {
  const w = WORLD_BLOCKS.x * TEXELS;
  const h = WORLD_BLOCKS.y * TEXELS;
  const data = new Uint8Array(w * h);
  const mask = new THREE.DataTexture(data, w, h, THREE.RedFormat);
  mask.magFilter = mask.minFilter = THREE.LinearFilter;
  const uniforms = {
    fogMask: { value: mask },
    fogOrigin: { value: new THREE.Vector2() },
    fogSize: { value: new THREE.Vector2(WORLD_BLOCKS.x * unit, WORLD_BLOCKS.y * unit) },
  };
  const patched = new WeakSet();
  let reveal = null; // { k, entrance, texels: [{ i, x, y, from, to }] }

  function patch(material) {
    if (patched.has(material)) return;
    patched.add(material);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec2 fogOrigin;\nuniform vec2 fogSize;\nvarying vec2 vFogMask;',
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
vec4 fogPoint = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fogPoint = instanceMatrix * fogPoint;
#endif
vFogMask = ((modelMatrix * fogPoint).xz - fogOrigin) / fogSize;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D fogMask;\nvarying vec2 vFogMask;',
        )
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\ngl_FragColor.rgb *= texture2D(fogMask, vFogMask).r;',
        );
    };
    material.customProgramCacheKey = () => 'niebla';
    material.needsUpdate = true;
  }

  function paint() {
    for (const { i, x, y, from, to } of reveal.texels) {
      data[i] = Math.round(from + (to - from) * revealAt(x, y, reveal.entrance, reveal.k));
    }
    mask.needsUpdate = true;
  }

  return {
    // Recalcula la máscara. (originX, originZ): punto de la escena del bloque (0, 0) del mundo
    update(state, originX, originZ) {
      reveal = null;
      const rects = openRects(state);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          data[j * w + i] = Math.round(
            255 * visibility((i + 0.5) / TEXELS, (j + 0.5) / TEXELS, rects),
          );
        }
      }
      mask.needsUpdate = true;
      uniforms.fogOrigin.value.set(originX, originZ);
    },
    // Como `update`, pero el bucle `index` empieza tapado: `advance` lo va descubriendo
    reveal(state, index, originX, originZ) {
      this.update(state, originX, originZ);
      const rects = openRects({ loops: state.loops.map((l, i) => (i === index ? null : l)) });
      const { x: left, y: top } = mapOrigin(generateWorld().loops[index]);
      const pad = Math.ceil(DARK + RAGGED);
      const texels = [];
      for (let j = Math.max(0, (top - pad) * TEXELS); j < Math.min(h, (top + height + pad) * TEXELS); j++) {
        for (let i = Math.max(0, (left - pad) * TEXELS); i < Math.min(w, (left + width + pad) * TEXELS); i++) {
          const x = (i + 0.5) / TEXELS;
          const y = (j + 0.5) / TEXELS;
          const to = data[j * w + i];
          const from = Math.round(255 * visibility(x, y, rects));
          if (from !== to) texels.push({ i: j * w + i, x, y, from, to });
        }
      }
      reveal = { k: 0, entrance: entranceOf(index), texels };
      paint();
    },
    // Avanza la retirada; true mientras siga en marcha
    advance(dt) {
      if (!reveal) return false;
      reveal.k = Math.min(1, reveal.k + dt / REVEAL_SECONDS);
      paint();
      if (reveal.k >= 1) reveal = null;
      return !!reveal;
    },
    finish() {
      this.advance(REVEAL_SECONDS);
    },
    revealing: () => !!reveal,
    // Valor de la máscara (0..1) en un punto, en bloques del mundo
    at: (x, y) => data[Math.floor(y * TEXELS) * w + Math.floor(x * TEXELS)] / 255,
    apply(root) {
      root.traverse((node) => {
        if (node.material) patch(node.material);
      });
    },
    dispose: () => mask.dispose(),
  };
}
