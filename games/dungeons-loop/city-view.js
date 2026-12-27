// Vista 3D de la ciudad: escena propia con cámara que se desplaza. Solo lee el estado.
import * as THREE from './lib/three/three.module.js';
import { CITY, BUILDINGS, cellsOf } from './sim/city.js';
import { buildingGeometry, castleGeometry, wallGeometry } from './city-models.js';
import { followDistance, groundPan, clampTarget } from './framing.js';
import { vertexMaterial, mulberry32 } from './models.js';

const FOV = 35;
const TILT = 55;
const CELL_PX = [18, 30, 46, 68]; // niveles de zoom: píxeles por casilla

export function createCityView({ labelsEl }) {
  const size = CITY.size;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16231d);
  scene.add(new THREE.HemisphereLight(0xfff0d6, 0x4b6a4a, 1.3));
  const sun = new THREE.DirectionalLight(0xffefd0, 1.6);
  sun.position.set(-20, 40, 25);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 800);
  const material = vertexMaterial();

  // Suelo en damero para leer la cuadrícula
  const ground = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.4, 1),
    new THREE.MeshLambertMaterial(),
    size * size,
  );
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rand = mulberry32(40);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      dummy.position.set(x + 0.5, -0.2, y + 0.5);
      dummy.updateMatrix();
      ground.setMatrixAt(y * size + x, dummy.matrix);
      color.setHSL(0.24, 0.38, 0.42 + ((x + y) % 2) * 0.035 + rand() * 0.015);
      ground.setColorAt(y * size + x, color);
    }
  }
  scene.add(ground);
  scene.add(new THREE.Mesh(wallGeometry(size), material));
  scene.add(new THREE.Mesh(castleGeometry(CITY.castle), material));

  const buildings = new THREE.Group();
  scene.add(buildings);

  // Casillas resaltadas: vista previa (verde o roja) y selección (dorada)
  const markGeo = new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2);
  const marks = new THREE.Group();
  scene.add(marks);
  const markMat = (hex) =>
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.55,
      depthTest: false,
    });
  const MARKS = { ok: markMat(0x5fd36f), bad: markMat(0xff6a5a), selected: markMat(0xffd24a) };

  let view = { w: 1, h: 1, padTop: 0, padBottom: 0 };
  let zoom = null; // se elige según la altura de la pantalla
  let target = { x: size / 2, z: 4 }; // junto al castillo
  let labels = []; // [{ el, at: Vector3 }]
  const point = new THREE.Vector3();

  const distance = () =>
    followDistance({ viewHeight: view.h, blockPx: CELL_PX[zoom ?? 2], fovDeg: FOV, block: 1 });

  function place() {
    const d = distance();
    const t = (TILT * Math.PI) / 180;
    camera.aspect = view.w / view.h;
    camera.far = d + 200;
    camera.position.set(target.x, d * Math.sin(t), target.z + d * Math.cos(t));
    camera.lookAt(target.x, 0, target.z);
    camera.setViewOffset(view.w, view.h, 0, (view.padBottom - view.padTop) / 2, view.w, view.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    for (const { el, at } of labels) {
      point.copy(at).project(camera);
      el.style.left = `${((point.x + 1) / 2) * view.w}px`;
      el.style.top = `${((1 - point.y) / 2) * view.h}px`;
    }
    // Muy lejos los nombres se amontonan
    labelsEl.classList.toggle('far', zoom === 0);
  }

  function addLabel(text, cells, height) {
    const el = document.createElement('div');
    el.className = 'city-label';
    el.textContent = text;
    const mean = (i) => cells.reduce((a, c) => a + c[i] + 0.5, 0) / cells.length;
    labels.push({ el, at: new THREE.Vector3(mean(0), height, mean(1)) });
    labelsEl.appendChild(el);
  }

  function sync(city) {
    for (const mesh of buildings.children) mesh.geometry.dispose();
    buildings.clear();
    labels = [];
    labelsEl.replaceChildren();
    const c = CITY.castle;
    addLabel(
      'Castillo',
      [
        [c.x, c.y],
        [c.x + c.w - 1, c.y + c.h - 1],
      ],
      2.6,
    );
    for (const b of city.buildings) {
      const cells = cellsOf(b.type, b.x, b.y, b.rot);
      buildings.add(new THREE.Mesh(buildingGeometry(b.type, cells), material));
      if (b.type !== 'arboleda') addLabel(BUILDINGS[b.type].name, cells, 1.4);
    }
    place();
  }

  // list: [{ cells: [[x, y]], kind: 'ok'|'bad'|'selected' }]
  function mark(list) {
    marks.clear();
    for (const { cells, kind } of list) {
      for (const [x, y] of cells) {
        const m = new THREE.Mesh(markGeo, MARKS[kind]);
        m.position.set(x + 0.5, 0.03, y + 0.5);
        marks.add(m);
      }
    }
  }

  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // Casilla bajo el punto de la pantalla, o null fuera del mapa
  function pick(px, py) {
    point.set((px / view.w) * 2 - 1, 1 - (py / view.h) * 2, 0.5);
    ray.setFromCamera(point, camera);
    if (!ray.ray.intersectPlane(floor, point)) return null;
    const x = Math.floor(point.x);
    const y = Math.floor(point.z);
    return x >= 0 && y >= 0 && x < size && y < size ? { x, y } : null;
  }

  function lookAt(x, y) {
    target = clampTarget({ x, z: y }, size, size);
    place();
  }

  return {
    scene,
    camera,
    sync,
    mark,
    pick,
    layout(w, h, padTop, padBottom) {
      view = { w, h, padTop, padBottom };
      zoom ??= h < 520 ? 1 : 2;
      place();
    },
    panBy(dx, dy) {
      const move = groundPan(dx, dy, {
        distance: distance(),
        viewHeight: view.h,
        fovDeg: FOV,
        tiltDeg: TILT,
      });
      lookAt(target.x + move.x, target.z + move.z);
    },
    zoomBy(step) {
      zoom = Math.min(CELL_PX.length - 1, Math.max(0, zoom + step));
      place();
    },
    lookAt,
    cellToScreen(x, y) {
      point.set(x + 0.5, 0, y + 0.5).project(camera);
      return { x: ((point.x + 1) / 2) * view.w, y: ((1 - point.y) / 2) * view.h };
    },
    hideLabels: () => (labelsEl.hidden = true),
    showLabels: () => (labelsEl.hidden = false),
  };
}
