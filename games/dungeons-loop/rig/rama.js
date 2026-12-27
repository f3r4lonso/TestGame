import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from '../lib/three/three.module.js';

// Anillos perpendiculares al recorrido; se comparte la costura y se tapan ambos extremos.
export function rama([inicio, fin, ...coords]) {
  const puntos = [];
  for (let i = 0; i < coords.length; i += 3) puntos.push(new Vector3().fromArray(coords, i));
  const curva = new CatmullRomCurve3(puntos);
  const pasos = 4 * (puntos.length - 1);
  const lados = 6;
  const { normals, binormals } = curva.computeFrenetFrames(pasos, false);
  const vertices = [],
    indices = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const centro = curva.getPointAt(t);
    const radio = inicio * (1 - t) + fin * t;
    for (let j = 0; j < lados; j++) {
      const angulo = (2 * Math.PI * j) / lados;
      const p = centro
        .clone()
        .addScaledVector(normals[i], radio * Math.cos(angulo))
        .addScaledVector(binormals[i], radio * Math.sin(angulo));
      vertices.push(p.x, p.y, p.z);
      if (i === pasos) continue;
      const a = i * lados + j,
        b = i * lados + ((j + 1) % lados);
      indices.push(a, b, a + lados, b, b + lados, a + lados);
    }
  }
  const ultimo = pasos * lados;
  for (let j = 1; j < lados - 1; j++) {
    indices.push(0, j + 1, j, ultimo, ultimo + j, ultimo + j + 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
