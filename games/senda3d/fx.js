// Partículas y flechas del mundo 3D. Todo con una malla instanciada de cubos y unas pocas
// flechas: sin luces reales ni texturas por efecto, para gastar pocas llamadas de dibujo.
import * as THREE from '../vendor/three/three.module.js';

const MAX_PARTICLES = 520;
const MAX_ARROWS = 24;

let glowTex = null;
// Resplandor blanco suave (se tiñe con el color del material)
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

function arrowGeometry() {
  const parts = [];
  const add = (geo, color, rx = 0, z = 0, y = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.rotateX(rx);
    g.translate(0, y, z);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    const col = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    parts.push(g);
  };
  add(new THREE.BoxGeometry(0.035, 0.035, 0.7), 0xc9a36a, 0, 0);
  add(new THREE.ConeGeometry(0.05, 0.16, 4), 0xdfe6ee, Math.PI / 2, 0.42);
  add(new THREE.BoxGeometry(0.1, 0.012, 0.16), 0xf2f2f2, 0, -0.3);
  add(new THREE.BoxGeometry(0.012, 0.1, 0.16), 0xb8372b, 0, -0.3);
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

export function createFx({ scene, reducedMotion = false }) {
  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  const cubeMat = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false });
  const cubes = new THREE.InstancedMesh(cubeGeo, cubeMat, MAX_PARTICLES);
  cubes.count = 0;
  cubes.frustumCulled = false;
  cubes.renderOrder = 20;
  cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(cubes);

  const arrowGeo = arrowGeometry();
  const arrowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const arrowGroup = new THREE.Group();
  scene.add(arrowGroup);

  const parts = [];
  const arrows = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const color = new THREE.Color();
  const next = new THREE.Vector3();
  const amount = (n) => (reducedMotion ? Math.max(1, Math.round(n * 0.4)) : n);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Una partícula: p = { x, y, z, vx, vy, vz, g, life, size, color, drag }
  function emit(p) {
    if (parts.length >= MAX_PARTICLES) parts.shift();
    parts.push({ g: 0, drag: 0, size: 0.07, life: 0.6, ...p, age: 0 });
  }

  // Estallido esférico
  function burst(
    x,
    y,
    z,
    { n = 10, color: c = 0xffffff, speed = 2, up = 1, size = 0.08, life = 0.6, g = 6 } = {},
  ) {
    for (let i = 0; i < amount(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const e = Math.random() * 0.9;
      const s = speed * rnd(0.4, 1);
      emit({
        x,
        y,
        z,
        vx: Math.cos(a) * Math.cos(e) * s,
        vy: Math.sin(e) * s * up + rnd(0, 0.6),
        vz: Math.sin(a) * Math.cos(e) * s,
        g,
        size: size * rnd(0.6, 1.2),
        life: life * rnd(0.7, 1.2),
        color: c,
        drag: 1.5,
      });
    }
  }

  // Anillo horizontal que se abre
  function ring(x, y, z, { n = 18, color: c = 0xffd24a, speed = 3, size = 0.09, life = 0.6 } = {}) {
    for (let i = 0; i < amount(n); i++) {
      const a = (i / n) * Math.PI * 2;
      emit({
        x,
        y,
        z,
        vx: Math.cos(a) * speed,
        vy: 0.4,
        vz: Math.sin(a) * speed,
        g: 0,
        size,
        life,
        color: c,
        drag: 3,
      });
    }
  }

  // Chispas que suben (curación, aura)
  function rise(
    x,
    y,
    z,
    { n = 8, color: c = 0x7dffa0, radius = 0.35, size = 0.07, life = 0.9, speed = 1.3 } = {},
  ) {
    for (let i = 0; i < amount(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      emit({
        x: x + Math.cos(a) * r,
        y: y + rnd(0, 0.3),
        z: z + Math.sin(a) * r,
        vx: 0,
        vy: speed * rnd(0.6, 1.2),
        vz: 0,
        g: -0.4,
        size: size * rnd(0.7, 1.2),
        life: life * rnd(0.7, 1.2),
        color: c,
        drag: 0.4,
      });
    }
  }

  // Burbujas verdes (veneno)
  function bubble(x, y, z, c = 0x9bd64a) {
    emit({
      x: x + rnd(-0.25, 0.25),
      y,
      z: z + rnd(-0.25, 0.25),
      vx: rnd(-0.1, 0.1),
      vy: rnd(0.6, 1.1),
      vz: rnd(-0.1, 0.1),
      g: -0.3,
      size: rnd(0.06, 0.12),
      life: rnd(0.7, 1.1),
      color: c,
      drag: 0.5,
    });
  }

  // Partícula que vuela de un punto a otro (curación del cultista, robo)
  function stream(from, to, { n = 8, color: c = 0x7dffa0, life = 0.5, size = 0.08 } = {}) {
    for (let i = 0; i < amount(n); i++) {
      const t = i / n;
      emit({
        x: from.x + rnd(-0.1, 0.1),
        y: from.y + rnd(-0.1, 0.1),
        z: from.z + rnd(-0.1, 0.1),
        vx: (to.x - from.x) / life,
        vy: (to.y - from.y) / life + 1.2,
        vz: (to.z - from.z) / life,
        g: 2.4,
        size,
        life: life * (0.7 + t * 0.6),
        color: c,
        drag: 0,
      });
    }
  }

  // Flecha: de `from` a `to` ({x,y,z} o función que lo devuelve) en `dur` segundos con arco
  function shoot(from, to, { dur = 0.3, arc = 0.5, onHit = null } = {}) {
    if (arrows.length >= MAX_ARROWS) {
      const old = arrows.shift();
      arrowGroup.remove(old.mesh);
    }
    const mesh = new THREE.Mesh(arrowGeo, arrowMat);
    mesh.frustumCulled = false;
    arrowGroup.add(mesh);
    mesh.position.set(from.x, from.y, from.z);
    arrows.push({
      mesh,
      from: new THREE.Vector3(from.x, from.y, from.z),
      to,
      end: new THREE.Vector3(),
      t: 0,
      dur,
      arc,
      onHit,
    });
  }

  function pointAt(a, t, out) {
    out.lerpVectors(a.from, a.end, t);
    out.y += Math.sin(t * Math.PI) * a.arc;
    return out;
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age >= p.life) {
        parts.splice(i, 1);
        continue;
      }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vz *= k;
      p.vy = p.vy * k - p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.g > 0 && p.y < 0.1) {
        p.y = 0.1;
        p.vy = Math.abs(p.vy) * 0.3;
      }
    }
    cubes.count = parts.length;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const s = p.size * (1 - (p.age / p.life) ** 2);
      pv.set(p.x, p.y, p.z);
      sc.setScalar(Math.max(0.001, s));
      m4.compose(pv, q, sc);
      cubes.setMatrixAt(i, m4);
      color.set(p.color);
      cubes.setColorAt(i, color);
    }
    if (parts.length) {
      cubes.instanceMatrix.needsUpdate = true;
      if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
    }

    for (let i = arrows.length - 1; i >= 0; i--) {
      const a = arrows[i];
      const target = typeof a.to === 'function' ? a.to() : a.to;
      a.end.set(target.x, target.y, target.z);
      a.t += dt / a.dur;
      const t = Math.min(1, a.t);
      pointAt(a, t, a.mesh.position);
      pointAt(a, Math.min(1, t + 0.04), next);
      a.mesh.lookAt(next);
      if (a.t >= 1) {
        arrowGroup.remove(a.mesh);
        arrows.splice(i, 1);
        a.onHit?.();
      }
    }
  }

  function clear() {
    parts.length = 0;
    cubes.count = 0;
    for (const a of arrows) arrowGroup.remove(a.mesh);
    arrows.length = 0;
  }

  function dispose() {
    clear();
    scene.remove(cubes, arrowGroup);
    cubes.dispose();
    cubeGeo.dispose();
    cubeMat.dispose();
    arrowGeo.dispose();
    arrowMat.dispose();
  }

  return { burst, ring, rise, bubble, stream, shoot, update, clear, dispose, emit };
}
