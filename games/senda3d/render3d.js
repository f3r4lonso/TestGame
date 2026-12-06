// Mundo 3D de Senda Eterna: lee el estado de la simulación (nunca lo modifica) y lo dibuja.
// Cámara fija, suelo, camino, hoguera, héroe, criaturas, losetas, efectos.
import * as THREE from '../vendor/three/three.module.js';
import { fitCamera } from './framing.js';
import { heroWorldPos } from './sim/index.js';
import {
  assets,
  createHeroModel,
  createSpiderModel,
  createSkeletonModel,
  TILE_BUILDERS,
  vertexMaterial,
  mulberry32,
  merge as mergeGeos,
} from './models.js';

const PAD = 4; // casillas decorativas alrededor del mapa
const PATH_TOP = 0.17;
const FOV = 35;
const TILT = 55;
const FOG_COLOR = 0xa9c7b8;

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

// Colores de las losetas al colocarse: [suelo] o [base del camino, tapa del camino]
const GROUND_TINT = { pradera: 0x7fc455, montana: 0x7c7a72, bosque: 0x2f5a31 };
const TILE_SCALE = { montana: 1.35, bosque: 1.3, pradera: 1.1, cementerio: 1.05, nido: 1.05 };
const PATH_TINT = { cementerio: [0x4b4757, 0x5d586b], nido: [0x6a6670, 0x7b7784] };

export function createRenderer({ canvas, fxEl, reducedMotion = false }) {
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
  scene.add(new THREE.HemisphereLight(0xfff0d6, 0x4b6a4a, 0.95));
  const sun = new THREE.DirectionalLight(0xffefd0, 2.1);
  sun.castShadow = true;
  const sm = coarse ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera;
  sc.left = -27;
  sc.right = 27;
  sc.top = 21;
  sc.bottom = -21;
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

  // ---- Materiales compartidos ----
  const matGround = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const matDecor = vertexMaterial();
  const matTile = vertexMaterial();
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  const pebbleGeo = new THREE.IcosahedronGeometry(0.05, 0);
  const matPebble = new THREE.MeshLambertMaterial({ color: 0x9a948a, flatShading: true });

  // ---- Estado interno ----
  let state = null;
  let layout = { w: 1, h: 1, padTop: 0, padBottom: 0 };
  let charScale = 1;
  let T = 0;
  let groundTops = [];
  let groundMesh = null;
  let pathBase = null;
  let pathCap = null;
  let fire = null;
  let heroEnt = null;
  const creatures = new Map();
  const tileEnts = new Map();
  const rings = [];
  let prev = { x: 0, y: 0 };
  let lastHero = { x: 0, y: 0 };
  let heroTargetId = null;
  const tmpColor = new THREE.Color();
  const tmpM = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const tmpS = new THREE.Vector3();
  const rayCaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06);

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

  // ---- Construcción del mundo ----
  function disposeInstanced(group) {
    group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.userData?.ownsGeo) o.geometry.dispose();
      if (o.userData?.ownsMat) o.material.dispose();
    });
    group.clear();
  }

  function instanced(geo, mat, list, cast, receive = false) {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      mesh.setMatrixAt(i, list[i].m);
      if (list[i].c) mesh.setColorAt(i, list[i].c);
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
    };
  }

  function buildWorld(st) {
    disposeInstanced(world);
    const { width: W, height: H, path } = st.map;
    const seed = typeof st.seed === 'number' ? st.seed : 12345;
    const rand = mulberry32(seed * 7919 + 17);
    const pathAt = new Map(path.map((c, i) => [c.x + ',' + c.y, i]));
    const A = assets();

    // Distancia (Chebyshev) de cada casilla al camino
    const GW = W + PAD * 2;
    const GH = H + PAD * 2;
    const dist = new Uint8Array(GW * GH).fill(9);
    for (const c of path) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const gx = c.x + dx + PAD;
          const gy = c.y + dy + PAD;
          if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (d < dist[gy * GW + gx]) dist[gy * GW + gx] = d;
        }
      }
    }

    // Plano base oscuro que cierra los huecos y se pierde en la niebla
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0x2f5233 }),
    );
    base.position.set(W / 2, -0.35, H / 2);
    base.receiveShadow = true;
    base.userData = { ownsGeo: true, ownsMat: true };
    world.add(base);

    // Suelo
    groundTops = new Array(GW * GH).fill(0);
    const groundItems = [];
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const x = gx - PAD;
        const y = gy - PAD;
        const inside = x >= 0 && x < W && y >= 0 && y < H;
        const ring = inside ? 0 : Math.max(x < 0 ? -x : x - W + 1, y < 0 ? -y : y - H + 1, 0);
        const isPath = pathAt.has(x + ',' + y);
        const top = (rand() - 0.5) * 0.08 + (inside ? 0 : ring * 0.035 * rand());
        groundTops[gy * GW + gx] = top;
        const col = new THREE.Color();
        if (inside) {
          col.setHSL(
            0.27 + (rand() - 0.5) * 0.04,
            0.5 + (rand() - 0.5) * 0.1,
            0.3 + (rand() - 0.5) * 0.06 + ((x + y) % 2) * 0.016,
          );
        } else {
          col.setHSL(0.3 + (rand() - 0.5) * 0.03, 0.4, 0.2 + (rand() - 0.5) * 0.05 - ring * 0.01);
        }
        const k = isPath ? 0.0001 : 1;
        groundItems.push(item(x + 0.5, top, y + 0.5, 0, 0.985 * k, 0.7, 0.985 * k, null));
        groundItems[groundItems.length - 1].c = col;
      }
    }
    groundMesh = instanced(unitBox, matGround, groundItems, false, true);

    // Camino: losas de tierra elevadas con tapa más clara (borde visible)
    const baseItems = [];
    const capItems = [];
    const pebbleItems = [];
    path.forEach((c, i) => {
      const cb = new THREE.Color().setHSL(
        0.07 + (rand() - 0.5) * 0.015,
        0.38,
        0.17 + (rand() - 0.5) * 0.025,
      );
      const cc = new THREE.Color().setHSL(
        0.085 + (rand() - 0.5) * 0.015,
        0.42,
        0.3 + (rand() - 0.5) * 0.035,
      );
      baseItems.push(item(c.x + 0.5, PATH_TOP - 0.03, c.y + 0.5, 0, 1, 0.45, 1, null));
      baseItems[i].c = cb;
      capItems.push(item(c.x + 0.5, PATH_TOP, c.y + 0.5, 0, 0.84, 0.05, 0.84, null));
      capItems[i].c = cc;
      for (let p = 0; p < 2; p++) {
        pebbleItems.push(
          item(
            c.x + 0.5 + (rand() - 0.5) * 0.6,
            PATH_TOP + 0.015,
            c.y + 0.5 + (rand() - 0.5) * 0.6,
            rand() * 6,
            0.8 + rand() * 0.8,
            0.6,
            0.8 + rand() * 0.8,
            null,
          ),
        );
      }
    });
    pathBase = instanced(unitBox, matGround, baseItems, false, true);
    pathCap = instanced(unitBox, matGround, capItems, false, true);
    instanced(pebbleGeo, matPebble, pebbleItems, false, true);

    // Decorado (instanciado)
    const pines = [];
    const trees = [];
    const rocks = [];
    const tufts = [];
    const flowers = [[], [], []];
    const jit = () => (rand() - 0.5) * 0.6;
    const tint = (v = 0.12) => {
      const s = 1 + (rand() - 0.5) * v * 2;
      return new THREE.Color(s, s * (1 + (rand() - 0.5) * 0.06), s);
    };
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const x = gx - PAD;
        const y = gy - PAD;
        const top = groundTops[gy * GW + gx];
        const inside = x >= 0 && x < W && y >= 0 && y < H;
        const d = dist[gy * GW + gx];
        if (pathAt.has(x + ',' + y)) continue;
        if (!inside) {
          const ring = Math.max(x < 0 ? -x : x - W + 1, y < 0 ? -y : y - H + 1);
          const n = ring >= 3 ? 2 : 1;
          for (let t = 0; t < n; t++) {
            if (rand() > 0.85) continue;
            const r = rand();
            const s = 0.95 + rand() * 0.7 + ring * 0.08;
            const px = x + 0.5 + jit();
            const pz = y + 0.5 + jit();
            if (r < 0.55)
              pines.push(item(px, top, pz, rand() * 6, s, s * (0.9 + rand() * 0.4), s, tint()));
            else if (r < 0.8) trees.push(item(px, top, pz, rand() * 6, s, s, s, tint()));
            else rocks.push(item(px, top, pz, rand() * 6, s * 1.1, s, s * 1.1, tint(0.08)));
          }
        } else if (d >= 2) {
          const r = rand();
          if (r < 0.1)
            pines.push(
              item(
                x + 0.5 + jit() * 0.5,
                top,
                y + 0.5 + jit() * 0.5,
                rand() * 6,
                0.8,
                0.8 + rand() * 0.3,
                0.8,
                tint(),
              ),
            );
          else if (r < 0.15)
            trees.push(
              item(
                x + 0.5 + jit() * 0.5,
                top,
                y + 0.5 + jit() * 0.5,
                rand() * 6,
                0.75,
                0.75,
                0.75,
                tint(),
              ),
            );
          else if (r < 0.2)
            rocks.push(
              item(
                x + 0.5 + jit() * 0.5,
                top,
                y + 0.5 + jit() * 0.5,
                rand() * 6,
                0.7,
                0.7,
                0.7,
                tint(0.08),
              ),
            );
          const nt = Math.floor(rand() * 3);
          for (let t = 0; t < nt; t++)
            tufts.push(
              item(
                x + 0.5 + jit() * 1.4,
                top,
                y + 0.5 + jit() * 1.4,
                rand() * 6,
                1.5,
                1 + rand() * 0.8,
                1.5,
                tint(),
              ),
            );
          if (rand() < 0.14)
            flowers[Math.floor(rand() * 3)].push(
              item(x + 0.5 + jit() * 1.4, top, y + 0.5 + jit() * 1.4, 0, 1, 1, 1, null),
            );
        } else if (d === 1 && rand() < 0.3) {
          tufts.push(
            item(x + 0.5 + jit(), top, y + 0.5 + jit(), rand() * 6, 0.8, 0.8, 0.8, tint()),
          );
        }
      }
    }
    instanced(A.pine, matDecor, pines, true, true);
    instanced(A.tree, matDecor, trees, true, true);
    instanced(A.rock, matDecor, rocks, true, true);
    instanced(A.tuft, matDecor, tufts, false, false);
    flowers.forEach((l, i) => instanced(A.flowers[i], matDecor, l, false, false));

    buildCampfire(path[0]);

    // Luz solar centrada en el mapa
    sun.position.set(W / 2 - 14, 26, H / 2 + 14);
    sun.target.position.set(W / 2, 0, H / 2);
    sun.target.updateMatrixWorld();
  }

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,170,70,0.9)');
    gr.addColorStop(0.45, 'rgba(255,110,30,0.35)');
    gr.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  let glowTex = null;

  function buildCampfire(cell) {
    const A = assets();
    const g = new THREE.Group();
    g.position.set(cell.x + 0.5, PATH_TOP, cell.y + 0.5);
    const logMesh = new THREE.Mesh(A.logs, matDecor);
    logMesh.castShadow = true;
    const stones = new THREE.Mesh(A.stones, matDecor);
    stones.castShadow = true;
    g.add(logMesh, stones);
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
    const light = new THREE.PointLight(0xff9a3c, 14, 9, 2);
    light.position.y = 0.6;
    g.add(light);
    glowTex ??= glowTexture();
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    glow.position.y = 0.04;
    glow.userData = { ownsGeo: true, ownsMat: true }; // la textura es compartida y no se libera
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
    const model = createHeroModel(mat);
    creaturesGroup.add(model.root);
    const bar = makeBar('hero', 0.8);
    return { model, mat, bar, yaw: 0, phase: 0, runW: 0, slash: 9, flash: 0, deadT: -1 };
  }

  function disposeEntity(e) {
    creaturesGroup.remove(e.model.root);
    fxGroup.remove(e.bar);
    e.mat.dispose();
  }

  function resetEntities() {
    if (heroEnt) disposeEntity(heroEnt);
    for (const e of creatures.values()) disposeEntity(e);
    creatures.clear();
    for (const t of tileEnts.values()) {
      tilesGroup.remove(t.mesh);
      t.mesh.geometry.dispose();
    }
    tileEnts.clear();
    for (const r of rings) {
      fxGroup.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
    }
    rings.length = 0;
    heroEnt = makeHero();
    heroTargetId = null;
  }

  function addCreature(c, pop) {
    const mat = vertexMaterial();
    const model = c.kind === 'arana' ? createSpiderModel(mat) : createSkeletonModel(mat);
    creaturesGroup.add(model.root);
    const bar = makeBar('creature', c.kind === 'arana' ? 0.5 : 0.6);
    const ent = {
      id: c.id,
      kind: c.kind,
      model,
      mat,
      bar,
      ratio: c.hp / c.maxHp,
      popT: pop && !reducedMotion ? 0 : 1,
      flash: 0,
      lunge: 9,
      dying: false,
      deadT: 0,
      yaw: Math.random() * 6,
      pos: new THREE.Vector3(c.x + 0.5, PATH_TOP, c.y + 0.5),
      pathIndex: c.pathIndex,
    };
    creatures.set(c.id, ent);
    return ent;
  }

  function addTile(t, pop) {
    const geo = TILE_BUILDERS[t.card](t.x, t.y);
    const mesh = new THREE.Mesh(geo, matTile);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const onPath = t.pathIndex !== null && t.pathIndex !== undefined;
    const gi = (t.y + PAD) * (state.map.width + PAD * 2) + (t.x + PAD);
    const top = onPath ? PATH_TOP : groundTops[gi];
    mesh.position.set(t.x + 0.5, top, t.y + 0.5);
    mesh.rotation.y =
      ((t.x * 7 + t.y * 13) % 4) *
      (Math.PI / 2) *
      (t.card === 'cementerio' || t.card === 'nido' ? 0 : 1);
    tilesGroup.add(mesh);
    const base = TILE_SCALE[t.card] || 1;
    tileEnts.set(t.x + ',' + t.y, { mesh, base, t: pop && !reducedMotion ? 0 : 1 });
    mesh.scale.setScalar(!pop || reducedMotion ? base : 0.001);
    // Recolorear el suelo o la losa bajo la carta
    if (onPath) {
      const tint = PATH_TINT[t.card];
      if (tint && pathBase && pathCap) {
        pathBase.setColorAt(t.pathIndex, tmpColor.set(tint[0]));
        pathCap.setColorAt(t.pathIndex, tmpColor.set(tint[1]));
        pathBase.instanceColor.needsUpdate = true;
        pathCap.instanceColor.needsUpdate = true;
      }
    } else if (GROUND_TINT[t.card] && groundMesh) {
      groundMesh.setColorAt(gi, tmpColor.set(GROUND_TINT[t.card]));
      groundMesh.instanceColor.needsUpdate = true;
    }
  }

  function addRing(x, z, color = 0xffd24a) {
    if (reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 28).rotateX(-Math.PI / 2), mat);
    mesh.position.set(x, 0.22, z);
    fxGroup.add(mesh);
    rings.push({ mesh, t: 0 });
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

  // ---- API: carga y eventos ----
  function loadRun(st) {
    state = st;
    buildWorld(st);
    resetEntities();
    for (const t of st.tiles) addTile(t, false);
    for (const c of st.creatures) addCreature(c, false);
    prev = heroWorldPos(st);
    lastHero = { x: prev.x, y: prev.y };
    heroEnt.yaw = Math.atan2(prev.dirX, prev.dirY);
    if (fxEl) fxEl.replaceChildren();
    relayout();
  }

  function beforeTick(st) {
    prev = heroWorldPos(st);
  }

  function handle(events) {
    for (const ev of events) {
      switch (ev.type) {
        case 'hit': {
          if (ev.from === 'hero') {
            heroEnt.slash = 0;
            heroTargetId = ev.to;
          } else {
            const f = creatures.get(ev.from);
            if (f) f.lunge = 0;
          }
          if (ev.to === 'hero') {
            heroEnt.flash = 1;
            const p = heroEnt.model.root.position;
            floatText(p.x, 1.6 * charScale * HERO_K, p.z, '-' + ev.amount, 'dmg-hurt');
          } else {
            const e = creatures.get(ev.to);
            if (e) {
              e.flash = 1;
              floatText(
                e.pos.x,
                1.0 * charScale * CREATURE_K,
                e.pos.z,
                String(ev.amount),
                'dmg-hit',
              );
            }
          }
          break;
        }
        case 'death': {
          const e = creatures.get(ev.id);
          if (e) {
            e.dying = true;
            e.bar.visible = false;
          }
          break;
        }
        case 'place': {
          const t = state.tiles.find((q) => q.x === ev.x && q.y === ev.y);
          if (t) addTile(t, true);
          addRing(ev.x + 0.5, ev.y + 0.5);
          break;
        }
        case 'lap':
          if (fire) fire.boost = 1;
          break;
        case 'heroDeath':
          if (heroEnt.deadT < 0) heroEnt.deadT = 0;
          break;
        default:
      }
    }
  }

  // ---- Cámara ----
  function relayout() {
    if (!state) return;
    const { w, h, padTop, padBottom } = layout;
    const aspect = w / h;
    const fit = fitCamera({
      aspect,
      viewHeight: h,
      fovDeg: FOV,
      tiltDeg: TILT,
      width: state.map.width,
      height: state.map.height,
      margin: 0.9,
      topHeight: 1.3,
      padTop,
      padBottom,
    });
    camera.aspect = aspect;
    camera.fov = FOV;
    camera.position.set(...fit.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...fit.target);
    camera.setViewOffset(w, h, 0, fit.offsetY, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    scene.fog.near = fit.distance * 0.95 + 8;
    scene.fog.far = fit.distance * 0.95 + 70;
    const tanH = Math.tan((FOV * Math.PI) / 360);
    const pxPerTile = h / (2 * fit.distance * tanH);
    charScale = Math.max(1.1, Math.min(1.7, 36 / pxPerTile));
  }

  function resize(w, h) {
    layout.w = Math.max(1, w);
    layout.h = Math.max(1, h);
    renderer.setSize(layout.w, layout.h, false);
    relayout();
  }
  function setPadding(top, bottom) {
    layout.padTop = top;
    layout.padBottom = bottom;
    relayout();
  }

  // ---- Casillas resaltadas y selección ----
  const frameGeo = (() => {
    const w = 0.92;
    const t = 0.09;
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
  const fillGeo = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2);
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
  const hlFill = new THREE.InstancedMesh(fillGeo, hlFillMat, 700);
  const hlFrame = new THREE.InstancedMesh(frameGeo, hlFrameMat, 700);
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
  let hlSet = new Set();

  function cellTop(x, y) {
    if (state.map.path.some((c) => c.x === x && c.y === y)) return PATH_TOP + 0.04;
    const gi = (y + PAD) * (state.map.width + PAD * 2) + (x + PAD);
    return (groundTops[gi] || 0) + 0.03;
  }

  function setHighlights(cells) {
    hlSet = new Set();
    hoverMesh.visible = false;
    if (!cells || !cells.length) {
      hlFill.count = hlFrame.count = 0;
      return;
    }
    cells.forEach((c, i) => {
      hlSet.add(c.x + ',' + c.y);
      tmpM.makeTranslation(c.x + 0.5, cellTop(c.x, c.y), c.y + 0.5);
      hlFill.setMatrixAt(i, tmpM);
      hlFrame.setMatrixAt(i, tmpM);
    });
    hlFill.count = hlFrame.count = cells.length;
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

  // Devuelve la casilla válida más cercana al punto tocado (con holgura mayor en táctil)
  function pick(clientX, clientY, cells, touch) {
    const p = groundPoint(clientX, clientY);
    if (!p) return { cell: null, point: null };
    const point = { x: p.x, y: p.z };
    let best = null;
    let bestD = touch ? 0.85 : 0.6;
    const cx = Math.floor(p.x);
    const cy = Math.floor(p.z);
    for (const c of cells) {
      if (c.x === cx && c.y === cy) return { cell: c, point };
      const d = Math.hypot(c.x + 0.5 - p.x, c.y + 0.5 - p.z);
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
    hoverMesh.position.set(cell.x + 0.5, cellTop(cell.x, cell.y) + 0.005, cell.y + 0.5);
    hoverMesh.visible = true;
  }

  function cellToScreen(x, y) {
    const r = canvas.getBoundingClientRect();
    tmpV.set(x + 0.5, PATH_TOP, y + 0.5).project(camera);
    return { x: r.left + ((tmpV.x + 1) / 2) * r.width, y: r.top + ((1 - tmpV.y) / 2) * r.height };
  }

  // ---- Fotograma ----
  // Ángulos (grados) de cada criatura según cuántas hay en la casilla; 0 = delante del héroe
  const RING_ANGLES = [[0], [0], [-55, 55], [0, 120, -120], [-45, 45, 135, -135]];
  const HERO_K = 1.5; // el guerrero se dibuja 1,5 veces mayor
  const CREATURE_K = 1.4;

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
    const hx = lerp(prev.x, cur.x, alpha);
    const hz = lerp(prev.y, cur.y, alpha);
    const spd = dt > 0 ? Math.hypot(hx - lastHero.x, hz - lastHero.y) / dt : 0;
    lastHero = { x: hx, y: hz };
    const m = e.model;
    const centered = Number.isInteger(st.hero.pathPos);
    const fighting = centered && st.creatures.some((c) => c.pathIndex === st.hero.pathPos);
    const dead = e.deadT >= 0;

    e.runW += ((spd > 0.4 && !dead ? 1 : 0) - e.runW) * Math.min(1, dt * 14);
    e.phase += dt * (5 + spd * 2.6);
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
    if (!dead) e.yaw = approachAngle(e.yaw, desired, 13, dt);
    m.root.rotation.y = e.yaw;

    // Pose
    const run = e.runW;
    const s = Math.sin(e.phase);
    m.legL.rotation.x = s * 0.9 * run;
    m.legR.rotation.x = -s * 0.9 * run;
    let armR = -0.9 + Math.sin(e.phase + Math.PI) * 0.3 * run;
    let twist = 0;
    let lunge = 0;
    const SL = 0.34;
    if (e.slash < SL && !dead) {
      const k = e.slash / SL;
      if (k < 0.3) armR = lerp(-0.9, -2.6, easeOut(k / 0.3));
      else if (k < 0.55) armR = lerp(-2.6, -0.05, easeOut((k - 0.3) / 0.25));
      else armR = lerp(-0.05, -0.9, (k - 0.55) / 0.45);
      twist = Math.sin(k * Math.PI) * 0.35;
      lunge = Math.sin(k * Math.PI) * 0.1;
    }
    m.armR.rotation.x = armR;
    m.armL.rotation.x = -0.35 + Math.sin(e.phase) * 0.55 * run;
    m.body.rotation.y = twist;
    m.body.rotation.x = 0.16 * run;
    m.body.position.y = Math.abs(s) * 0.07 * run + Math.sin(T * 3) * 0.008 * (1 - run);
    m.body.position.z = lunge;

    if (dead) {
      e.deadT += dt;
      const k = easeOut(clamp01(e.deadT / 0.8));
      m.body.rotation.x = (-Math.PI / 2) * k;
      m.body.position.y = 0.18 * k;
      m.body.position.z = -0.25 * k;
      m.legL.rotation.x = 0.2 * k;
      m.legR.rotation.x = -0.1 * k;
      m.armR.rotation.x = -0.2;
      m.armL.rotation.x = 0.3;
    }

    // Destello al recibir golpe
    e.mat.emissive.setRGB(e.flash * 0.8, e.flash * 0.12, e.flash * 0.1);

    // Barra de vida
    e.bar.visible = !dead;
    e.bar.position.set(hx, 1.45 * charScale * HERO_K + 0.1, hz);
    e.bar.quaternion.copy(camera.quaternion);
    e.bar.scale.setScalar(charScale * 1.2);
    setBar(e.bar, st.hero.hp / Math.max(1, maxHp));
  }

  function updateCreatures(dt) {
    const st = state;
    // Alta/baja según el estado
    const alive = new Map();
    const perTile = new Map();
    for (const c of st.creatures) {
      alive.set(c.id, c);
      let e = creatures.get(c.id);
      if (!e) e = addCreature(c, true);
      e.ratio = c.hp / c.maxHp;
      const n = perTile.get(c.pathIndex) || 0;
      perTile.set(c.pathIndex, n + 1);
      e.slot = n;
      e.pathIndex = c.pathIndex;
      e.cell = c;
    }
    for (const e of creatures.values()) e.slotN = perTile.get(e.pathIndex) || 1;
    for (const e of creatures.values()) {
      if (!alive.has(e.id) && !e.dying) {
        e.dying = true;
        e.bar.visible = false;
      }
    }
    const n = st.map.path.length;
    for (const e of [...creatures.values()]) {
      const root = e.model.root;
      const m = e.model;
      let dirX = 0;
      let dirZ = 1;
      const a = st.map.path[e.pathIndex % n];
      const b = st.map.path[(e.pathIndex + 1) % n];
      if (a && b) {
        dirX = b.x - a.x;
        dirZ = b.y - a.y;
      }
      if (!e.dying) {
        // Anillo alrededor del centro de la casilla (el héroe está en el centro)
        const ang =
          (RING_ANGLES[Math.min(4, e.slotN || 1)][Math.min(3, e.slot ?? 0)] * Math.PI) / 180;
        const rad = e.slotN > 1 ? 0.44 : 0.4;
        const fwd = Math.cos(ang) * rad;
        const side = Math.sin(ang) * rad;
        const tx = (a ? a.x : e.pos.x) + 0.5 + dirX * fwd + -dirZ * side;
        const tz = (a ? a.y : e.pos.z) + 0.5 + dirZ * fwd + dirX * side;
        const k = 1 - Math.exp(-dt * 9);
        e.pos.x = lerp(e.pos.x, tx, k);
        e.pos.z = lerp(e.pos.z, tz, k);
      }
      e.pos.y = PATH_TOP;
      root.position.copy(e.pos);
      const hx = lastHero.x;
      const hz = lastHero.y;
      const near = Math.hypot(hx - e.pos.x, hz - e.pos.z) < 3.2;
      const desired = near ? Math.atan2(hx - e.pos.x, hz - e.pos.z) : Math.atan2(-dirX, -dirZ);
      if (!e.dying) e.yaw = approachAngle(e.yaw, desired, 8, dt);
      root.rotation.y = e.yaw;
      e.popT = Math.min(1, e.popT + dt / 0.4);
      e.flash = Math.max(0, e.flash - dt * 6);
      e.lunge += dt;
      const sizeMul = (e.kind === 'arana' ? 1.05 : 0.95) * CREATURE_K;
      root.scale.setScalar(charScale * sizeMul * Math.max(0.001, easeOutBack(e.popT)));
      e.mat.emissive.setScalar(e.flash * 0.7);

      if (e.kind === 'arana') {
        const fightK = e.lunge < 0.5 ? 1.8 : 0.6;
        for (const leg of m.legs) {
          const u = leg.userData;
          const ph = T * 9 + u.idx * 1.9 + (u.side > 0 ? 0 : Math.PI);
          leg.rotation.y = u.base * u.side + Math.sin(ph) * 0.14 * fightK;
          leg.rotation.z = Math.max(0, Math.sin(ph + 1)) * 0.12 * u.side * fightK;
        }
        m.body.position.y = Math.sin(T * 6 + e.id) * 0.012;
        m.body.position.z = e.lunge < 0.25 ? Math.sin((e.lunge / 0.25) * Math.PI) * 0.22 : 0;
        m.body.rotation.x = e.lunge < 0.25 ? -Math.sin((e.lunge / 0.25) * Math.PI) * 0.25 : 0;
      } else {
        m.body.rotation.z = Math.sin(T * 2 + e.id) * 0.03;
        m.legL.rotation.x = Math.sin(T * 2 + e.id) * 0.06;
        m.legR.rotation.x = -Math.sin(T * 2 + e.id) * 0.06;
        m.armL.rotation.x = -0.25 + Math.sin(T * 2.4 + e.id) * 0.08;
        if (e.lunge < 0.4) {
          const k = e.lunge / 0.4;
          m.armR.rotation.x =
            k < 0.35
              ? lerp(-0.9, -2.5, easeOut(k / 0.35))
              : lerp(-2.5, -0.1, easeOut((k - 0.35) / 0.65));
          m.body.position.z = Math.sin(k * Math.PI) * 0.1;
        } else {
          m.armR.rotation.x = -0.9 + Math.sin(T * 1.9 + e.id) * 0.06;
          m.body.position.z = 0;
        }
      }

      if (e.dying) {
        e.deadT += dt;
        const k = clamp01(e.deadT / 0.85);
        const f = easeOut(clamp01(k * 1.4));
        if (e.kind === 'arana') {
          m.body.rotation.z = Math.PI * f;
          m.body.position.y = 0.34 * f;
          for (const leg of m.legs) leg.rotation.z = leg.userData.side * -0.9 * f;
        } else {
          m.body.rotation.x = (-Math.PI / 2) * f;
          m.body.position.y = 0.12 * f;
          m.body.position.z = -0.3 * f;
          m.legL.rotation.x = 0.3 * f;
          m.legR.rotation.x = -0.2 * f;
          m.armR.rotation.x = 0.4 * f;
        }
        const fade = clamp01((k - 0.5) / 0.5);
        if (fade > 0) {
          if (!e.mat.transparent) {
            e.mat.transparent = true;
            e.mat.needsUpdate = true;
          }
          e.mat.opacity = 1 - fade;
        }
        if (k >= 1) {
          disposeEntity(e);
          creatures.delete(e.id);
        }
        continue;
      }
      const bh = e.kind === 'arana' ? 0.62 : 1.28;
      // Las barras se escalonan en altura para que no se tapen entre sí
      e.bar.position.set(
        e.pos.x,
        bh * charScale * sizeMul + 0.08 + (e.slot ?? 0) * 0.17 * charScale,
        e.pos.z,
      );
      e.bar.quaternion.copy(camera.quaternion);
      e.bar.scale.setScalar(charScale);
      setBar(e.bar, e.ratio);
    }
  }

  function updateTiles(dt) {
    for (const t of tileEnts.values()) {
      if (t.t >= 1) continue;
      t.t = Math.min(1, t.t + dt / 0.5);
      t.mesh.scale.setScalar(Math.max(0.001, easeOutBack(t.t) * t.base));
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
  }

  function render(alpha, dt, maxHp = 100) {
    if (!state) return;
    dt = Math.min(dt, 0.1);
    T += dt;
    updateHero(dt, alpha, maxHp);
    updateCreatures(dt);
    updateTiles(dt);
    updateRings(dt);
    updateFire(dt);
    const pulse = reducedMotion ? 0.5 : 0.42 + 0.16 * Math.sin(T * 4.5);
    hlFillMat.opacity = pulse;
    renderer.render(scene, camera);
  }

  function dispose() {
    renderer.dispose();
  }

  return {
    loadRun,
    beforeTick,
    handle,
    render,
    resize,
    setPadding,
    setHighlights,
    pick,
    hover,
    cellToScreen,
    dispose,
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    get charScale() {
      return charScale;
    },
  };
}
