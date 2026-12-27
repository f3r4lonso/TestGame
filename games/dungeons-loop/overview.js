// Vista general del mundo: una escena 3D ligera con los 9 bucles y sus enlaces, con cámara
// fija. Solo lee lo que genera la simulación. Aquí 1 unidad = 1 bloque.
import * as THREE from './lib/three/three.module.js';
import { generateWorld, mapOrigin } from './sim/world.js';
import { WORLD_MAP } from './sim/data.js';
import { heroWorldPos } from './sim/index.js';
import { fitCamera } from './framing.js';
import { THEMES } from './themes.js';
import { createFog, isLoopLocked } from './fog.js';

const FOV = 35;
const TILT = 68; // más cenital que la partida: es un plano

const COLORS = {
  background: 0x000000, // como la niebla: sin rayas entre regiones
  path: 0xb9925c,
  link: 0xe2be78,
  camp: 0xd6342c,
  exit: 0x8a4f9e,
  hero: 0x3f7fd6,
};

export function createOverview({ labelsEl, reducedMotion = false }) {
  const { loops, links } = generateWorld();
  const { width, height } = loops[0];
  const { border } = WORLD_MAP;
  const worldW = (width + 2 * border) * 3;
  const worldH = (height + 2 * border) * 3;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);
  scene.add(new THREE.HemisphereLight(0xfff0d6, 0x4b6a4a, 1.5));
  const sun = new THREE.DirectionalLight(0xffefd0, 1.4);
  sun.position.set(-20, 40, 25);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 2000);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map();
  const material = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
    return materials.get(color);
  };
  const add = (color, x, y, z, sx, sy, sz) => {
    const mesh = new THREE.Mesh(box, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    scene.add(mesh);
    return mesh;
  };

  // Suelo de cada mapa con el color de su tema, dentro de un marco más oscuro
  const themeColors = THEMES.map(({ ground: [h, s, l] }) =>
    new THREE.Color().setHSL(h, s, l).getHex(),
  );
  const grounds = loops.map((loop, i) => {
    const { x, y } = mapOrigin(loop);
    const cx = x + width / 2;
    const cz = y + height / 2;
    const frame = new THREE.Color(themeColors[i]).multiplyScalar(0.45).getHex();
    add(frame, cx, -0.6, cz, width + 2 * border - 0.4, 1, height + 2 * border - 0.4);
    return add(themeColors[i], cx, -0.5, cz, width, 1, height);
  });
  for (const loop of loops) {
    const { x: left, y: top } = mapOrigin(loop);
    loop.path.forEach((c, i) => {
      const color = i === loop.exit ? COLORS.exit : COLORS.path;
      add(color, left + c.x + 0.5, 0.15, top + c.y + 0.5, 0.96, 0.3, 0.96);
    });
    const camp = loop.path[0];
    add(COLORS.camp, left + camp.x + 0.5, 0.8, top + camp.y + 0.5, 0.9, 1.2, 0.9);
  }
  for (const link of links) {
    for (const c of link.cells) add(COLORS.link, c.x + 0.5, 0.15, c.y + 0.5, 0.96, 0.3, 0.96);
  }

  const hero = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 8), material(COLORS.hero));
  hero.rotation.x = Math.PI; // punta hacia abajo, señalando al héroe
  scene.add(hero);

  let labels = [];
  let view = { w: 1, h: 1, padTop: 0 };
  const point = new THREE.Vector3();

  function placeLabels() {
    labels.forEach((label, i) => {
      // El número va en el centro del bucle, donde no tapa ningún camino
      const { path } = loops[i];
      const origin = mapOrigin(loops[i]);
      const mid = (values) => (Math.min(...values) + Math.max(...values) + 1) / 2;
      point
        .set(origin.x + mid(path.map((c) => c.x)), 0.3, origin.y + mid(path.map((c) => c.y)))
        .project(camera);
      label.style.left = `${((point.x + 1) / 2) * view.w}px`;
      label.style.top = `${((1 - point.y) / 2) * view.h}px`;
    });
  }

  function layout(w, h, padTop) {
    view = { w, h, padTop };
    const fit = fitCamera({
      aspect: w / h,
      viewHeight: h,
      fovDeg: FOV,
      tiltDeg: TILT,
      width: worldW,
      height: worldH,
      margin: 1,
      topHeight: 2,
      padTop,
      padBottom: 0,
    });
    camera.aspect = w / h;
    camera.position.set(...fit.position);
    camera.lookAt(...fit.target);
    camera.setViewOffset(w, h, 0, fit.offsetY, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    placeLabels();
  }

  const fogOfWar = createFog(1);

  // Bucles que ya se han visto abiertos en cada partida
  const seen = new WeakMap();

  // La primera vez que se abre tras vencer a un Guardián, la niebla de su bucle se retira aquí
  function show(state) {
    const known = seen.get(state) ?? new Set();
    seen.set(state, known);
    const fresh = state.loops.findLastIndex((l, i) => l && !known.has(i) && state.guardians[i - 1] > 0);
    state.loops.forEach((l, i) => l && known.add(i));
    if (fresh > 0) fogOfWar.reveal(state, fresh, 0, 0);
    else fogOfWar.update(state, 0, 0);
    if (reducedMotion) fogOfWar.finish();
    fogOfWar.apply(scene);
    const loop = loops[state.loopIndex];
    // El bucle del héroe se ve más claro
    grounds.forEach((g, i) => {
      const color =
        i === state.loopIndex
          ? new THREE.Color(themeColors[i]).offsetHSL(0, 0, 0.12).getHex()
          : themeColors[i];
      g.material = material(color);
    });
    const pos = heroWorldPos(state);
    const origin = mapOrigin(loop);
    hero.position.set(origin.x + pos.x, 2.6, origin.y + pos.y);
    labels = loops.map((l, i) => {
      const label = document.createElement('div');
      label.className = 'world-label';
      label.setAttribute('role', 'img');
      label.setAttribute(
        'aria-label',
        `Bucle ${l.id}${isLoopLocked(state, i) ? ' bloqueado' : ''}`,
      );
      label.textContent = String(l.id);
      return label;
    });
    labelsEl.replaceChildren(...labels);
    layout(view.w, view.h, view.padTop);
  }

  function hide() {
    labels = [];
    labelsEl.replaceChildren();
  }

  function dispose() {
    hide();
    box.dispose();
    fogOfWar.dispose();
    hero.geometry.dispose();
    for (const m of materials.values()) m.dispose();
  }

  return { scene, camera, layout, show, hide, update: (dt) => fogOfWar.advance(dt), revealing: () => fogOfWar.revealing(), dispose };
}
