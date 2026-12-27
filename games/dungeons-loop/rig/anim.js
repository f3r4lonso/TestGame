// Muestreo de clips de animación del laboratorio. Puro: sin DOM ni Three.js.

function valorEn(claves, t) {
  if (claves.length === 1 || t <= claves[0].t) return claves[0].v.slice();
  const ultima = claves[claves.length - 1];
  if (t >= ultima.t) return ultima.v.slice();
  let i = 1;
  while (claves[i].t < t) i++;
  const a = claves[i - 1];
  const b = claves[i];
  const span = b.t - a.t;
  const k = span > 0 ? (t - a.t) / span : 0;
  return a.v.map((x, j) => x + (b.v[j] - x) * k);
}

// Pose de un clip en el instante t: Map<idHueso, { rot?, pos? }>
export function sampleClip(clip, t) {
  let tiempo = Number.isFinite(t) ? t : 0;
  if (clip.bucle) {
    tiempo = ((tiempo % clip.duracion) + clip.duracion) % clip.duracion;
  } else {
    tiempo = Math.min(Math.max(tiempo, 0), clip.duracion);
  }
  const pose = new Map();
  for (const p of clip.pistas) {
    if (!p.claves.length) continue;
    const entrada = pose.get(p.hueso) ?? {};
    entrada[p.prop] = valorEn(p.claves, tiempo);
    pose.set(p.hueso, entrada);
  }
  return pose;
}
