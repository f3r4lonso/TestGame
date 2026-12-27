// Esquema y validación de los rigs del laboratorio de assets. Puro: sin DOM ni Three.js.

export const LIMITES = { huesos: 40, piezas: 120, animaciones: 12, claves: 64, duracionMax: 30 };

// Longitudes de args permitidas por forma
export const FORMAS = {
  box: [3, 3],
  cone: [2, 3],
  cyl: [3, 4],
  // sph: [radio, segAncho?, segAlto?, phiInicio?, phiLongitud?, thetaInicio?, thetaLongitud?] (esfera parcial)
  sph: [1, 7],
  ico: [1, 2],
  oct: [1, 1],
  // placa: [profundidad, bisel, x1, y1, x2, y2, ...] contorno de 3 a 12 puntos en el plano XY
  placa: [8, 26],
  rama: [11, 26],
};

function erroresRama(args) {
  const [min, max] = FORMAS.rama;
  if (!Array.isArray(args) || args.length < min || args.length > max || (args.length - 2) % 3 ||
      !args.every(Number.isFinite)) return 'se requieren dos radios y de 3 a 8 puntos XYZ finitos';
  if (args[0] <= 0 || args[1] <= 0) return 'los radios deben ser positivos';
  const puntos = [];
  let anterior;
  for (let i = 2; i < args.length; i += 3) {
    const p = args.slice(i, i + 3);
    if (puntos.some(q => Math.hypot(...p.map((x, j) => x - q[j])) < 1e-6)) return 'puntos repetidos o demasiado próximos';
    if (puntos.length) {
      const tramo = p.map((x, j) => x - puntos.at(-1)[j]);
      const longitud = Math.hypot(...tramo);
      const dir = tramo.map(x => x / longitud);
      if (anterior && dir.reduce((s, x, j) => s + x * anterior[j], 0) < -0.999999) return 'giro degenerado';
      anterior = dir;
    }
    puntos.push(p);
  }
  return null;
}

function erroresPlaca(args) {
  if (!Array.isArray(args) || !args.every(Number.isFinite)) return 'args deben ser números';
  if (args.length < 8 || args.length > 26) return 'necesita profundidad, bisel y de 3 a 12 puntos';
  if ((args.length - 2) % 2 !== 0) return 'los puntos deben ser pares x, y';
  if (!(args[0] > 0)) return 'la profundidad debe ser positiva';
  if (args[1] < 0) return 'el bisel no puede ser negativo';
  return null;
}

export const TIPOS = ['heroe', 'criatura', 'monstruo'];
// Propiedades animables de un hueso: rotación, posición y escala (esc, útil para ocultar piezas)
export const PROPS = ['rot', 'pos', 'esc'];
const ID = /^[a-z0-9_]{1,24}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));

export function validateRig(rig) {
  const errors = [];
  if (!esObjeto(rig)) return { ok: false, errors: ['El rig debe ser un objeto'] };

  if (typeof rig.nombre !== 'string' || !rig.nombre.trim()) errors.push('nombre: texto obligatorio');
  if (!TIPOS.includes(rig.tipo)) errors.push(`tipo: debe ser uno de ${TIPOS.join(', ')}`);

  const huesos = Array.isArray(rig.huesos) ? rig.huesos : null;
  const piezas = Array.isArray(rig.piezas) ? rig.piezas : null;
  const anims = Array.isArray(rig.animaciones) ? rig.animaciones : null;
  if (!huesos) errors.push('huesos: debe ser una lista');
  if (!piezas) errors.push('piezas: debe ser una lista');
  if (!anims) errors.push('animaciones: debe ser una lista');

  const ids = new Set();
  if (huesos) {
    if (huesos.length === 0) errors.push('huesos: se necesita al menos uno');
    if (huesos.length > LIMITES.huesos) errors.push(`huesos: máximo ${LIMITES.huesos}`);
    for (const h of huesos) {
      if (!esObjeto(h) || typeof h.id !== 'string' || !ID.test(h.id)) {
        errors.push(`hueso con id no válido: ${esObjeto(h) ? String(h.id) : typeof h}`);
        continue;
      }
      if (ids.has(h.id)) errors.push(`hueso ${h.id}: id repetido`);
      ids.add(h.id);
      if (!vec3(h.pos)) errors.push(`hueso ${h.id}: pos debe ser [x,y,z] finito`);
      if (!vec3(h.rot)) errors.push(`hueso ${h.id}: rot debe ser [x,y,z] finito`);
    }
    const raices = huesos.filter((h) => esObjeto(h) && h.padre === null);
    if (raices.length !== 1) errors.push(`debe haber exactamente una raíz (padre null); hay ${raices.length}`);
    for (const h of huesos) {
      if (!esObjeto(h) || typeof h.id !== 'string') continue;
      if (h.padre !== null && !ids.has(h.padre)) errors.push(`hueso ${h.id}: padre inexistente (${String(h.padre)})`);
    }
    // Ciclos: desde cada hueso hay que llegar a la raíz sin repetir
    const padreDe = new Map(huesos.filter(esObjeto).map((h) => [h.id, h.padre]));
    for (const id of padreDe.keys()) {
      const visto = new Set();
      let actual = id;
      while (actual !== null && actual !== undefined && padreDe.has(actual)) {
        if (visto.has(actual)) {
          errors.push(`hueso ${id}: ciclo en la jerarquía`);
          break;
        }
        visto.add(actual);
        actual = padreDe.get(actual);
      }
    }
  }

  if (piezas) {
    if (piezas.length > LIMITES.piezas) errors.push(`piezas: máximo ${LIMITES.piezas}`);
    piezas.forEach((p, i) => {
      const n = `pieza ${i}`;
      if (!esObjeto(p)) return errors.push(`${n}: debe ser un objeto`);
      if (!ids.has(p.hueso)) errors.push(`${n}: hueso inexistente (${String(p.hueso)})`);
      const rango = FORMAS[p.forma];
      if (!rango) errors.push(`${n}: forma desconocida (${String(p.forma)})`);
      else if (p.forma === 'placa' || p.forma === 'rama') {
        const e = p.forma === 'placa' ? erroresPlaca(p.args) : erroresRama(p.args);
        if (e) errors.push(`${n}: ${p.forma}: ${e}`);
      } else if (
        !Array.isArray(p.args) ||
        p.args.length < rango[0] ||
        p.args.length > rango[1] ||
        !p.args.every((a, k) => Number.isFinite(a) && (k === 0 ? a > 0 : a >= 0))
      ) {
        errors.push(`${n}: args de ${p.forma} deben ser ${rango[0] === rango[1] ? rango[0] : `${rango[0]} a ${rango[1]}`} números (el primero positivo)`);
      }
      if (typeof p.color !== 'string' || !COLOR.test(p.color)) errors.push(`${n}: color debe ser #rrggbb`);
      if ('emision' in p && (!Number.isFinite(p.emision) || p.emision < 0 || p.emision > 1)) {
        errors.push(`${n}: emision debe ser un número entre 0 y 1`);
      }
      if (!vec3(p.pos)) errors.push(`${n}: pos debe ser [x,y,z] finito`);
      if (!vec3(p.rot)) errors.push(`${n}: rot debe ser [x,y,z] finito`);
      if (!vec3(p.escala)) errors.push(`${n}: escala debe ser [x,y,z] finito`);
    });
  }

  if (anims) {
    if (anims.length > LIMITES.animaciones) errors.push(`animaciones: máximo ${LIMITES.animaciones}`);
    const nombres = new Set();
    for (const a of anims) {
      if (!esObjeto(a) || typeof a.nombre !== 'string' || !a.nombre) {
        errors.push('animación sin nombre');
        continue;
      }
      const n = `animación ${a.nombre}`;
      if (nombres.has(a.nombre)) errors.push(`${n}: nombre repetido`);
      nombres.add(a.nombre);
      const okDur = Number.isFinite(a.duracion) && a.duracion > 0 && a.duracion <= LIMITES.duracionMax;
      if (!okDur) errors.push(`${n}: duracion debe estar en (0, ${LIMITES.duracionMax}]`);
      if (typeof a.bucle !== 'boolean') errors.push(`${n}: bucle debe ser true o false`);
      if (!Array.isArray(a.pistas)) {
        errors.push(`${n}: pistas debe ser una lista`);
        continue;
      }
      for (const p of a.pistas) {
        if (!esObjeto(p) || !ids.has(p.hueso)) {
          errors.push(`${n}: pista de hueso inexistente (${esObjeto(p) ? String(p.hueso) : typeof p})`);
          continue;
        }
        if (!PROPS.includes(p.prop)) errors.push(`${n}: prop debe ser ${PROPS.join(', ')}`);
        if (!Array.isArray(p.claves) || p.claves.length === 0) {
          errors.push(`${n}/${p.hueso}: claves vacías`);
          continue;
        }
        if (p.claves.length > LIMITES.claves) errors.push(`${n}/${p.hueso}: máximo ${LIMITES.claves} claves`);
        let previo = -Infinity;
        for (const c of p.claves) {
          if (!esObjeto(c) || !Number.isFinite(c.t) || !vec3(c.v)) {
            errors.push(`${n}/${p.hueso}: clave no válida`);
            break;
          }
          if (p.prop === 'esc' && c.v.some((x) => x < 0)) {
            errors.push(`${n}/${p.hueso}: esc no admite valores negativos`);
            break;
          }
          if (okDur && (c.t < 0 || c.t > a.duracion)) errors.push(`${n}/${p.hueso}: t=${c.t} fuera de [0, duracion]`);
          if (c.t < previo) {
            errors.push(`${n}/${p.hueso}: claves fuera de orden`);
            break;
          }
          previo = c.t;
        }
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
