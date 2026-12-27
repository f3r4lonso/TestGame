// Mundo 3D de Senda Eterna: lee el estado de la simulación (nunca lo modifica) y lo dibuja.
// La simulación trabaja en BLOQUES de 2 × 2 casillas; aquí 1 unidad del mundo = 1 casilla, así
// que el mapa mide 50 × 32 y un bloque (bx, by) ocupa [2bx, 2bx+2) × [2by, 2by+2).
import * as THREE from './lib/three/three.module.js';
import { followDistance, groundPan, clampTarget } from './framing.js';
import { heroWorldPos } from './sim/index.js';
import {
  assets,
  createSpiderModel,
  createSkeletonModel,
  vertexMaterial,
  mulberry32,
  merge as mergeGeos,
  part,
  cyl,
  box,
} from './models.js';
import { CREATURE_MODELS, CREATURE_INFO, CREATURE_COLOR } from './creatures.js';
import { CREATURE_LOOKS, creatureLook, createCreatureRig, attackPose } from './creature-looks.js';
import { createGuardianModel } from './guardian-model.js';
import { createBossView } from './boss-view.js';
import { createHeroRigModel } from './hero-model.js';
import {
  crossedContact,
  GUARD_CONTACT,
  GUARD_DUEL_GAP,
  GUARD_RECOVERY,
  guardianPlayback,
  poseGuardian,
  poseGuardianFall,
} from './guardian-motion.js';
import { TILE_BUILDERS, ROTATES, tileFx } from './tiles.js';
import { createFx, glowTexture } from './fx.js';
import {
  BLOCK,
  blockCenter,
  blockTiles,
  worldToBlock,
  creatureSlots,
  tileVariant,
  mountainGroupSizes,
  roundDisplay,
} from './layout.js';
import { loopOf } from './sim/loop.js';
import { guardianBlock } from './sim/link.js';
import { WORLD_MAP, GUARDIAN, TICK_SECONDS, CREATURE_VALUES } from './sim/data.js';
import { duelFoe } from './sim/stats.js';
import { createOverview } from './overview.js';
import { createCityView } from './city-view.js';
import { createFog, isLoopLocked, openRects, isDark } from './fog.js';
import { generateWorld, mapOrigin } from './sim/world.js';
import { THEMES } from './themes.js';
import { scenery } from './scenery.js';

const PAD = 4; // casillas decorativas alrededor del mapa
const PATH_TOP = 0.17;
const FOV = 35;
const TILT = 55;
const FOG_COLOR = 0xa9c7b8;
const HERO_K = 1.2; // el guerrero se dibuja 1,2 veces mayor
const CREATURE_K = 0.95;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeOutBack = (t) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
function wrapPI(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function approachAngle(cur, target, rate, dt) {
  return cur + wrapPI(target - cur) * (1 - Math.exp(-rate * dt));
}
const fmtNum = (v) => String(roundDisplay(v)).replace('.', ',');

// Color del suelo bajo una carta de paisaje (clave `carta` o `carta:variante`)
const GROUND_TINT = {
  pradera: 0x7fc455,
  'pradera:vergel': 0x8cd25c,
  roca: 0x7d847e,
  montana: 0x7c7a72,
  bosque: 0x2f5a31,
  'bosque:podrido': 0x3a3a2a,
  lago: 0x5f8d6a,
  desierto: 0xcdb273,
  dunas: 0xe0b669,
  ruinas: 0x6f6c5e,
  arrabal: 0x937e61,
  santuario: 0x8aa06a,
  zarzal: 0x5d5a3a,
  rio: 0x6f8a6a,
  seto: 0x5f8a4a,
  jardin: 0x7a8a5a,
  tridente: 0x7d847e,
  rueda: 0x7d847e,
  corazon: 0x8a8a7a,
  arnes: 0x8a7a5e,
  cofre: 0x8a7a5e,
};
// Losa del camino bajo una carta de camino: [base, tapa]
const PATH_TINT = {
  nido: [0x6a6670, 0x7b7784],
  cementerio: [0x4b4757, 0x5d586b],
  'cementerio:necropolis': [0x3a3050, 0x4d4268],
  guarida: [0x5a4a3a, 0x6e5c48],
  pantano: [0x3d4a2a, 0x4f5e36],
  campamento: [0x6b5a3a, 0x7e6c48],
  cripta: [0x44434d, 0x575662],
  altar: [0x2a2236, 0x3b3048],
  'altar:necropolis': [0x2a1f44, 0x3f2f5e],
  hoguera2: [0x5e4a34, 0x72593c],
  caserio: [0x7a6a4e, 0x8e7c5c],
  arboleda: [0x4e5a3a, 0x5e6c46],
  trigal: [0x8a7440, 0x9e874c],
  losa: [0x6e7078, 0x80828a],
};
// Color de las partículas de combo al formarse una variante
const VARIANT_SPARK = {
  cordillera: 0xf4f7fa,
  vergel: 0xf29ac1,
  podrido: 0x9be06a,
  pradera: 0xf6d34a,
  necropolis: 0xb36bff,
  montana: 0xf4f7fa,
};

export function createRenderer({ canvas, fxEl, labelsEl, reducedMotion = false }) {
  const overview = createOverview({ labelsEl, reducedMotion });
  let overviewOn = false;
  let city = null; // vista de la ciudad (se crea al abrirla)
  let cityOn = false;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.Fog(FOG_COLOR, 60, 160);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 600);

  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const hemi = new THREE.HemisphereLight(0xfff0d6, 0x4b6a4a, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffefd0, 2.1);
  sun.castShadow = true;
  const sm = coarse ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera; // zona con sombras alrededor del punto mirado
  sc.left = -34;
  sc.right = 34;
  sc.top = 26;
  sc.bottom = -26;
  sc.near = 5;
  sc.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const world = new THREE.Group();
  const tilesGroup = new THREE.Group();
  const creaturesGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(world, tilesGroup, creaturesGroup, fxGroup);
  const fx = createFx({ scene, reducedMotion });

  // ---- Materiales compartidos ----
  const matGround = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const matDecor = vertexMaterial();
  const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const worldLoops = generateWorld().loops;
  let mapsBuilt = 0;
  const fogOfWar = createFog(BLOCK);
  let lockedIds = [];
  const matTile = vertexMaterial();
  // Losetas anuladas por un jefe («Talar el paisaje»): en gris mientras dure
  const matMuted = vertexMaterial();
  matMuted.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
gl_FragColor.rgb = vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15))) * 0.8;`,
    );
  };
  matMuted.customProgramCacheKey = () => 'anulada';
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  const pebbleGeo = new THREE.IcosahedronGeometry(0.06, 0);
  const matPebble = new THREE.MeshLambertMaterial({ color: 0x9a948a, flatShading: true });
  const glowTex = glowTexture();

  // ---- Estado interno ----
  let state = null;
  let layout = { w: 1, h: 1, padTop: 0, padBottom: 0 };
  let charScale = 1;
  let T = 0;
  let GW = 1;
  let groundTops = [];
  let groundCols = [];
  let groundMesh = null;
  let pathBase = null;
  let pathCap = null;
  let pathCols = []; // [pathIndex] -> [base, cap] originales
  let pathTileIdx = []; // [pathIndex] -> índices de instancia (4)
  let fire = null;
  let heroEnt = null;
  let guardEnt = null; // Guardián del paso (solo en un enlace hacia delante)
  const creatures = new Map();
  const entOf = (id) =>
    id === 'guardian' ? guardEnt : (creatures.get(id) ?? bossView.entity(id));
  const tileEnts = new Map();
  const dyingTiles = [];
  const rings = [];
  const bolts = [];
  const scorches = [];
  const timers = [];
  const pendingShot = new Map(); // id criatura -> segundos de vuelo de la última flecha
  const decorByBlock = new Map();
  const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  let prev = { x: 0, y: 0 };
  let lastHero = { x: 0, y: 0 };
  let heroTargetId = null;
  let flash = 0;
  let sanctT = 0;
  const tmpColor = new THREE.Color();
  const tmpM = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const tmpS = new THREE.Vector3();
  const rayCaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06);

  const later = (sec, fn) => timers.push({ t: sec, fn });
  function runTimers(dt) {
    for (let i = timers.length - 1; i >= 0; i--) {
      const tm = timers[i];
      tm.t -= dt;
      if (tm.t <= 0) {
        timers.splice(i, 1);
        tm.fn();
      }
    }
  }

  // ---- Barras de vida (billboards, siempre visibles) ----
  const barGeo = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
  const barBgMat = new THREE.MeshBasicMaterial({
    color: 0x120e0c,
    transparent: true,
    opacity: 0.85,
    depthTest: false,
  });
  const barMats = {
    creature: new THREE.MeshBasicMaterial({ color: 0xe5483a, depthTest: false, transparent: true }),
    hero: new THREE.MeshBasicMaterial({ color: 0x62d36f, depthTest: false, transparent: true }),
  };
  function makeBar(kind, width) {
    const g = new THREE.Group();
    const h = 0.1;
    const pad = 0.025;
    const bg = new THREE.Mesh(barGeo, barBgMat);
    bg.position.x = -width / 2 - pad;
    bg.scale.set(width + pad * 2, h + pad * 2, 1);
    bg.position.y = -pad;
    bg.renderOrder = 30;
    const fill = new THREE.Mesh(barGeo, barMats[kind]);
    fill.position.x = -width / 2;
    fill.position.z = 0.001;
    fill.scale.set(width, h, 1);
    fill.renderOrder = 31;
    g.add(bg, fill);
    g.userData = { fill, width };
    fxGroup.add(g);
    return g;
  }
  function setBar(bar, ratio) {
    bar.userData.fill.scale.x = Math.max(0.0001, bar.userData.width * clamp01(ratio));
  }

  // ---- Jefes ----
  let shake = 0; // sacudida de la cámara, en casillas
  // Lobo del mapa llamado por un jefe, con los tiempos que espera la vista de jefes
  function wolfForBoss(kind, mat) {
    const model = makeCreatureModel(kind, mat);
    if (model.look) {
      const rate = model.look.contact / 0.3; // contacto de los clips de jefe
      return {
        info: infoOf(kind, model),
        root: model.root,
        setPose: (clip, t, loop) => model.setPose(clip, clip === 'atacar' ? t * rate : t, loop),
        // sin `aparecer`: ya estaba en el mapa y llega corriendo
        duracion: (clip) =>
          clip === 'aparecer' ? 0 : model.duracion(clip) / (clip === 'atacar' ? rate : 1),
        dispose: model.dispose,
      };
    }
    return {
      info: CREATURE_INFO[kind],
      root: model.root,
      setPose(clip, t) {
        if (clip === 'morir') poseWolfFall(model, easeOut(clamp01(t / 0.6)));
        else poseWolf(model, 0, clip === 'atacar' ? Math.max(0, t - 0.15) : Infinity);
      },
      duracion: (clip) => ({ atacar: 0.6, morir: 0.7 })[clip] ?? 0,
      dispose: () => disposeTree(model.root),
    };
  }
  const bossView = createBossView({
    group: creaturesGroup,
    fx,
    reducedMotion,
    hooks: {
      ground: PATH_TOP,
      scale: () => charScale * CREATURE_K,
      heroChest: () => heroChest(),
      makeBar: (width) => makeBar('creature', width),
      dropBar: (bar) => fxGroup.remove(bar),
      drawBar(bar, x, y, z, ratio) {
        bar.position.set(x, y, z);
        bar.quaternion.copy(camera.quaternion);
        bar.scale.setScalar(charScale * 1.2);
        setBar(bar, ratio);
      },
      shake: (k) => (shake = k),
      title: (x, y, z, text) => floatText(x, y, z, text, 'dmg-boss'),
      creatureModel: wolfForBoss,
    },
  });
  // Duelo en curso con un jefe de boss-data.js, en el enlace o en el camino
  function bossFight() {
    const { duel, hero } = state;
    const boss = duel?.boss ?? (hero.link?.guard?.powers ? hero.link.guard : null);
    if (!boss) return null;
    const block = duel ? loopOf(state).map.path[duel.pathIndex] : guardianBlock(state);
    const { dirX, dirY } = heroWorldPos(state);
    return { boss, ...blockCenter(block.x, block.y), dirX, dirZ: dirY };
  }

  // ---- Construcción del mundo ----
  function disposeTree(group) {
    group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.userData?.ownsGeo) o.geometry.dispose();
      if (o.userData?.ownsMat) o.material.dispose();
    });
  }
  function disposeInstanced(group) {
    disposeTree(group);
    group.clear();
  }

  const blockKey = (bx, by) => bx + ',' + by;

  function instanced(geo, mat, list, cast, receive = false) {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      mesh.setMatrixAt(i, list[i].m);
      if (list[i].c) mesh.setColorAt(i, list[i].c);
      if (list[i].b) {
        if (!decorByBlock.has(list[i].b)) decorByBlock.set(list[i].b, []);
        decorByBlock.get(list[i].b).push({ mesh, i, m: list[i].m });
      }
    }
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    world.add(mesh);
    return mesh;
  }

  function item(x, y, z, ry, sx, sy, sz, color) {
    tmpE.set(0, ry, 0);
    tmpQ.setFromEuler(tmpE);
    tmpV.set(x, y, z);
    tmpS.set(sx, sy, sz);
    return {
      m: new THREE.Matrix4().compose(tmpV, tmpQ, tmpS),
      c: color ? new THREE.Color(color) : null,
      b: null,
    };
  }
  // Objeto de decorado ligado al bloque que lo contiene (se oculta al colocar una carta encima)
  function tagged(it, x, z) {
    const b = worldToBlock(x, z);
    it.b = blockKey(b.x, b.y);
    return it;
  }

  function setDecor(key, visible) {
    const list = decorByBlock.get(key);
    if (!list) return;
    const touched = new Set();
    for (const d of list) {
      d.mesh.setMatrixAt(d.i, visible ? d.m : zeroM);
      touched.add(d.mesh);
    }
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true;
  }

  const lockedLoops = (st) => worldLoops.filter((_, i) => isLoopLocked(st, i)).map((l) => l.id);

  // El mundo entero en un solo mapa. El origen es el mapa donde está el héroe (así cartas,
  // criaturas y resaltado usan sus coordenadas); los otros ocho se colocan alrededor.
  function buildWorld(st) {
    disposeInstanced(world);
    decorByBlock.clear();
    const seed = typeof st.seed === 'number' ? st.seed : 12345;
    const here = worldLoops[st.loopIndex];
    const { x: hx, y: hy } = mapOrigin(here);

    // Plano base oscuro que cierra los huecos y se pierde en la niebla
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0x1c2a24 }),
    );
    const bounds = worldBounds(here);
    base.position.set(bounds.left + bounds.width / 2, -0.35, bounds.top + bounds.height / 2);
    base.receiveShadow = true;
    base.userData = { ownsGeo: true, ownsMat: true };
    world.add(base);

    // Lo que cae en negro seguro de la niebla no se construye (escena → bloques del mundo).
    // En un enlace, el bucle de destino se construye ya, tapado: al abrirse basta con `openLoop`.
    const next = st.hero.link?.to;
    const rects = openRects({ loops: worldLoops.map((l, i) => i === next || st.loops[i]) });
    const dark = (sx, sz) => isDark((sx - bounds.left) / BLOCK, (sz - bounds.top) / BLOCK, rects);
    mapsBuilt = 0;
    worldLoops.forEach((loop, i) => {
      const active = i === st.loopIndex;
      buildMap({
        dark: active ? null : dark,
        map: active ? loopOf(st).map : loop,
        theme: THEMES[i],
        ox: (mapOrigin(loop).x - hx) * BLOCK,
        oz: (mapOrigin(loop).y - hy) * BLOCK,
        active,
        rand: mulberry32(seed * 7919 + 17 + i * 101),
      });
      mapsBuilt++;
    });
    buildCampfire(loopOf(st).map.path[0]);
    lockedIds = lockedLoops(st);
    fogOfWar.update(st, bounds.left, bounds.top);
    fogOfWar.apply(world);
  }

  // El mundo entero (3 × 3 mapas con sus marcos) en las coordenadas del mapa de `here`
  function worldBounds(here) {
    const { x, y } = mapOrigin(here);
    const { width, height, border } = WORLD_MAP;
    return {
      left: -x * BLOCK,
      top: -y * BLOCK,
      width: 3 * (width + 2 * border) * BLOCK,
      height: 3 * (height + 2 * border) * BLOCK,
    };
  }

  // Terreno, caminos, marco y decorado de un mapa con su tema. Cada mapa tiene sus propias
  // mallas instanciadas para que las que quedan fuera de la vista no se dibujen.
  function buildMap({ map, theme, ox, oz, active, rand, dark }) {
    // En los mapas no activos se omiten las instancias tapadas del todo por la niebla
    const lit = (list) =>
      dark ? list.filter((it) => !dark(it.m.elements[12], it.m.elements[14])) : list;
    const W = map.width * BLOCK;
    const H = map.height * BLOCK;
    const { path, road } = map;
    const models = scenery();

    // El enlace cruza el marco: se prolonga desde los bloques que tocan el borde del mapa
    const frameRoad = [];
    const beyond = new Set(); // sigue en el marco del vecino (sin bordillo en la unión)
    for (const c of road) {
      const dx = c.x === 0 ? -1 : c.x === map.width - 1 ? 1 : 0;
      const dy = c.y === 0 ? -1 : c.y === map.height - 1 ? 1 : 0;
      if (!dx && !dy) continue;
      for (let k = 1; k <= WORLD_MAP.border; k++) {
        frameRoad.push({ x: c.x + dx * k, y: c.y + dy * k });
      }
      const next = WORLD_MAP.border + 1;
      for (const t of blockTiles(c.x + dx * next, c.y + dy * next)) beyond.add(t.x + ',' + t.y);
    }
    const roadBlocks = [...path, ...road, ...frameRoad];

    // Casillas del camino: cada bloque son 4 casillas (camino de 2 de ancho)
    const pathTiles = new Set();
    for (const c of roadBlocks) {
      for (const t of blockTiles(c.x, c.y)) pathTiles.add(t.x + ',' + t.y);
    }
    const isPathTile = (x, y) => pathTiles.has(x + ',' + y);
    const isOpen = (x, y) => !isPathTile(x, y) && !beyond.has(x + ',' + y);

    // Distancia (Chebyshev) de cada casilla al camino
    const gw = W + PAD * 2;
    const gh = H + PAD * 2;
    const dist = new Uint8Array(gw * gh).fill(9);
    for (const key of pathTiles) {
      const [px, py] = key.split(',').map(Number);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const gx = px + dx + PAD;
          const gy = py + dy + PAD;
          if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (d < dist[gy * gw + gx]) dist[gy * gw + gx] = d;
        }
      }
    }

    const inMap = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
    const ringOf = (x, y) => Math.max(x < 0 ? -x : x - W + 1, y < 0 ? -y : y - H + 1, 0);

    // Suelo (una casilla por instancia, en orden: las cartas cambian su color)
    const tops = new Array(gw * gh).fill(0);
    const cols = new Array(gw * gh);
    const groundItems = [];
    const [gh0, gs, gl] = theme.ground;
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const x = gx - PAD;
        const y = gy - PAD;
        const inside = inMap(x, y);
        const ring = inside ? 0 : ringOf(x, y);
        const top = (rand() - 0.5) * 0.08 + (inside ? 0 : ring * 0.035 * rand());
        tops[gy * gw + gx] = top;
        // tablero de ajedrez por BLOQUES: se lee la cuadrícula de 2 × 2
        const chk = (Math.floor(x / BLOCK) + Math.floor(y / BLOCK)) % 2;
        const col = new THREE.Color().setHSL(
          gh0 + (rand() - 0.5) * 0.03,
          gs + (rand() - 0.5) * 0.08,
          inside ? gl + (rand() - 0.5) * 0.045 + chk * 0.022 : gl * 0.7 - ring * 0.01,
        );
        cols[gy * gw + gx] = col.clone();
        const k = isPathTile(x, y) ? 0.0001 : 1;
        const it = item(ox + x + 0.5, top, oz + y + 0.5, 0, 0.985 * k, 0.7, 0.985 * k, null);
        it.c = col;
        groundItems.push(it);
      }
    }
    const ground = instanced(unitBox, matGround, lit(groundItems), false, true);

    // Camino de 2 casillas de ancho: losas con tapa más clara y bordillos de piedra
    const baseItems = [];
    const capItems = [];
    const pebbleItems = [];
    const curbItems = [];
    const blockCols = [];
    const blockIdx = [];
    const INSET = 0.14;
    const shade = ([h, s, l], jitter) =>
      new THREE.Color().setHSL(h + (rand() - 0.5) * 0.015, s, l + (rand() - 0.5) * jitter);
    roadBlocks.forEach((c, i) => {
      const cb = shade(theme.path, 0.025);
      const cc = shade(theme.cap, 0.035);
      blockCols[i] = [cb.clone(), cc.clone()];
      blockIdx[i] = [];
      for (const t of blockTiles(c.x, c.y)) {
        const open = {
          w: isOpen(t.x - 1, t.y),
          e: isOpen(t.x + 1, t.y),
          n: isOpen(t.x, t.y - 1),
          s: isOpen(t.x, t.y + 1),
        };
        const x0 = t.x + (open.w ? INSET : 0);
        const x1 = t.x + 1 - (open.e ? INSET : 0);
        const z0 = t.y + (open.n ? INSET : 0);
        const z1 = t.y + 1 - (open.s ? INSET : 0);
        const jitter = (rand() - 0.5) * 0.025;
        blockIdx[i].push(baseItems.length);
        const bi = item(ox + t.x + 0.5, PATH_TOP - 0.03, oz + t.y + 0.5, 0, 1, 0.45, 1, null);
        bi.c = cb.clone().offsetHSL(0, 0, jitter);
        baseItems.push(bi);
        const ci = item(
          ox + (x0 + x1) / 2,
          PATH_TOP,
          oz + (z0 + z1) / 2,
          0,
          x1 - x0,
          0.05,
          z1 - z0,
          null,
        );
        ci.c = cc.clone().offsetHSL(0, 0, jitter);
        capItems.push(ci);
        const curb = (cx, cz, sx, sz) => {
          const it = item(ox + cx, PATH_TOP + 0.075, oz + cz, 0, sx, 0.15, sz, null);
          it.c = new THREE.Color().setHSL(0.1, 0.06, 0.5 + (rand() - 0.5) * 0.1);
          curbItems.push(it);
        };
        if (open.w) curb(t.x + INSET / 2, t.y + 0.5, INSET, 1.02);
        if (open.e) curb(t.x + 1 - INSET / 2, t.y + 0.5, INSET, 1.02);
        if (open.n) curb(t.x + 0.5, t.y + INSET / 2, 1.02, INSET);
        if (open.s) curb(t.x + 0.5, t.y + 1 - INSET / 2, 1.02, INSET);
        if (rand() < 0.7) {
          pebbleItems.push(
            item(
              ox + t.x + 0.5 + (rand() - 0.5) * 0.6,
              PATH_TOP + 0.02,
              oz + t.y + 0.5 + (rand() - 0.5) * 0.6,
              rand() * 6,
              0.8 + rand() * 0.8,
              0.6,
              0.8 + rand() * 0.8,
              null,
            ),
          );
        }
      }
    });
    const slabs = instanced(unitBox, matGround, lit(baseItems), false, true);
    const caps = instanced(unitBox, matGround, lit(capItems), false, true);
    instanced(unitBox, matGround, lit(curbItems), false, true);
    instanced(pebbleGeo, matPebble, lit(pebbleItems), false, true);

    // Decorado del tema. En el mapa activo se oculta bajo las cartas colocadas.
    const lists = new Map();
    const tint = () => {
      const s = 1 + (rand() - 0.5) * 0.22;
      return new THREE.Color(s, s * (1 + (rand() - 0.5) * 0.06), s);
    };
    const SQUARE = new Set(['house', 'tower', 'crate', 'lamp']); // alineados con la cuadrícula
    const put = (kind, x, top, z, s) => {
      const ry = SQUARE.has(kind) ? (Math.floor(rand() * 4) * Math.PI) / 2 : rand() * 6;
      const it = item(ox + x, top, oz + z, ry, s, s, s, tint());
      if (!lists.has(kind)) lists.set(kind, []);
      lists.get(kind).push(active ? tagged(it, x, z) : it);
    };
    const jit = () => (rand() - 0.5) * 0.6;
    const borderTotal = theme.border.reduce((sum, [, weight]) => sum + weight, 0);
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const x = gx - PAD;
        const y = gy - PAD;
        const top = tops[gy * gw + gx];
        const d = dist[gy * gw + gx];
        if (isPathTile(x, y)) continue;
        if (!inMap(x, y)) {
          // Marco: muro del tema, con paso libre junto al camino
          if (d < 3) continue;
          const ring = ringOf(x, y);
          for (let t = 0; t < (ring >= 3 ? 2 : 1); t++) {
            if (rand() > 0.85) continue;
            let pick = rand() * borderTotal;
            const [kind] = theme.border.find(([, weight]) => (pick -= weight) < 0);
            put(kind, x + 0.5 + jit(), top, y + 0.5 + jit(), 0.85 + rand() * 0.55 + ring * 0.08);
          }
        } else if (d >= 2) {
          let roll = rand();
          const big = theme.big.find(([, p]) => (roll -= p) < 0);
          if (big) {
            put(big[0], x + 0.5 + jit() * 0.5, top, y + 0.5 + jit() * 0.5, 0.72 + rand() * 0.2);
          }
          for (const [kind, p] of theme.small) {
            if (rand() < p) {
              put(kind, x + 0.5 + jit() * 1.4, top, y + 0.5 + jit() * 1.4, 0.9 + rand() * 0.6);
            }
          }
        } else if (d === 1 && rand() < 0.2) {
          put(theme.small[0][0], x + 0.5 + jit(), top, y + 0.5 + jit(), 0.7);
        }
      }
    }
    for (const [kind, list] of lists) {
      const { geo, glow, cast = false } = models[kind];
      instanced(geo, glow ? matGlow : matDecor, lit(list), cast, cast);
    }

    if (!active) {
      const camp = blockCenter(path[0].x, path[0].y);
      if (!dark?.(ox + camp.x, oz + camp.z)) buildStaticCamp(path[0], ox, oz);
      return;
    }
    // Datos del mapa activo que usan las cartas y los efectos
    GW = gw;
    groundTops = tops;
    groundCols = cols;
    groundMesh = ground;
    pathBase = slabs;
    pathCap = caps;
    pathCols = blockCols.slice(0, path.length);
    pathTileIdx = blockIdx.slice(0, path.length);
  }

  // Campamento de los demás bucles: sin luz propia ni animación
  function buildStaticCamp(cell, ox, oz) {
    const A = assets();
    const g = new THREE.Group();
    const c = blockCenter(cell.x, cell.y);
    g.position.set(ox + c.x, PATH_TOP, oz + c.z);
    g.scale.setScalar(1.15);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff7a1f }),
    );
    flame.position.y = 0.6;
    flame.userData = { ownsGeo: true, ownsMat: true };
    g.add(new THREE.Mesh(A.logs, matDecor), new THREE.Mesh(A.stones, matDecor), flame);
    world.add(g);
  }

  // Hoguera de salida: fuego, troncos para sentarse y una tienda pequeña en el bloque 0
  function campProps() {
    const list = [
      part(cyl(0.13, 0.13, 0.75, 7), 0x6e4627, {
        x: 0.8,
        y: 0.13,
        z: 0.35,
        rz: Math.PI / 2,
        ry: 0.5,
      }),
      part(cyl(0.13, 0.13, 0.65, 7), 0x5b3a22, {
        x: -0.8,
        y: 0.13,
        z: -0.35,
        rz: Math.PI / 2,
        ry: -0.4,
      }),
      part(box(0.5, 0.05, 0.9), 0x3f6f96, { x: -0.75, y: 0.03, z: 0.55, ry: 0.4 }),
    ];
    return mergeGeos(list);
  }

  function buildCampfire(cell) {
    const A = assets();
    const g = new THREE.Group();
    const c = blockCenter(cell.x, cell.y);
    g.position.set(c.x, PATH_TOP, c.z);
    const logMesh = new THREE.Mesh(A.logs, matDecor);
    logMesh.castShadow = true;
    const stones = new THREE.Mesh(A.stones, matDecor);
    stones.castShadow = true;
    const props = new THREE.Mesh(campProps(), matDecor);
    props.castShadow = true;
    props.userData = { ownsGeo: true };
    g.add(logMesh, stones, props);
    g.scale.setScalar(1.15);
    const flames = [];
    const defs = [
      [0.2, 0.8, 0xff4b12, 0],
      [0.15, 0.62, 0xff8f1f, 0.05],
      [0.09, 0.44, 0xffe36a, 0.1],
    ];
    defs.forEach(([r, h, color, y], i) => {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, fog: false }),
      );
      m.position.y = 0.2 + y + h / 2;
      m.userData = { h, i, y: 0.2 + y, ownsGeo: true, ownsMat: true };
      flames.push(m);
      g.add(m);
    });
    const light = new THREE.PointLight(0xff9a3c, 14, 10, 2);
    light.position.y = 0.6;
    g.add(light);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xff8a2a,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    glow.position.y = 0.04;
    glow.userData = { ownsGeo: true, ownsMat: true };
    g.add(glow);
    const sparks = [];
    const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc04a, fog: false });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(sparkGeo, sparkMat);
      s.userData = { seed: i / 8, drift: (i % 3) - 1, ownsGeo: true, ownsMat: true };
      sparks.push(s);
      g.add(s);
    }
    world.add(g);
    fire = { group: g, flames, light, sparks, glow, boost: 0 };
  }

  // ---- Entidades ----
  function makeHero() {
    const mat = vertexMaterial();
    const model = createHeroRigModel(mat);
    creaturesGroup.add(model.root);
    const bar = makeBar('hero', 0.8);
    // aura dorada del Santuario (bajo los pies)
    const aura = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffd24a,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    aura.visible = false;
    aura.userData = { ownsGeo: true, ownsMat: true };
    fxGroup.add(aura);
    return {
      model,
      mat,
      bar,
      aura,
      yaw: 0,
      walkT: 0,
      runW: 0,
      slash: 9,
      flash: 0,
      deadT: -1,
      tp: 0,
      tb: 0,
    };
  }

  function disposeEntity(e) {
    creaturesGroup.remove(e.model.root);
    fxGroup.remove(e.bar);
    if (e.aura) {
      fxGroup.remove(e.aura);
      e.aura.geometry.dispose();
      e.aura.material.dispose();
    }
    disposeTree(e.model.root);
    e.model.dispose?.(); // los modelos de rig son dueños de sus geometrías
    e.mat.dispose();
  }

  function disposeTileEnt(t) {
    tilesGroup.remove(t.group);
    t.mesh.geometry.dispose();
    for (const f of t.fx) f.dispose?.();
  }

  function resetEntities() {
    if (heroEnt) disposeEntity(heroEnt);
    if (guardEnt) disposeEntity(guardEnt);
    guardEnt = null;
    bossView.clear();
    shake = 0;
    for (const e of creatures.values()) disposeEntity(e);
    creatures.clear();
    for (const t of tileEnts.values()) disposeTileEnt(t);
    tileEnts.clear();
    for (const t of dyingTiles) disposeTileEnt(t);
    dyingTiles.length = 0;
    for (const r of rings) {
      fxGroup.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
    }
    rings.length = 0;
    for (const b of bolts) removeBolt(b);
    bolts.length = 0;
    for (const s of scorches) removeScorch(s);
    scorches.length = 0;
    timers.length = 0;
    pendingShot.clear();
    fx.clear();
    flash = 0;
    heroEnt = makeHero();
    heroTargetId = null;
  }

  // Modelo del laboratorio que toca en este bucle o, si no hay, el clásico
  function makeCreatureModel(kind, mat, loopIndex = state.loopIndex) {
    const look = creatureLook(kind, loopIndex);
    if (look) return createCreatureRig(kind, look, mat);
    if (kind === 'arana') return createSpiderModel(mat);
    if (kind === 'esqueleto') return createSkeletonModel(mat);
    return (CREATURE_MODELS[kind] || createSkeletonModel)(mat);
  }

  // Dibuja una vez, diminutas y junto al héroe, las criaturas de este bucle (o del que espera al
  // final del enlace): su malla y su sombreador quedan listos y la primera pelea no da un tirón.
  // Se conservan ocultas porque Three.js descarta un sombreador cuando nadie lo usa.
  let warm = [];
  function warmCreatures() {
    const old = warm;
    const { x, z } = heroPoint();
    warm = Object.keys(CREATURE_LOOKS).map((kind) => {
      const mat = vertexMaterial();
      const model = makeCreatureModel(kind, mat, state.hero.link?.to);
      model.root.position.set(x, PATH_TOP, z);
      model.root.scale.setScalar(1e-3);
      model.root.traverse((o) => (o.frustumCulled = false));
      creaturesGroup.add(model.root);
      return { model, mat };
    });
    for (const { model, mat } of old) {
      creaturesGroup.remove(model.root);
      disposeTree(model.root);
      model.dispose?.();
      mat.dispose();
    }
  }

  const infoOf = (kind, model) => {
    const info = CREATURE_INFO[kind] || CREATURE_INFO.esqueleto;
    return model.look ? { size: model.size, bar: model.height, barW: info.barW } : info;
  };

  function addCreature(c, pop) {
    const mat = vertexMaterial();
    const model = makeCreatureModel(c.kind, mat);
    const info = infoOf(c.kind, model);
    creaturesGroup.add(model.root);
    const bar = makeBar('creature', info.barW);
    const b = blockCenter(c.x, c.y);
    const ent = {
      id: c.id,
      kind: c.kind,
      color: model.look?.color,
      swung: false, // ya golpeó en la pelea en curso
      info,
      model,
      mat,
      bar,
      ratio: c.hp / c.maxHp,
      popT: pop && !reducedMotion ? 0 : 1,
      flash: 0,
      lunge: 9,
      cast: 9,
      hold: 0,
      dying: false,
      deadT: 0,
      yaw: Math.random() * 6,
      pos: new THREE.Vector3(b.x, PATH_TOP, b.z),
      pathIndex: c.pathIndex,
    };
    creatures.set(c.id, ent);
    if (pop)
      fx.burst(b.x, PATH_TOP + 0.2, b.z, {
        n: 8,
        color: 0xcfc6a8,
        speed: 1.4,
        size: 0.1,
        life: 0.5,
        g: 2,
      });
    return ent;
  }

  // ---- Cartas colocadas (modelos 2 × 2) ----
  const tileKey = (t) => t.x + ',' + t.y;
  const blockTop = (bx, by) => {
    let s = 0;
    for (const t of blockTiles(bx, by)) s += groundTops[(t.y + PAD) * GW + (t.x + PAD)] || 0;
    return s / (BLOCK * BLOCK);
  };

  function buildTileFx(group, t, variant) {
    const out = [];
    for (const f of tileFx(t.card, variant)) {
      if (f.type === 'glow') {
        const mat = new THREE.MeshBasicMaterial({
          map: glowTex,
          color: f.color,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
          opacity: 0.8,
        });
        const geo = f.flat
          ? new THREE.PlaneGeometry(f.r * 2, f.r * 2).rotateX(-Math.PI / 2)
          : new THREE.PlaneGeometry(f.r, f.r);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(f.x || 0, f.y || 0, f.z || 0);
        m.renderOrder = 4;
        m.userData = { fx: f, billboard: !f.flat, base: 0.8 };
        group.add(m);
        out.push({
          update: (dt) => {
            const k = reducedMotion ? 0 : Math.sin(T * f.speed + (f.x || 0) * 3);
            const op = f.op ?? 0.8;
            mat.opacity = Math.max(0.05, op + k * f.amp * 1.5 * (op / 0.8));
            if (f.name === 'aura') mat.opacity *= state?.hero.buffTicks > 0 ? 1.2 : 0.35;
            if (m.userData.billboard) m.quaternion.copy(camera.quaternion);
          },
          dispose: () => {
            group.remove(m);
            geo.dispose();
            mat.dispose();
          },
        });
      } else if (f.type === 'flame') {
        const flames = [];
        const defs = [
          [0.14, 0.55, 0xff4b12, 0],
          [0.1, 0.42, 0xff8f1f, 0.03],
          [0.06, 0.3, 0xffe36a, 0.06],
        ];
        defs.forEach(([r, h, color, y], i) => {
          const geo = new THREE.ConeGeometry(r, h, 6);
          const mat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.92,
            fog: false,
          });
          const m = new THREE.Mesh(geo, mat);
          m.position.set(f.x, 0.16 + y + h / 2, f.z);
          group.add(m);
          flames.push({ m, geo, mat, h, y: 0.16 + y, i });
        });
        out.push({
          update: (dt) => {
            for (const fl of flames) {
              const wob =
                1 +
                (0.22 * Math.sin(T * 11 + fl.i * 2) + 0.12 * Math.sin(T * 23 + fl.i * 5)) *
                  (reducedMotion ? 0.25 : 1);
              fl.m.scale.set(
                1 + 0.1 * Math.sin(T * 9 + fl.i),
                wob,
                1 + 0.1 * Math.cos(T * 8 + fl.i),
              );
              fl.m.position.y = fl.y + (fl.h * wob) / 2;
              fl.m.rotation.y += dt * (2 + fl.i);
            }
          },
          dispose: () => {
            for (const fl of flames) {
              group.remove(fl.m);
              fl.geo.dispose();
              fl.mat.dispose();
            }
          },
        });
      } else if (f.type === 'beam') {
        const geo = new THREE.BoxGeometry(0.34, 0.12, 4.2).translate(0, 0, 2.2);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xfff3b0,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        });
        const g = new THREE.Group();
        g.position.y = f.y;
        const a = new THREE.Mesh(geo, mat);
        const b = new THREE.Mesh(geo, mat);
        b.rotation.y = Math.PI;
        g.add(a, b);
        group.add(g);
        out.push({
          update: (dt) => {
            if (!reducedMotion) g.rotation.y += dt * 1.1;
          },
          dispose: () => {
            group.remove(g);
            geo.dispose();
            mat.dispose();
          },
        });
      }
    }
    return out;
  }

  function buildTileEnt(t, variant, ent) {
    const geo = TILE_BUILDERS[t.card](t.x, t.y, variant);
    const mesh = new THREE.Mesh(geo, matTile);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (ent) {
      ent.group.remove(ent.mesh);
      ent.mesh.geometry.dispose();
      for (const f of ent.fx) f.dispose();
      ent.group.add(mesh);
      ent.mesh = mesh;
      ent.fx = buildTileFx(ent.group, t, variant);
      ent.variant = variant;
      ent.top = geo.userData?.top ?? 1.6;
      return ent;
    }
    const group = new THREE.Group();
    group.add(mesh);
    const onPath = t.pathIndex !== null && t.pathIndex !== undefined;
    const c = blockCenter(t.x, t.y);
    group.position.set(c.x, onPath ? PATH_TOP : blockTop(t.x, t.y), c.z);
    group.rotation.y = ROTATES.has(t.card) ? ((t.x * 7 + t.y * 13) % 4) * (Math.PI / 2) : 0;
    tilesGroup.add(group);
    return {
      group,
      mesh,
      fx: buildTileFx(group, t, variant),
      variant,
      top: geo.userData?.top ?? 1.6,
      t: 0,
      tile: t,
      onPath,
    };
  }

  function tintBlock(t, variant, on) {
    const onPath = t.pathIndex !== null && t.pathIndex !== undefined;
    if (onPath) {
      if (!pathBase || !pathCap) return;
      const tint = PATH_TINT[t.card + ':' + variant] || PATH_TINT[t.card];
      const cols = pathCols[t.pathIndex];
      for (const idx of pathTileIdx[t.pathIndex]) {
        if (on && tint) {
          pathBase.setColorAt(idx, tmpColor.set(tint[0]));
          pathCap.setColorAt(idx, tmpColor.set(tint[1]));
        } else if (cols) {
          pathBase.setColorAt(idx, cols[0]);
          pathCap.setColorAt(idx, cols[1]);
        }
      }
      pathBase.instanceColor.needsUpdate = true;
      pathCap.instanceColor.needsUpdate = true;
    } else if (groundMesh) {
      const tint = GROUND_TINT[t.card + ':' + variant] || GROUND_TINT[t.card];
      for (const bt of blockTiles(t.x, t.y)) {
        const gi = (bt.y + PAD) * GW + (bt.x + PAD);
        if (on && tint) groundMesh.setColorAt(gi, tmpColor.set(tint));
        else groundMesh.setColorAt(gi, groundCols[gi]);
      }
      groundMesh.instanceColor.needsUpdate = true;
    }
  }

  function addTile(t, pop) {
    const variant = tileVariant(t, loopOf(state).tiles);
    const ent = buildTileEnt(t, variant, null);
    ent.base = 1;
    ent.t = pop && !reducedMotion ? 0 : 1;
    ent.group.scale.setScalar(!pop || reducedMotion ? 1 : 0.001);
    tileEnts.set(tileKey(t), ent);
    setDecor(blockKey(t.x, t.y), false);
    tintBlock(t, variant, true);
  }

  // Tras colocar o destruir una carta: las vecinas pueden haber cambiado de variante (combos)
  function refreshVariants(announce) {
    const sizes = mountainGroupSizes(loopOf(state).tiles);
    for (const t of loopOf(state).tiles) {
      const ent = tileEnts.get(tileKey(t));
      if (!ent) continue;
      const v = tileVariant(t, loopOf(state).tiles, sizes);
      if (v === ent.variant) continue;
      buildTileEnt(t, v, ent);
      tintBlock(t, v, true);
      if (announce && v) {
        const c = blockCenter(t.x, t.y);
        fx.burst(c.x, ent.group.position.y + 0.9, c.z, {
          n: 16,
          color: VARIANT_SPARK[v] || 0xffffff,
          speed: 2.4,
          size: 0.1,
          life: 0.9,
          g: 1.5,
        });
        fx.ring(c.x, ent.group.position.y + 0.15, c.z, {
          n: 20,
          color: VARIANT_SPARK[v] || 0xffffff,
          speed: 3,
          life: 0.7,
        });
        ent.t = reducedMotion ? 1 : 0.55; // pequeño rebote al combinarse
      }
    }
  }

  function addRing(x, z, color = 0xffd24a) {
    if (reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32).rotateX(-Math.PI / 2), mat);
    mesh.position.set(x, 0.24, z);
    fxGroup.add(mesh);
    rings.push({ mesh, t: 0 });
  }

  // ---- Tormenta: rayo, destello y destrucción de la carta ----
  function makeBolt(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe8f0ff,
      transparent: true,
      fog: false,
      toneMapped: false,
    });
    const segGeo = new THREE.BoxGeometry(1, 1, 1);
    let px = x + (Math.random() - 0.5) * 2.5;
    let py = 16;
    const steps = 7;
    for (let i = 1; i <= steps; i++) {
      const last = i === steps;
      const nx = last ? x : x + (Math.random() - 0.5) * 2.2 * (1 - i / steps);
      const ny = 16 - (16 * i) / steps;
      const dx = nx - px;
      const dy = ny - py;
      const len = Math.hypot(dx, dy);
      const seg = new THREE.Mesh(segGeo, mat);
      seg.position.set((px + nx) / 2, (py + ny) / 2, z);
      seg.scale.set(0.36, len + 0.1, 0.36);
      seg.rotation.z = -Math.atan2(-dx, -dy);
      g.add(seg);
      px = nx;
      py = ny;
    }
    g.userData = { geo: segGeo, mat };
    fxGroup.add(g);
    bolts.push({ g, t: 0 });
  }
  function removeBolt(b) {
    fxGroup.remove(b.g);
    b.g.userData.geo.dispose();
    b.g.userData.mat.dispose();
  }
  function addScorch(x, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0a0a0a,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1.2, 14).rotateX(-Math.PI / 2), mat);
    mesh.position.set(x, 0.2, z);
    fxGroup.add(mesh);
    scorches.push({ mesh, t: 0 });
  }
  function removeScorch(s) {
    fxGroup.remove(s.mesh);
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
  }

  function destroyTile(ev) {
    const key = ev.x + ',' + ev.y;
    const ent = tileEnts.get(key);
    const c = blockCenter(ev.x, ev.y);
    makeBolt(c.x, c.z);
    flash = 1;
    fx.burst(c.x, 0.6, c.z, { n: 26, color: 0xffd9a0, speed: 4, size: 0.12, life: 0.8, g: 8 });
    fx.burst(c.x, 0.5, c.z, { n: 18, color: 0x4a4650, speed: 3, size: 0.16, life: 1.0, g: 8 });
    fx.ring(c.x, 0.3, c.z, { n: 22, color: 0xfff0b0, speed: 5, life: 0.5 });
    addScorch(c.x, c.z);
    if (ent) {
      tileEnts.delete(key);
      ent.dyingT = 0;
      dyingTiles.push(ent);
      const t = ent.tile;
      tintBlock(t, ent.variant, false);
      setDecor(blockKey(ev.x, ev.y), true);
      refreshVariants(false);
    }
  }

  // ---- Números de daño (DOM) ----
  function toScreen(x, y, z) {
    tmpV.set(x, y, z).project(camera);
    return { x: ((tmpV.x + 1) / 2) * layout.w, y: ((1 - tmpV.y) / 2) * layout.h };
  }
  function floatText(x, y, z, text, cls) {
    if (!fxEl) return;
    const p = toScreen(x, y, z);
    const el = document.createElement('div');
    el.className = 'dmg ' + cls;
    el.textContent = text;
    el.style.left = p.x + (Math.random() - 0.5) * 18 + 'px';
    el.style.top = p.y + 'px';
    fxEl.appendChild(el);
    const done = () => el.remove();
    el.addEventListener('animationend', done);
    setTimeout(done, 1400);
    while (fxEl.childElementCount > 40) fxEl.firstElementChild.remove();
  }

  const heroPos = () => heroEnt.model.root.position;
  const heroChest = () => ({
    x: heroPos().x,
    y: PATH_TOP + 0.75 * charScale * HERO_K,
    z: heroPos().z,
  });
  const chestOf = (e) => ({
    x: e.pos.x,
    y: PATH_TOP + e.info.bar * 0.5 * charScale * e.info.size * CREATURE_K,
    z: e.pos.z,
  });
  const headY = () => 1.6 * charScale * HERO_K;

  function markDying(e) {
    if (e.dying) return;
    e.dying = true;
    e.bar.visible = false;
    const p = chestOf(e);
    fx.burst(p.x, p.y, p.z, {
      n: 12,
      color: e.color || CREATURE_COLOR[e.kind] || 0xffffff,
      speed: 2.2,
      size: 0.1,
      life: 0.7,
      g: 7,
    });
  }

  // ---- API: carga y eventos ----
  function loadRun(st) {
    state = st;
    buildWorld(st);
    resetEntities();
    for (const t of loopOf(st).tiles) addTile(t, false);
    refreshVariants(false);
    for (const c of loopOf(st).creatures) addCreature(c, false);
    warmCreatures();
    prev = heroWorldPos(st);
    lastHero = { x: prev.x * BLOCK, y: prev.y * BLOCK };
    heroEnt.yaw = Math.atan2(prev.dirX, prev.dirY);
    if (fxEl) fxEl.replaceChildren();
    following = true;
    holdFollow = false;
    target = heroPoint();
    relayout();
  }

  // Se abre el bucle al que lleva el enlace: su niebla se retira desde la entrada mientras el
  // Guardián termina de caer. El terreno ya estaba construido debajo.
  function openLoop(index) {
    const { left, top } = worldBounds(worldLoops[state.loopIndex]);
    fogOfWar.reveal(state, index, left, top);
    if (reducedMotion) fogOfWar.finish();
    lockedIds = lockedLoops(state);
  }

  function beforeTick(st) {
    prev = heroWorldPos(st);
  }

  const displayHeroHp = () =>
    guardEnt?.attacks.find((attack) => attack.impact)?.hpBefore ?? state?.hero.hp;

  function handle(events) {
    let lastEvent;
    let guardianAttack;
    if (events.some((ev) => ev.type === 'bossStart')) bossView.begin(bossFight());
    for (const ev of events) {
      const previous = lastEvent;
      lastEvent = ev;
      bossView.onEvent(ev);
      switch (ev.type) {
        case 'hit': {
          if (ev.counter && ev.to === 'guardian') {
            const attack = guardianAttack;
            if (attack?.impact) {
              const impact = attack.impact;
              attack.counter = ev.amount;
              attack.impact = () => {
                impact();
                handle([ev]);
              };
              break;
            }
          }
          if (ev.from === 'hero') {
            heroEnt.slash = 0;
            heroTargetId = ev.to;
            const e = entOf(ev.to);
            if (e) {
              const p = chestOf(e);
              fx.burst(p.x, p.y, p.z, {
                n: 5,
                color: 0xfff3b0,
                speed: 1.8,
                size: 0.07,
                life: 0.35,
                g: 3,
              });
            }
          } else if (ev.from === 'torre') {
            // el impacto llega con la flecha
          } else if (ev.from !== 'veneno' && ev.from !== 'quemadura') {
            const f = entOf(ev.from);
            if (f && f.kind !== 'guardian') {
              f.lunge = 0;
              f.swung = true;
              if (f.kind === 'sapo') f.cast = 0;
            }
          }
          if (ev.to === 'hero') {
            const fromEnt = typeof ev.from === 'number' ? creatures.get(ev.from) : null;
            const show = () => {
              heroEnt.flash = 1;
              const p = heroPos();
              const poison = ev.from === 'veneno';
              const burn = ev.from === 'quemadura';
              floatText(
                p.x,
                headY(),
                p.z,
                '-' + fmtNum(ev.amount),
                poison ? 'dmg-poison' : burn ? 'dmg-burn' : 'dmg-hurt',
              );
              fx.burst(p.x, headY() * 0.6, p.z, {
                n: 4,
                color: poison ? 0x9bd64a : burn ? 0xff9a3c : 0xff6a5a,
                speed: 1.4,
                size: 0.07,
                life: 0.4,
                g: 4,
              });
            };
            if (ev.from === 'guardian' && guardEnt) {
              const e = guardEnt;
              const fromBrace = e.castKind === 'slam' && e.castT > 0;
              if (ev.heavy || e.castKind !== 'slam') e.castKind = null;
              guardianAttack = {
                kind: ev.heavy ? 'slam' : 'hammer',
                // Si los ticks del aviso y del impacto llegan juntos, conserva un gesto de carga.
                age: ev.heavy && !fromBrace ? -e.castDuration : 0,
                hpBefore: ev.hpBefore,
                impact: show,
                lethal: false,
              };
              e.attacks.push(guardianAttack);
            } else if (fromEnt && fromEnt.kind === 'arquero') {
              // flecha del esqueleto arquero, desde su bloque
              const a = chestOf(fromEnt);
              const h = heroChest();
              const dur = 0.14 + Math.hypot(a.x - h.x, a.z - h.z) * 0.07;
              fx.shoot(a, heroChest, { dur, arc: 0.4, onHit: show });
            } else {
              show();
            }
          } else {
            const e = entOf(ev.to);
            if (e) {
              const wait = ev.from === 'torre' ? pendingShot.get(ev.to) || 0 : 0;
              later(wait, () => {
                e.flash = 1;
                const p = chestOf(e);
                const txt = (ev.counter ? '↩ ' : '') + fmtNum(ev.amount);
                floatText(p.x, p.y + 0.4, p.z, txt, ev.counter ? 'dmg-counter' : 'dmg-hit');
                if (ev.from === 'torre')
                  fx.burst(p.x, p.y, p.z, {
                    n: 5,
                    color: 0xffe2a0,
                    speed: 1.6,
                    size: 0.07,
                    life: 0.35,
                    g: 3,
                  });
              });
            }
          }
          break;
        }
        case 'guardianCast': {
          const e = guardEnt;
          if (e) {
            e.castKind = ev.kind;
            e.castT = 0;
            e.castDuration = ev.duration;
            if (ev.kind === 'heal') {
              fx.rise(e.pos.x, PATH_TOP + 0.2, e.pos.z, {
                n: 10,
                color: 0x9dff6a,
                radius: 0.45,
                life: 0.7,
              });
            } else {
              fx.ring(e.pos.x, PATH_TOP + 0.04, e.pos.z, {
                n: 14,
                color: 0xd8b56a,
                speed: 1.8,
                size: 0.06,
                life: 0.5,
              });
            }
          }
          break;
        }
        case 'guardianHeal': {
          const e = guardEnt;
          if (e) {
            e.healT = 0;
            e.healFlash = 1;
            e.castKind = null;
            e.castT = 9;
            const p = chestOf(e);
            floatText(p.x, p.y + 0.5, p.z, '+' + fmtNum(ev.amount), 'dmg-heal');
            fx.rise(e.pos.x, PATH_TOP + 0.2, e.pos.z, {
              n: 22,
              color: 0x9dff6a,
              radius: 0.9,
              size: 0.16,
              life: 1.2,
              speed: 2.2,
            });
            fx.ring(e.pos.x, PATH_TOP + 0.05, e.pos.z, {
              n: 26,
              color: 0x7dffa0,
              speed: 4,
              size: 0.13,
              life: 0.9,
            });
            // segundo anillo a la altura del pecho, para que se vea desde la cámara en picado
            fx.ring(e.pos.x, PATH_TOP + 2.1, e.pos.z, {
              n: 30,
              color: 0xa6ffb8,
              speed: 4.6,
              size: 0.15,
              life: 0.8,
            });
          }
          break;
        }
        case 'shot': {
          const c = blockCenter(ev.from.x, ev.from.y);
          const ent = tileEnts.get(ev.from.x + ',' + ev.from.y);
          const target = creatures.get(ev.to);
          const y = (ent ? ent.group.position.y : PATH_TOP) + (ent ? ent.top : 1.8);
          if (target) {
            const dur = 0.12 + Math.hypot(target.pos.x - c.x, target.pos.z - c.z) * 0.045;
            pendingShot.set(ev.to, dur);
            target.hold = Math.max(target.hold, T + dur + 0.02);
            fx.shoot({ x: c.x, y, z: c.z }, () => chestOf(target), { dur, arc: 0.7 });
          }
          break;
        }
        case 'death': {
          const e = creatures.get(ev.id);
          if (e) {
            const wait = Math.max(0, e.hold - T);
            if (wait > 0) later(wait, () => markDying(e));
            else markDying(e);
            if (ev.by === 'tormenta') {
              const p = chestOf(e);
              fx.burst(p.x, p.y, p.z, {
                n: 10,
                color: 0x2a2630,
                speed: 2.4,
                size: 0.14,
                life: 0.9,
                g: 5,
              });
            }
          }
          break;
        }
        case 'bossSummon': // el Lobo deja su bloque: desde aquí lo dibuja la vista de jefes
          for (const { id } of ev.adds) {
            const e = creatures.get(id);
            if (e) disposeEntity(e);
            creatures.delete(id);
          }
          break;
        case 'mute':
        case 'unmute':
          for (const t of tileEnts.values()) {
            if (t.tile.card !== ev.card) continue;
            const p = t.group.position;
            fx.burst(p.x, p.y + 0.6, p.z, {
              n: 5, color: ev.type === 'mute' ? 0xa66bff : 0xf6efe0, speed: 1.6, size: 0.12, life: 0.7, g: 1,
            });
          }
          break;
        case 'upgrade': // la torre sube de nivel: cambia de variante
        case 'chestOpened': // el Cofre sellado se abre
          refreshVariants(true);
          break;
        case 'bolt': {
          // Rayo del Tridente del trueno hacia la criatura
          const target = creatures.get(ev.to);
          if (target) {
            const c = blockCenter(ev.x, ev.y);
            target.hold = Math.max(target.hold, T + 0.14);
            fx.shoot({ x: c.x, y: 2.1, z: c.z }, () => chestOf(target), { dur: 0.12, arc: 0 });
          }
          break;
        }
        case 'place': {
          if (ev.card === 'tormenta') break;
          const t = loopOf(state).tiles.find((q) => q.x === ev.x && q.y === ev.y);
          if (t) addTile(t, true);
          const c = blockCenter(ev.x, ev.y);
          addRing(c.x, c.z);
          fx.burst(c.x, 0.3, c.z, {
            n: 14,
            color: 0xe9d9a6,
            speed: 2.2,
            size: 0.1,
            life: 0.6,
            g: 3,
          });
          refreshVariants(true);
          break;
        }
        case 'tileDestroyed':
          destroyTile(ev);
          break;
        case 'lap':
          if (fire) fire.boost = 1;
          break;
        case 'heroDeath': {
          const attack = previous?.type === 'hit' && previous.from === 'guardian'
            ? guardEnt?.attacks.at(-1) : null;
          if (attack) attack.lethal = true;
          else if (heroEnt.deadT < 0) heroEnt.deadT = 0;
          break;
        }
        case 'heal': {
          if (ev.to === 'hero') {
            const p = heroPos();
            fx.rise(p.x, 0.2, p.z, { n: 9, color: 0x7dffa0 });
            if (ev.amount >= 0.5) floatText(p.x, headY(), p.z, '+' + fmtNum(ev.amount), 'dmg-heal');
            if (ev.x !== undefined) {
              const c = blockCenter(ev.x, ev.y);
              fx.rise(c.x, 0.5, c.z, { n: 8, color: 0xfff0a0, radius: 0.6 });
            }
            if (ev.source === 'aliento')
              fx.ring(p.x, 0.3, p.z, { n: 20, color: 0x7dffa0, speed: 3 });
          } else {
            const e = entOf(ev.to);
            if (e) {
              const p = chestOf(e);
              fx.rise(p.x, 0.1, p.z, { n: 9, color: 0x9dff6a, radius: 0.3 });
              floatText(p.x, p.y + 0.4, p.z, '+' + fmtNum(ev.amount), 'dmg-heal');
              const src = creatures.get(ev.id);
              if (src) {
                src.cast = 0;
                src.healed = true;
                fx.stream(chestOf(src), p, { n: 8, color: 0x6bff9a });
              }
            }
          }
          break;
        }
        case 'poison':
          // el tinte y las burbujas se dibujan a partir de state.hero.poison
          if (ev.ticksLeft > 0) {
            const p = heroPos();
            fx.burst(p.x, headY() * 0.6, p.z, {
              n: 8,
              color: 0x9bd64a,
              speed: 1.4,
              size: 0.1,
              life: 0.7,
              g: -1,
            });
          }
          break;
        case 'steal': {
          const e = creatures.get(ev.id);
          if (e) fx.stream(heroChest(), chestOf(e), { n: 8, color: 0xffd24a });
          break;
        }
        case 'recover': {
          const p = heroChest();
          fx.rise(p.x, 0.3, p.z, { n: 10, color: 0xffd24a });
          break;
        }
        case 'buff': {
          const c = blockCenter(ev.x, ev.y);
          fx.ring(c.x, 0.5, c.z, { n: 20, color: 0xffd24a, speed: 3.2, life: 0.7 });
          sanctT = 1;
          const p = heroPos();
          fx.rise(p.x, 0.2, p.z, { n: 12, color: 0xffd24a, radius: 0.5 });
          floatText(p.x, headY() + 0.2, p.z, '+20 % daño', 'dmg-buff');
          break;
        }
        case 'levelUp': {
          const p = heroPos();
          fx.ring(p.x, 0.3, p.z, { n: 28, color: 0xffd24a, speed: 5, size: 0.12, life: 0.8 });
          fx.rise(p.x, 0.2, p.z, { n: 24, color: 0xfff0a0, radius: 0.6, speed: 2.4, life: 1.2 });
          fx.burst(p.x, headY() * 0.5, p.z, {
            n: 24,
            color: 0xffd24a,
            speed: 4,
            size: 0.1,
            life: 1.0,
            g: 2,
          });
          addRing(p.x, p.z, 0xffd24a);
          floatText(p.x, headY() + 0.4, p.z, `¡Nivel ${ev.level}!`, 'dmg-level');
          break;
        }
        case 'traitPicked': {
          const p = heroPos();
          fx.burst(p.x, headY() * 0.6, p.z, {
            n: 14,
            color: 0xc26bff,
            speed: 3,
            size: 0.09,
            life: 0.8,
            g: 1,
          });
          break;
        }
        default:
      }
    }
  }

  // ---- Cámara ----
  // Acercamiento fijo: el mapa no tiene que caber en pantalla, se recorre. La cámara sigue
  // al héroe hasta que el jugador la mueve.
  const BLOCK_PX = 60; // ancho de un bloque en pantalla, igual en móvil y escritorio
  let target = { x: 0, z: 0 };
  let following = true;
  let holdFollow = false; // con una carta elegida el mapa no se mueve solo
  let distance = 40;

  const heroPoint = () => {
    const p = heroWorldPos(state);
    return { x: p.x * BLOCK, z: p.y * BLOCK };
  };

  function placeCamera() {
    // El sol acompaña a la vista para que las sombras sigan nítidas en todo el mundo
    sun.position.set(target.x - 14, 26, target.z + 14);
    sun.target.position.set(target.x, 0, target.z);
    sun.target.updateMatrixWorld();
    const tilt = (TILT * Math.PI) / 180;
    camera.position.set(
      target.x,
      Math.sin(tilt) * distance,
      target.z + Math.cos(tilt) * distance,
    );
    camera.lookAt(target.x, 0, target.z);
    camera.updateMatrixWorld(true);
  }

  function relayout() {
    if (!state) return;
    const { w, h, padTop, padBottom } = layout;
    distance = followDistance({ viewHeight: h, blockPx: BLOCK_PX, fovDeg: FOV });
    camera.aspect = w / h;
    camera.fov = FOV;
    camera.up.set(0, 1, 0);
    // El punto mirado queda centrado en la zona libre entre las dos barras
    camera.setViewOffset(w, h, 0, (padBottom - padTop) / 2, w, h);
    camera.updateProjectionMatrix();
    placeCamera();
    scene.fog.near = distance * 0.95 + 8;
    scene.fog.far = distance * 0.95 + 70;
    charScale = Math.max(1.1, Math.min(1.7, 36 / (BLOCK_PX / BLOCK)));
  }

  function followHero(dt) {
    if (!following || holdFollow) return;
    const hero = heroPoint();
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * dt);
    target = { x: target.x + (hero.x - target.x) * k, z: target.z + (hero.z - target.z) * k };
    placeCamera();
  }

  // Arrastre en píxeles: el suelo sigue al dedo
  function panBy(dx, dy) {
    if (!state) return;
    const move = groundPan(dx, dy, {
      distance,
      viewHeight: layout.h,
      fovDeg: FOV,
      tiltDeg: TILT,
    });
    following = false;
    // Se puede recorrer el mundo entero; el origen es el mapa del héroe
    const { left, top, width, height } = worldBounds(worldLoops[state.loopIndex]);
    target = clampTarget(
      { x: target.x + move.x, z: target.z + move.z },
      width,
      height,
      left,
      top,
    );
    placeCamera();
  }

  function centerOnHero() {
    following = true;
    target = heroPoint();
    placeCamera();
  }

  function lookAtBlock(x, y) {
    following = false;
    target = { x: (x + 0.5) * BLOCK, z: (y + 0.5) * BLOCK };
    placeCamera();
  }

  function resize(w, h) {
    layout.w = Math.max(1, w);
    layout.h = Math.max(1, h);
    renderer.setSize(layout.w, layout.h, false);
    relayout();
    overview.layout(layout.w, layout.h, layout.padTop);
  }
  function setPadding(top, bottom) {
    layout.padTop = top;
    layout.padBottom = bottom;
    relayout();
    overview.layout(layout.w, layout.h, layout.padTop);
  }

  // Vista general del mundo: sustituye a la escena de la partida mientras está abierta
  function setOverview(on) {
    overviewOn = on;
    if (on) overview.show(state);
    else overview.hide();
  }

  function cityView() {
    city ??= createCityView({ labelsEl: document.getElementById('cityLabels') });
    return city;
  }
  function setCity(on) {
    cityView();
    cityOn = on;
  }

  // ---- Bloques resaltados y selección ----
  const frameGeo = (() => {
    const w = 1.86;
    const t = 0.14;
    const mk = (bw, bd, x, z) => {
      const g = new THREE.BoxGeometry(bw, 0.01, bd).toNonIndexed();
      g.translate(x, 0, z);
      g.deleteAttribute('uv');
      const n = g.attributes.position.count;
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      return g;
    };
    return mergeGeos([
      mk(w, t, 0, -w / 2),
      mk(w, t, 0, w / 2),
      mk(t, w, -w / 2, 0),
      mk(t, w, w / 2, 0),
    ]);
  })();
  const fillGeo = new THREE.PlaneGeometry(1.8, 1.8).rotateX(-Math.PI / 2);
  const hlFillMat = new THREE.MeshBasicMaterial({
    color: 0xffc41f,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    toneMapped: false,
  });
  const hlFrameMat = new THREE.MeshBasicMaterial({
    color: 0xfff2b8,
    vertexColors: true,
    depthWrite: false,
    toneMapped: false,
  });
  const MAX_HL = WORLD_MAP.width * WORLD_MAP.height; // un resaltado por bloque del mapa
  const hlFill = new THREE.InstancedMesh(fillGeo, hlFillMat, MAX_HL);
  const hlFrame = new THREE.InstancedMesh(frameGeo, hlFrameMat, MAX_HL);
  hlFill.count = hlFrame.count = 0;
  hlFill.frustumCulled = hlFrame.frustumCulled = false;
  hlFill.renderOrder = 5;
  hlFrame.renderOrder = 6;
  scene.add(hlFill, hlFrame);
  const hoverMesh = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  hoverMesh.visible = false;
  hoverMesh.renderOrder = 7;
  scene.add(hoverMesh);

  function cellTop(bx, by) {
    if (loopOf(state).map.path.some((c) => c.x === bx && c.y === by)) return PATH_TOP + 0.04;
    let m = 0;
    for (const t of blockTiles(bx, by))
      m = Math.max(m, groundTops[(t.y + PAD) * GW + (t.x + PAD)] || 0);
    return m + 0.03;
  }

  // cells: bloques [{x, y}]; kind: id de la carta (la Tormenta resalta en rojo)
  function setHighlights(cells, kind = null) {
    hoverMesh.visible = false;
    holdFollow = !!cells;
    if (!cells || !cells.length) {
      hlFill.count = hlFrame.count = 0;
      return;
    }
    hlFillMat.color.set(kind === 'tormenta' ? 0xff5a3a : 0xffc41f);
    hlFrameMat.color.set(kind === 'tormenta' ? 0xffc8b8 : 0xfff2b8);
    const n = Math.min(cells.length, MAX_HL);
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      const p = blockCenter(c.x, c.y);
      tmpM.makeTranslation(p.x, cellTop(c.x, c.y), p.z);
      hlFill.setMatrixAt(i, tmpM);
      hlFrame.setMatrixAt(i, tmpM);
    }
    hlFill.count = hlFrame.count = n;
    hlFill.instanceMatrix.needsUpdate = true;
    hlFrame.instanceMatrix.needsUpdate = true;
  }

  function groundPoint(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((clientY - r.top) / r.height) * 2 - 1);
    rayCaster.setFromCamera({ x: nx, y: ny }, camera);
    const out = new THREE.Vector3();
    return rayCaster.ray.intersectPlane(groundPlane, out) ? out : null;
  }

  // Devuelve el BLOQUE válido que contiene el punto tocado o, si no hay, el más cercano
  // (con holgura mayor en táctil). point está en casillas del mundo.
  function pick(clientX, clientY, cells, touch) {
    const p = groundPoint(clientX, clientY);
    if (!p) return { cell: null, point: null };
    const point = { x: p.x, y: p.z };
    const b = worldToBlock(p.x, p.z);
    let best = null;
    let bestD = touch ? 1.9 : 1.35;
    for (const c of cells) {
      if (c.x === b.x && c.y === b.y) return { cell: c, point };
      const cc = blockCenter(c.x, c.y);
      const d = Math.hypot(cc.x - p.x, cc.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return { cell: best, point };
  }

  function hover(clientX, clientY, cells) {
    if (!cells || !cells.length || clientX == null) {
      hoverMesh.visible = false;
      return;
    }
    const { cell } = pick(clientX, clientY, cells, false);
    if (!cell) {
      hoverMesh.visible = false;
      return;
    }
    const c = blockCenter(cell.x, cell.y);
    hoverMesh.position.set(c.x, cellTop(cell.x, cell.y) + 0.005, c.z);
    hoverMesh.visible = true;
  }

  // Centro de un bloque en píxeles del cliente
  function cellToScreen(bx, by) {
    const r = canvas.getBoundingClientRect();
    const c = blockCenter(bx, by);
    tmpV.set(c.x, PATH_TOP, c.z).project(camera);
    return { x: r.left + ((tmpV.x + 1) / 2) * r.width, y: r.top + ((1 - tmpV.y) / 2) * r.height };
  }

  // ---- Fotograma ----
  function updateFire(dt) {
    if (!fire) return;
    const amp = reducedMotion ? 0.25 : 1;
    fire.boost = Math.max(0, fire.boost - dt * 1.5);
    const bs = 1 + fire.boost * 0.5;
    for (const f of fire.flames) {
      const { h, i } = f.userData;
      const wob = 1 + (0.22 * Math.sin(T * 11 + i * 2) + 0.12 * Math.sin(T * 23 + i * 5)) * amp;
      f.scale.set(
        (1 + 0.1 * Math.sin(T * 9 + i)) * bs,
        wob * bs,
        (1 + 0.1 * Math.cos(T * 8 + i)) * bs,
      );
      f.position.y = f.userData.y + (h * f.scale.y) / 2;
      f.rotation.y += dt * (2 + i);
    }
    fire.light.intensity =
      (14 + fire.boost * 10) *
      (1 + (0.16 * Math.sin(T * 13) + 0.1 * Math.sin(T * 7.3 + 1) + 0.06 * Math.sin(T * 31)) * amp);
    fire.glow.material.opacity = 0.8 + 0.2 * Math.sin(T * 9) * amp;
    for (const s of fire.sparks) {
      if (reducedMotion) {
        s.visible = false;
        continue;
      }
      const k = (T * 0.55 + s.userData.seed) % 1;
      s.position.set(
        Math.sin(T * 2 + s.userData.seed * 20) * 0.15 + s.userData.drift * 0.12 * k,
        0.45 + k * 1.3,
        Math.cos(T * 1.7 + s.userData.seed * 17) * 0.15,
      );
      s.scale.setScalar(1 - k);
    }
  }

  function updateHero(dt, alpha, maxHp) {
    const e = heroEnt;
    const st = state;
    const cur = heroWorldPos(st);
    const hx = lerp(prev.x, cur.x, alpha) * BLOCK;
    const hz = lerp(prev.y, cur.y, alpha) * BLOCK;
    const spd = dt > 0 ? Math.hypot(hx - lastHero.x, hz - lastHero.y) / dt : 0;
    lastHero = { x: hx, y: hz };
    const m = e.model;
    const centered = !st.hero.link && Number.isInteger(st.hero.pathPos); // en el enlace no pelea
    const fighting = centered && loopOf(st).creatures.some((c) => c.pathIndex === st.hero.pathPos);
    const dead = e.deadT >= 0;

    e.runW += ((spd > 0.4 && !dead ? 1 : 0) - e.runW) * Math.min(1, dt * 14);
    e.slash += dt;
    e.flash = Math.max(0, e.flash - dt * 6);

    m.root.position.set(hx, PATH_TOP, hz);
    m.root.scale.setScalar(charScale * HERO_K);

    // Orientación
    let desired = Math.atan2(cur.dirX, cur.dirY);
    if (fighting) {
      const t =
        creatures.get(heroTargetId) ||
        [...creatures.values()].find((c) => !c.dying && c.pathIndex === st.hero.pathPos);
      if (t) desired = Math.atan2(t.pos.x - hx, t.pos.z - hz);
    }
    const foe = !fighting && bossView.entity(heroTargetId);
    if (foe) desired = Math.atan2(foe.pos.x - hx, foe.pos.z - hz);
    if (!dead) e.yaw = approachAngle(e.yaw, desired, 13, dt);
    m.root.rotation.y = e.yaw;

    // Pose: clips del rig (morir > atacar > andar > idle). El paso sigue la cadencia del guerrero
    // anterior: un ciclo de `andar` cada 2π / (5 + 1,3·velocidad) segundos.
    e.walkT += dt * m.walkDur * ((5 + spd * 1.3) / (Math.PI * 2));
    if (dead) {
      e.deadT += dt;
      m.setPose('morir', e.deadT, false);
    } else if (e.slash < m.attackTime) {
      m.setPose('atacar', e.slash * m.attackRate, false);
    } else if (e.runW > 0.5) {
      m.setPose('andar', e.walkT, true);
    } else {
      m.setPose('idle', reducedMotion ? 0 : T, true);
    }

    // Veneno (verde + burbujas), Santuario (dorado + aura) y destello al recibir golpe
    const venom = duelFoe(st)?.venom;
    const burning = venom?.source === 'quemadura' && !dead;
    const poisoned = !!(st.hero.poison || (venom && !burning)) && !dead;
    const buffed = st.hero.buffTicks > 0 && !dead;
    e.tp += dt;
    if ((poisoned || burning) && e.tp > 0.18) {
      e.tp = 0;
      if (poisoned) fx.bubble(hx, 0.4 * charScale, hz);
      if (burning) fx.bubble(hx, 0.4 * charScale, hz, 0xff9a3c);
    }
    e.tb += dt;
    if (buffed && e.tb > 0.35 && !reducedMotion) {
      e.tb = 0;
      fx.rise(hx, 0.1, hz, { n: 2, color: 0xffd24a, radius: 0.5, life: 0.8 });
    }
    sanctT = Math.max(0, sanctT - dt * 2);
    const pr = poisoned ? 0.16 + 0.05 * Math.sin(T * 6) : 0;
    const gold = buffed ? 0.055 + 0.03 * Math.sin(T * 5) : 0;
    e.mat.emissive.setRGB(e.flash * 0.8 + gold, e.flash * 0.12 + pr + gold * 0.8, e.flash * 0.1);
    e.aura.visible = buffed;
    if (buffed) {
      e.aura.position.set(hx, PATH_TOP + 0.05, hz);
      e.aura.material.opacity = 0.55 + 0.2 * Math.sin(T * 4);
      e.aura.scale.setScalar(1 + sanctT * 0.5);
    }

    // Barra de vida
    e.bar.visible = !dead;
    e.bar.position.set(hx, 1.45 * charScale * HERO_K + 0.1, hz);
    e.bar.quaternion.copy(camera.quaternion);
    e.bar.scale.setScalar(charScale * 1.2);
    setBar(e.bar, displayHeroHp() / Math.max(1, maxHp));
  }

  const GUARD_INFO = { size: 2.05, bar: 2.25, barW: 1.3 };
  const GUARD_COLOR = 0x8a8073;
  const GUARD_DEATH = 1.8; // s que dura la caída completa antes de desvanecerse
  function animateGuardianAttack(e, dt, maxHp) {
    const attack = e.attacks[0];
    if (!attack) return false;
    const before = attack.age;
    attack.age += dt;
    const contact = crossedContact(attack.kind, before, attack.age);
    if (attack.age < 0) poseGuardian(e.model, 'slamWindup', e.castDuration + attack.age, e.castDuration);
    else poseGuardian(e.model, attack.kind, contact ? GUARD_CONTACT[attack.kind] : attack.age);
    if (contact) {
      const heavy = attack.kind === 'slam';
      attack.impact();
      attack.impact = null;
      setBar(heroEnt.bar, displayHeroHp() / Math.max(1, maxHp));
      if (attack.lethal && heroEnt.deadT < 0) heroEnt.deadT = 0;
      // El héroe ya se ha dibujado para este fotograma: aplica también el material al contacto.
      const glow = heroEnt.mat.emissive;
      glow.setRGB(Math.max(glow.r, 0.8), Math.max(glow.g, 0.12), Math.max(glow.b, 0.1));
      const p = heavy ? heroChest() : e.model.hammerHead.localToWorld(tmpV.set(0, 0, 0.22));
      fx.burst(p.x, p.y, p.z, {
        n: heavy ? 18 : 10,
        color: 0xffd697,
        size: heavy ? 0.12 : 0.09,
        speed: heavy ? 3.6 : 2.6,
        life: 0.32,
        g: 4,
      });
      if (heavy) {
        flash = Math.max(flash, 0.23);
        fx.ring(p.x, PATH_TOP + 0.06, p.z, {
          n: 22, color: 0xf2bd79, speed: 4.8, size: 0.12, life: 0.45,
        });
      }
    }
    if (attack.age >= GUARD_RECOVERY[attack.kind]) e.attacks.shift();
    return true;
  }

  // Caballero provisional (los jefes de boss-data.js los dibuja boss-view.js)
  function updateGuardian(dt, speed, maxHp) {
    const guard = state.hero.link?.guard;
    const g = guard?.powers ? null : guard;
    const playback = dt * guardianPlayback(speed);
    if (!g) {
      // Vencido (o fuera del enlace): se le doblan las rodillas, cae de bruces y se desvanece
      const e = guardEnt;
      if (!e) return;
      // Un contraataque puede vencer al Guardián en el mismo tick que su golpe.
      if (e.attacks.some((attack) => attack.impact)) {
        animateGuardianAttack(e, playback, maxHp);
        return;
      }
      markDying(e);
      e.deadT += dt;
      const m = e.model;
      const root = m.root;
      const t = e.deadT;
      const buckle = easeOut(clamp01(t / 0.3));
      const fall = easeOut(clamp01((t - 0.3) / 0.5));
      const fade = clamp01((t - 1.25) / 0.5);
      root.position.set(e.pos.x, PATH_TOP, e.pos.z);
      root.rotation.y = e.yaw;
      root.scale.setScalar(charScale * e.info.size * CREATURE_K);
      poseGuardianFall(m, buckle, fall);
      if (t >= 0.28 && !e.dustKneel) {
        e.dustKneel = true;
        fx.burst(e.pos.x, PATH_TOP + 0.15, e.pos.z, {
          n: 10,
          color: 0x9a9285,
          speed: 1.2,
          size: 0.1,
          life: 0.6,
          g: 2,
        });
      }
      if (t >= 0.8 && !e.dustFall) {
        e.dustFall = true;
        fx.burst(e.pos.x, PATH_TOP + 0.3, e.pos.z, {
          n: 18,
          color: 0x8a8073,
          speed: 2,
          size: 0.13,
          life: 0.9,
          g: 3,
        });
        fx.ring(e.pos.x, PATH_TOP + 0.04, e.pos.z, {
          n: 16,
          color: 0x9a9285,
          speed: 2.4,
          size: 0.09,
          life: 0.55,
        });
      }
      // sin destello blanco: conserva sus colores y se desvanece al final
      e.mat.emissive.setScalar(0);
      if (fade > 0) {
        if (!e.mat.transparent) {
          e.mat.transparent = true;
          e.mat.needsUpdate = true;
        }
        e.mat.opacity = 1 - fade;
      }
      if (t >= GUARD_DEATH) {
        disposeEntity(e);
        guardEnt = null;
      }
      return;
    }
    if (guardEnt?.dying) {
      disposeEntity(guardEnt);
      guardEnt = null;
    }
    if (!guardEnt) {
      const mat = vertexMaterial();
      const model = createGuardianModel(mat);
      model.root.name = 'caballero';
      const info = GUARD_INFO;
      creaturesGroup.add(model.root);
      // Deja espacio delante del escudo para que se vean los dos duelistas.
      const b = guardianBlock(state);
      const d = heroWorldPos(state);
      const c = blockCenter(b.x, b.y);
      guardEnt = {
        id: 'guardian',
        kind: 'guardian',
        info,
        model,
        mat,
        bar: makeBar('creature', info.barW),
        color: GUARD_COLOR,
        flash: 0,
        attacks: [],
        healT: 9,
        healFlash: 0,
        castKind: null,
        castT: 9,
        castDuration: GUARDIAN.castTime,
        dying: false,
        deadT: 0,
        dustKneel: false,
        dustFall: false,
        yaw: 0,
        anchor: c,
        dirX: d.dirX,
        dirZ: d.dirY,
        pos: new THREE.Vector3(),
      };
    }
    const e = guardEnt;
    const m = e.model;
    const root = m.root;
    e.flash = Math.max(0, e.flash - dt * 6);
    e.healT += dt;
    e.healFlash = Math.max(0, e.healFlash - dt * 1.4);
    e.castT += playback;
    const scale = charScale * e.info.size * CREATURE_K;
    const gap = scale * GUARD_DUEL_GAP;
    e.pos.set(e.anchor.x + e.dirX * gap, PATH_TOP, e.anchor.z + e.dirZ * gap);
    e.yaw = approachAngle(e.yaw, Math.atan2(lastHero.x - e.pos.x, lastHero.y - e.pos.z), 8, dt);
    root.position.copy(e.pos);
    root.rotation.y = e.yaw;
    root.scale.setScalar(scale);

    if (e.castKind === 'slam' && (!e.attacks[0] || !e.attacks[0].impact)) {
      // La recuperación de un golpe anterior no debe tapar el nuevo aviso.
      e.attacks.shift();
      poseGuardian(m, 'slamWindup', e.castT, e.castDuration);
    } else if (!animateGuardianAttack(e, playback, maxHp)) {
      poseGuardian(m, 'idle', 0);
      const lifting = e.castKind === 'heal';
      const k = lifting
        ? easeOut(clamp01(e.castT / GUARDIAN.healCast))
        : 1 - easeOut(clamp01(e.healT / 1.1));
      m.body.position.y += 0.055 * k + Math.sin(T * 1.7) * 0.012;
      m.head.rotation.x -= 0.22 * k;
      m.armL.rotation.z -= 0.31 * k;
      m.armR.rotation.set(lerp(0.08, -1.33, k), 0, 0.58 * k);
      m.forearmR.rotation.x = lerp(-0.65, -0.44, k);
      m.tabard.rotation.x += Math.sin(T * 1.6) * 0.03;
    }

    const castGlow = e.castKind === 'heal' ? 0.08 + 0.04 * Math.sin(T * 8) : 0;
    const healGlow = Math.max(castGlow, e.healFlash * 0.2);
    // Golpe: destello blanco suave (es un jefe grande y debe conservar sus detalles);
    // cura: brillo verdoso suave
    const hitGlow = e.flash * 0.25;
    e.mat.emissive.setRGB(hitGlow + healGlow * 0.15, hitGlow + healGlow, hitGlow + healGlow * 0.3);
    const top = PATH_TOP + e.info.bar * scale + 0.15;
    e.bar.position.set(e.pos.x, top, e.pos.z);
    e.bar.quaternion.copy(camera.quaternion);
    e.bar.scale.setScalar(charScale * 1.2);
    const pendingCounter = e.attacks.reduce((hp, attack) =>
      hp + (attack.impact ? attack.counter ?? 0 : 0), 0);
    setBar(e.bar, (g.hp + pendingCounter) / g.maxHp);
  }

  function poseWolf(m, id, lunge) {
    const fightK = lunge < 0.6 ? 2 : 1;
    m.legs.forEach((leg, i) => {
      leg.rotation.x =
        Math.sin(T * 7 * fightK + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.5 : 0)) * 0.12 * fightK;
    });
    m.tail.rotation.y = Math.sin(T * 5 + id) * 0.4;
    m.body.position.y = Math.abs(Math.sin(T * 3 + id)) * 0.01;
    const k = lunge < 0.3 ? Math.sin((lunge / 0.3) * Math.PI) : 0;
    m.body.position.z = k * 0.3;
    m.head.rotation.x = k * 0.7;
    m.body.rotation.x = -k * 0.12;
  }
  function poseWolfFall(m, f) {
    m.body.rotation.z = (Math.PI / 2) * f;
    m.body.position.y = 0.2 * f;
    m.head.rotation.x = 0.4 * f;
  }

  // Pose de una criatura del laboratorio. `lag`: s que el dibujo va por detrás del último tick
  function poseRig(e, lag) {
    const { model: m, cell } = e;
    const { fightBlock } = state.hero;
    const steps = Math.abs(e.pathIndex - fightBlock);
    const inFight =
      state.status === 'running' &&
      fightBlock !== null &&
      (steps === 0 ||
        (e.kind === 'arquero' && (steps === 1 || steps === loopOf(state).map.path.length - 1)));
    if (!inFight) e.swung = e.healed = false;
    const length = m.duracion('atacar');
    const swing = { cd: cell.cd + lag, period: 1 / cell.aps, swung: e.swung };
    if (e.healed) swing.heal = (CREATURE_VALUES.cultistEveryTicks - cell.skillCd) * TICK_SECONDS - lag;
    const t = inFight ? attackPose(swing, m.look.contact, length) : null;
    if (t !== null) m.setPose('atacar', t, false);
    else m.setPose('idle', reducedMotion ? 0 : T + e.id * 0.37, true);
    if (m.gem) {
      m.gem.visible = !!cell.loot;
      m.gem.rotation.y = T * 2;
      m.gem.position.y = m.gemY + Math.sin(T * 3) * 0.04;
    }
  }
  const RIG_FALL = 0.8; // s que dura la caída; después se desvanece

  function updateCreatures(dt, alpha) {
    const lag = (1 - alpha) * TICK_SECONDS;
    const st = state;
    const alive = new Map();
    const perBlock = new Map();
    for (const c of loopOf(st).creatures) {
      alive.set(c.id, c);
      let e = creatures.get(c.id);
      if (!e) e = addCreature(c, true);
      e.ratio = c.hp / c.maxHp;
      const n = perBlock.get(c.pathIndex) || 0;
      perBlock.set(c.pathIndex, n + 1);
      e.slot = n;
      e.pathIndex = c.pathIndex;
      e.cell = c;
    }
    for (const e of creatures.values()) e.slotN = perBlock.get(e.pathIndex) || 1;
    for (const e of creatures.values()) {
      if (!alive.has(e.id) && !e.dying && T >= e.hold) markDying(e);
    }
    const n = loopOf(st).map.path.length;
    for (const e of [...creatures.values()]) {
      const root = e.model.root;
      const m = e.model;
      const kind = e.kind;
      let dirX = 0;
      let dirZ = 1;
      const a = loopOf(st).map.path[e.pathIndex % n];
      const b = loopOf(st).map.path[(e.pathIndex + 1) % n];
      if (a && b) {
        dirX = b.x - a.x;
        dirZ = b.y - a.y;
      }
      if (!e.dying && alive.has(e.id)) {
        // Hasta 5 criaturas repartidas dentro del bloque, alrededor del centro (donde está el héroe)
        const c0 = a ? blockCenter(a.x, a.y) : { x: e.pos.x, z: e.pos.z };
        const slots = creatureSlots(e.slotN || 1, dirX, dirZ);
        const sl = slots[e.slot ?? 0] || { x: 0, z: 0 };
        const k = 1 - Math.exp(-dt * 9);
        e.pos.x = lerp(e.pos.x, c0.x + sl.x, k);
        e.pos.z = lerp(e.pos.z, c0.z + sl.z, k);
      }
      e.pos.y = PATH_TOP;
      root.position.copy(e.pos);
      const hx = lastHero.x;
      const hz = lastHero.y;
      const near = Math.hypot(hx - e.pos.x, hz - e.pos.z) < 4.6;
      const desired = near ? Math.atan2(hx - e.pos.x, hz - e.pos.z) : Math.atan2(-dirX, -dirZ);
      if (!e.dying) e.yaw = approachAngle(e.yaw, desired, 8, dt);
      root.rotation.y = e.yaw;
      e.popT = Math.min(1, e.popT + dt / 0.4);
      e.flash = Math.max(0, e.flash - dt * 6);
      e.lunge += dt;
      e.cast += dt;
      const sizeMul = e.info.size * CREATURE_K;
      root.scale.setScalar(charScale * sizeMul * Math.max(0.001, easeOutBack(e.popT)));
      e.mat.emissive.setScalar(e.flash * 0.7);

      const id = e.id;
      if (m.look) {
        if (!e.dying && e.cell) poseRig(e, lag);
      } else if (kind === 'arana') {
        const fightK = e.lunge < 0.5 ? 1.8 : 0.6;
        for (const leg of m.legs) {
          const u = leg.userData;
          const ph = T * 9 + u.idx * 1.9 + (u.side > 0 ? 0 : Math.PI);
          leg.rotation.y = u.base * u.side + Math.sin(ph) * 0.14 * fightK;
          leg.rotation.z = Math.max(0, Math.sin(ph + 1)) * 0.12 * u.side * fightK;
        }
        m.body.position.y = Math.sin(T * 6 + id) * 0.012;
        m.body.position.z = e.lunge < 0.25 ? Math.sin((e.lunge / 0.25) * Math.PI) * 0.22 : 0;
        m.body.rotation.x = e.lunge < 0.25 ? -Math.sin((e.lunge / 0.25) * Math.PI) * 0.25 : 0;
      } else if (kind === 'lobo') {
        poseWolf(m, id, e.lunge);
      } else if (kind === 'sapo') {
        m.sac.scale.setScalar(1 + 0.22 * Math.sin(T * 3 + id) + (e.cast < 0.4 ? 0.5 : 0));
        const k = e.lunge < 0.35 ? Math.sin((e.lunge / 0.35) * Math.PI) : 0;
        m.body.position.y = k * 0.28;
        m.body.position.z = k * 0.2;
        m.body.scale.set(1 - k * 0.1, 1 + k * 0.15, 1 - k * 0.1);
        m.legs.forEach(
          (leg, i) => (leg.rotation.x = (i < 2 ? -k * 0.8 : k * 0.4) + Math.sin(T * 2 + id) * 0.04),
        );
      } else {
        // bípedos: esqueleto, bandido, arquero, cultista
        const rest = kind === 'cultista' ? -0.4 : -0.9;
        m.body.rotation.z = Math.sin(T * 2 + id) * 0.03;
        m.legL.rotation.x = Math.sin(T * 2 + id) * 0.06;
        m.legR.rotation.x = -Math.sin(T * 2 + id) * 0.06;
        if (kind === 'arquero') {
          m.armL.rotation.x = -1.35 + Math.sin(T * 2 + id) * 0.04;
          const k = e.lunge / 0.55;
          if (e.lunge < 0.55) {
            // tensa la cuerda (atrás) y suelta (adelante)
            const draw = k < 0.65 ? easeOut(k / 0.65) : 1 - clamp01((k - 0.65) / 0.35);
            m.armR.rotation.x = -1.2 - draw * 0.35;
            m.armR.position.z = -draw * 0.12;
            m.body.position.z = k > 0.65 ? -0.06 * (1 - (k - 0.65) / 0.35) : 0;
          } else {
            m.armR.rotation.x = -1.2 + Math.sin(T * 2.4 + id) * 0.04;
            m.armR.position.z = 0;
            m.body.position.z = 0;
          }
        } else if (kind === 'cultista') {
          m.body.position.y = Math.sin(T * 2.2 + id) * 0.035;
          const casting = e.cast < 0.8;
          const k = casting ? Math.sin((e.cast / 0.8) * Math.PI) : 0;
          m.armR.rotation.x = lerp(rest + Math.sin(T * 1.9 + id) * 0.05, -2.3, k);
          m.armL.rotation.x = lerp(-0.3, -2.0, k);
          m.orb.scale.setScalar(1 + 0.15 * Math.sin(T * 5 + id) + k * 1.1);
          if (e.lunge < 0.4) {
            const q = e.lunge / 0.4;
            m.body.position.z = Math.sin(q * Math.PI) * 0.08;
          } else if (!casting) m.body.position.z = 0;
        } else {
          m.armL.rotation.x = -0.25 + Math.sin(T * 2.4 + id) * 0.08;
          if (e.lunge < 0.4) {
            const k = e.lunge / 0.4;
            m.armR.rotation.x =
              k < 0.35
                ? lerp(rest, -2.5, easeOut(k / 0.35))
                : lerp(-2.5, -0.1, easeOut((k - 0.35) / 0.65));
            m.body.position.z = Math.sin(k * Math.PI) * 0.1;
          } else {
            m.armR.rotation.x = rest + Math.sin(T * 1.9 + id) * 0.06;
            m.body.position.z = 0;
          }
          if (kind === 'bandido') {
            m.gem.visible = !!e.cell?.loot && !e.dying;
            m.gem.rotation.y = T * 2;
            m.gem.position.y = 1.45 + Math.sin(T * 3) * 0.04;
          }
        }
      }

      if (e.dying) {
        e.deadT += dt;
        const k = clamp01(e.deadT / (m.look ? RIG_FALL * 1.5 : 0.85));
        const f = easeOut(clamp01(k * 1.4));
        if (m.look) {
          m.setPose('morir', m.duracion('morir') * clamp01(e.deadT / RIG_FALL), false);
          if (m.gem) m.gem.visible = false;
        } else if (kind === 'arana') {
          m.body.rotation.z = Math.PI * f;
          m.body.position.y = 0.34 * f;
          for (const leg of m.legs) leg.rotation.z = leg.userData.side * -0.9 * f;
        } else if (kind === 'lobo') {
          poseWolfFall(m, f);
        } else if (kind === 'sapo') {
          m.body.rotation.z = Math.PI * f;
          m.body.position.y = 0.3 * f;
          m.body.scale.set(1, 1, 1);
        } else {
          m.body.rotation.x = (-Math.PI / 2) * f;
          m.body.position.y = 0.12 * f;
          m.body.position.z = -0.3 * f;
          m.legL.rotation.x = 0.3 * f;
          m.legR.rotation.x = -0.2 * f;
          m.armR.rotation.x = 0.4 * f;
          if (m.gem) m.gem.visible = false;
          if (m.orb) m.orb.visible = false;
        }
        const fade = m.look ? clamp01(k * 3 - 2) : clamp01((k - 0.5) / 0.5);
        if (fade > 0) {
          for (const mat of [e.mat, ...(m.materiales ?? [])]) {
            if (!mat.transparent) {
              mat.transparent = true;
              mat.needsUpdate = true;
            }
            mat.opacity = 1 - fade;
          }
        }
        if (k >= 1) {
          disposeEntity(e);
          creatures.delete(e.id);
        }
        continue;
      }
      // Las barras se escalonan en altura para que no se tapen entre sí
      e.bar.position.set(
        e.pos.x,
        e.info.bar * charScale * sizeMul + 0.08 + (e.slot ?? 0) * 0.17 * charScale,
        e.pos.z,
      );
      e.bar.quaternion.copy(camera.quaternion);
      e.bar.scale.setScalar(charScale);
      setBar(e.bar, e.ratio);
    }
  }

  function updateTiles(dt) {
    const muted = bossFight()?.boss.muted;
    for (const t of tileEnts.values()) {
      t.mesh.material = muted && t.tile.card === muted ? matMuted : matTile;
      if (t.t < 1) {
        t.t = Math.min(1, t.t + dt / 0.5);
        t.group.scale.setScalar(Math.max(0.001, easeOutBack(t.t)));
      }
      for (const f of t.fx) f.update(dt);
    }
    for (let i = dyingTiles.length - 1; i >= 0; i--) {
      const t = dyingTiles[i];
      t.dyingT += dt;
      const k = clamp01(t.dyingT / 0.7);
      const s = k < 0.15 ? 1 + k * 0.6 : Math.max(0.001, (1 - (k - 0.15) / 0.85) * 1.09);
      t.group.scale.setScalar(s);
      t.group.rotation.z = Math.sin(k * 14) * 0.08 * (1 - k);
      t.group.position.y -= dt * 0.9 * k;
      if (k >= 1) {
        disposeTileEnt(t);
        dyingTiles.splice(i, 1);
      }
    }
  }

  function updateRings(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt / 0.6;
      const k = easeOut(clamp01(r.t));
      r.mesh.scale.setScalar(1 + k * 3);
      r.mesh.material.opacity = 1 - clamp01(r.t);
      if (r.t >= 1) {
        fxGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        rings.splice(i, 1);
      }
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.t += dt / 0.45;
      b.g.userData.mat.opacity = b.t < 0.25 ? 1 : Math.max(0, 1 - (b.t - 0.25) / 0.75);
      if (b.t >= 1) {
        removeBolt(b);
        bolts.splice(i, 1);
      }
    }
    for (let i = scorches.length - 1; i >= 0; i--) {
      const s = scorches[i];
      s.t += dt / 7;
      s.mesh.material.opacity = 0.55 * (1 - clamp01(s.t));
      if (s.t >= 1) {
        removeScorch(s);
        scorches.splice(i, 1);
      }
    }
  }

  function render(alpha, dt, maxHp = 100, speed = 1) {
    if (!state) return;
    if (cityOn) {
      renderer.toneMappingExposure = 0.95;
      renderer.render(city.scene, city.camera);
      return;
    }
    if (overviewOn) {
      renderer.toneMappingExposure = 0.95;
      overview.update(Math.min(dt, 0.1));
      renderer.render(overview.scene, overview.camera);
      return;
    }
    dt = Math.min(dt, 0.1);
    T += dt;
    runTimers(dt);
    followHero(dt);
    updateHero(dt, alpha, maxHp);
    updateCreatures(dt, alpha);
    flash = Math.max(0, flash - dt * 3.5);
    updateGuardian(dt, speed, maxHp);
    bossView.update(dt, { fight: bossFight(), alpha, speed });
    updateTiles(dt);
    updateRings(dt);
    updateFire(dt);
    fogOfWar.advance(dt);
    fx.update(dt);
    renderer.toneMappingExposure = 0.95 + flash * 1.8;
    hemi.intensity = 0.95 + flash * 1.2;
    const pulse = reducedMotion ? 0.5 : 0.42 + 0.16 * Math.sin(T * 4.5);
    hlFillMat.opacity = pulse;
    shake = shake < 0.01 ? 0 : shake * Math.exp(-dt * 10); // dura unos 0,3 s
    const { x, y } = camera.position;
    camera.position.x += Math.sin(T * 71) * shake;
    camera.position.y += Math.sin(T * 93) * shake;
    renderer.render(scene, camera);
    for (const { model } of warm) model.root.visible = false; // ya dibujadas
    camera.position.x = x;
    camera.position.y = y;
  }

  function dispose() {
    bossView.dispose();
    fx.dispose();
    overview.dispose();
    renderer.dispose();
  }

  return {
    loadRun,
    openLoop,
    beforeTick,
    handle,
    render,
    resize,
    setPadding,
    setHighlights,
    setOverview,
    setCity,
    cityView,
    panBy,
    centerOnHero,
    lookAtBlock,
    displayHeroHp,
    get following() {
      return following;
    },
    pick,
    hover,
    cellToScreen,
    dispose,
    info: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      highlights: hlFill.count,
      maps: mapsBuilt,
      overview: overviewOn,
      lockedLoops: lockedIds,
      revealing: overviewOn ? overview.revealing() : fogOfWar.revealing(),
      guardianModel: guardEnt?.model.root.name || null,
      boss: bossView.entity('boss')?.look.rig.nombre || null,
      creatures: [...creatures.values()].map((e) => [e.kind, e.model.look?.rig.nombre ?? 'clásico']),
    }),
    get charScale() {
      return charScale;
    },
  };
}
