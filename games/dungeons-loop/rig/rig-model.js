// Convierte un rig del laboratorio en un modelo Three.js animable, con las primitivas del juego.
import * as THREE from '../lib/three/three.module.js';
import { part, merge, box, cone, cyl, sph, ico, oct } from '../models.js';
import { sampleClip } from './anim.js';
import { validateRig } from './rig-schema.js';
import { rama } from './rama.js';

const GEOMETRIAS = {
  rama,
  box: (a) => box(a[0], a[1], a[2]),
  cone: (a) => cone(a[0], a[1], a[2] ?? 6),
  cyl: (a) => cyl(a[0], a[1], a[2], a[3] ?? 6),
  // Con más de 3 args es una esfera parcial (p. ej. la semiesfera del casco del héroe)
  sph: (a) => (a.length > 3 ? new THREE.SphereGeometry(a[0], a[1], a[2], ...a.slice(3)) : sph(a[0], a[1] ?? 8, a[2] ?? 6)),
  ico: (a) => ico(a[0], a[1] ?? 0),
  oct: (a) => oct(a[0]),
  placa: placa,
};

// Placa de contorno libre extruida en Z y centrada (como plate() de game/guardian-model.js).
// a = [profundidad, bisel, x1, y1, x2, y2, ...]
function placa(a) {
  const [prof, bisel] = a;
  const forma = new THREE.Shape();
  forma.moveTo(a[2], a[3]);
  for (let i = 4; i < a.length; i += 2) forma.lineTo(a[i], a[i + 1]);
  forma.closePath();
  return new THREE.ExtrudeGeometry(forma, {
    depth: prof,
    bevelEnabled: bisel > 0,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 1,
  }).translate(0, 0, -prof / 2);
}

// Geometría fusionada por hueso y acabado: [{ id, color, emision, geo, piezas, finCaras }]
function construirMallas(rig) {
  const v = validateRig(rig);
  if (!v.ok) throw new Error(`Rig no válido: ${v.errors[0]}`);
  const grupos = new Map();
  rig.piezas.forEach((p, indice) => {
    const geo = part(GEOMETRIAS[p.forma](p.args), p.color, {
      x: p.pos[0],
      y: p.pos[1],
      z: p.pos[2],
      rx: p.rot[0],
      ry: p.rot[1],
      rz: p.rot[2],
      sx: p.escala[0],
      sy: p.escala[1],
      sz: p.escala[2],
    });
    const clave = `${p.hueso}:${p.emision ? `${p.color}:${p.emision}` : ''}`;
    if (!grupos.has(clave)) grupos.set(clave, { id: p.hueso, color: p.color, emision: p.emision, lista: [] });
    grupos.get(clave).lista.push({ geo, indice });
  });
  return [...grupos.values()].map(({ id, color, emision, lista }) => {
    // merge concatena triángulos sin índices. Cada límite es exclusivo.
    let caras = 0;
    return {
      id,
      color,
      emision,
      geo: merge(lista.map((x) => x.geo)),
      piezas: lista.map((x) => x.indice),
      finCaras: lista.map(({ geo }) => (caras += geo.attributes.position.count / 3)),
    };
  });
}

const pieles = new WeakMap(); // rig -> { height, lista }: lo reutilizan todas sus copias y nadie lo libera

// Una sola malla por acabado, con cada vértice atado a su hueso: pocas llamadas de dibujo
function construirPiel(rig) {
  const orden = new Map(rig.huesos.map((h, i) => [h.id, i]));
  const mallas = construirMallas(rig);
  const lista = [...new Set(mallas.map((m) => (m.emision ? `${m.color}:${m.emision}` : '')))].map((acabado) => {
    const grupo = mallas.filter((m) => (m.emision ? `${m.color}:${m.emision}` : '') === acabado);
    const geo = merge(grupo.map((m) => m.geo));
    const n = geo.attributes.position.count;
    const indices = new Uint16Array(n * 4);
    const pesos = new Float32Array(n * 4);
    let v = 0;
    for (const m of grupo) {
      for (let k = m.geo.attributes.position.count; k > 0; k--, v++) {
        indices[v * 4] = orden.get(m.id);
        pesos[v * 4] = 1;
      }
      m.geo.dispose();
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(pesos, 4));
    return { geo, color: grupo[0].color, emision: grupo[0].emision };
  });
  return { lista, height: null };
}

// Las pistas de una animación sustituyen el valor de reposo del hueso (rot, pos y esc).
// `compartir`: para modelos que se repiten mucho y cuyo rig no cambia (las criaturas del camino);
// las copias usan la misma geometría y se dibujan casi de una vez.
export function buildRigModel(rig, mat, { compartir = false } = {}) {
  if (compartir && !pieles.has(rig)) pieles.set(rig, construirPiel(rig));
  const piel = compartir ? pieles.get(rig) : null;
  const mallas = piel?.lista ?? construirMallas(rig);

  const root = new THREE.Group();
  const bones = new Map();
  for (const h of rig.huesos) {
    const g = new THREE.Group();
    g.name = h.id;
    bones.set(h.id, g);
  }
  for (const h of rig.huesos) (h.padre ? bones.get(h.padre) : root).add(bones.get(h.id));

  const emisivos = new Map();
  // Las piezas ya están en coordenadas de su hueso: no hay postura inicial que deshacer
  const esqueleto = piel && new THREE.Skeleton([...bones.values()], rig.huesos.map(() => new THREE.Matrix4()));
  const identidad = new THREE.Matrix4();
  for (const { id, color, emision, geo, piezas, finCaras } of mallas) {
    const acabado = `${color}:${emision}`;
    if (emision && !emisivos.has(acabado)) {
      const propio = mat.clone();
      propio.emissive.set(color);
      propio.emissiveIntensity = emision;
      emisivos.set(acabado, propio);
    }
    const material = emision ? emisivos.get(acabado) : mat;
    if (piel) {
      const malla = new THREE.SkinnedMesh(geo, material);
      malla.castShadow = true;
      malla.bind(esqueleto, identidad);
      root.add(malla);
      continue;
    }
    const malla = new THREE.Mesh(geo, material);
    malla.castShadow = true;
    Object.assign(malla.userData, { hueso: id, piezas, finCaras });
    bones.get(id).add(malla);
  }

  const reposo = (h) => {
    const g = bones.get(h.id);
    g.position.set(...h.pos);
    g.rotation.set(...h.rot);
    g.scale.set(1, 1, 1);
  };
  rig.huesos.forEach(reposo);

  const clips = new Map(rig.animaciones.map((a) => [a.nombre, a]));
  let height = piel?.height;
  if (!height) {
    root.updateMatrixWorld(true);
    height = Math.max(0.1, new THREE.Box3().setFromObject(root).max.y);
    if (piel) piel.height = height;
  }
  if (piel) {
    // Esfera holgada para el descarte fuera de cámara: cubre todas las posturas
    const esfera = new THREE.Sphere(new THREE.Vector3(0, height / 2, 0), height * 1.8);
    for (const o of root.children) if (o.isSkinnedMesh) o.boundingSphere = esfera;
  }

  return {
    root,
    bones,
    height,
    clips: [...clips.keys()],
    materiales: [...emisivos.values()], // los propios, además de `mat`
    duracion: (nombre) => clips.get(nombre)?.duracion ?? 0,
    // bucle: true/false fuerza el comportamiento; undefined usa el del clip
    setPose(nombre, t, bucle) {
      rig.huesos.forEach(reposo);
      const clip = clips.get(nombre);
      if (!clip) return;
      const efectivo = bucle === undefined ? clip : { ...clip, bucle };
      for (const [id, pose] of sampleClip(efectivo, t)) {
        const g = bones.get(id);
        if (pose.rot) g.rotation.set(...pose.rot);
        if (pose.pos) g.position.set(...pose.pos);
        // Escala 0 degenera las normales: se limita a un mínimo invisible
        if (pose.esc) g.scale.set(...pose.esc.map((x) => Math.max(x, 0.0001)));
      }
    },
    dispose() {
      if (piel) esqueleto.dispose();
      else for (const { geo } of mallas) geo.dispose();
      for (const material of emisivos.values()) material.dispose();
    },
  };
}
