// La ciudad: mapa de 20 × 20 donde se colocan los edificios. Estado en JSON plano, aparte de
// la partida (no se pierde al morir ni al reiniciar).

export const CITY = { size: 20, castle: { x: 9, y: 1, w: 2, h: 2 } };

// Casillas de cada forma sin girar
const SHAPES = {
  uno: [[0, 0]],
  cuadro: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  fila: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  columna: [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  ele: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  te: [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
};

const def = (name, shape, max = 1) => ({ name, shape, max });

export const BUILDINGS = {
  granja: def('Granja', 'ele', 3),
  herbolario: def('Herbolario', 'columna'),
  carpinteria: def('Carpintería', 'fila', 3),
  mina: def('Mina', 'cuadro', 3),
  cocina: def('Cocina', 'cuadro'),
  herreria: def('Herrería', 'ele'),
  almacen: def('Almacén', 'fila'),
  molino: def('Molino', 'uno'),
  dormitorios: def('Dormitorios', 'columna'),
  guardia: def('Puesto de guardia', 'uno'),
  taberna: def('Taberna', 'te'),
  templo: def('Templo', 'te'),
  mascotas: def('Tienda de mascotas', 'ele'),
  libreria: def('Librería', 'fila'),
  taller: def('Taller', 'cuadro'),
  liceo: def('Liceo', 'te'),
  estatua: def('Estatua', 'uno'),
  fuente: def('Fuente', 'uno'),
  armas: def('Campo de armas', 'cuadro'),
  fundicion: def('Fundición', 'cuadro'),
  arboleda: def('Arboleda', 'uno', Infinity),
  torre: def('Torre', 'uno', 4),
};

// Habilidades del castillo (por ahora gratis)
export const CASTLE_SKILLS = {
  ingenieria: {
    name: 'Ingeniería de torres',
    affects: 'Bucle',
    max: 4,
    text: 'Cada nivel sube en 1 el nivel máximo de las torres.',
  },
};

const noSkills = () => Object.fromEntries(Object.keys(CASTLE_SKILLS).map((id) => [id, 0]));
const clampInt = (v, max) => (Number.isInteger(v) ? Math.min(max, Math.max(0, v)) : 0);

// Lo que la Ciudad aporta a la expedición, saneado (puede venir de un guardado o de fuera)
export function sanitizeBonuses(data) {
  const skills = noSkills();
  for (const [id, def] of Object.entries(CASTLE_SKILLS)) {
    skills[id] = clampInt(data?.skills?.[id], def.max);
  }
  return { towers: clampInt(data?.towers, BUILDINGS.torre.max), skills };
}

export const cityBonuses = (city) =>
  sanitizeBonuses({
    towers: city.buildings.filter((b) => b.type === 'torre').length,
    skills: city.skills,
  });

export const createCity = () => ({ buildings: [], nextId: 1, skills: noSkills() });

// Casillas que ocupa un edificio: `rot` son cuartos de vuelta y (x, y) la esquina superior izquierda
export function cellsOf(type, x, y, rot = 0) {
  let cells = SHAPES[BUILDINGS[type].shape];
  for (let i = 0; i < rot; i++) cells = cells.map(([cx, cy]) => [-cy, cx]);
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([cx, cy]) => [x + cx - minX, y + cy - minY]);
}

const onCastle = (x, y) => {
  const c = CITY.castle;
  return x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h;
};

export function buildingAt(city, x, y) {
  return (
    city.buildings.find((b) =>
      cellsOf(b.type, b.x, b.y, b.rot).some(([cx, cy]) => cx === x && cy === y),
    ) ?? null
  );
}

// ¿Caben ahí? `ignoreId`: el edificio que se está moviendo no se estorba a sí mismo
export function canPlace(city, type, x, y, rot = 0, ignoreId = null) {
  if (!Object.hasOwn(BUILDINGS, type)) return false;
  if (![x, y].every(Number.isInteger) || ![0, 1, 2, 3].includes(rot)) return false;
  return cellsOf(type, x, y, rot).every(([cx, cy]) => {
    if (cx < 0 || cy < 0 || cx >= CITY.size || cy >= CITY.size || onCastle(cx, cy)) return false;
    const other = buildingAt(city, cx, cy);
    return !other || other.id === ignoreId;
  });
}

const OK = { ok: true };
const fail = (error) => ({ ok: false, error });

const countOf = (city, type) => city.buildings.filter((b) => b.type === type).length;

export function applyCityAction(city, action) {
  switch (action?.type) {
    case 'build': {
      const { building, x, y, rot = 0 } = action;
      if (!Object.hasOwn(BUILDINGS, building)) return fail('edificio-invalido');
      if (countOf(city, building) >= BUILDINGS[building].max) return fail('limite');
      if (!canPlace(city, building, x, y, rot)) return fail('casilla-invalida');
      city.buildings.push({ id: city.nextId++, type: building, x, y, rot });
      return OK;
    }
    case 'move': {
      const b = city.buildings.find((q) => q.id === action.id);
      if (!b) return fail('edificio-invalido');
      const { x, y, rot = b.rot } = action;
      if (!canPlace(city, b.type, x, y, rot, b.id)) return fail('casilla-invalida');
      Object.assign(b, { x, y, rot });
      return OK;
    }
    case 'remove': {
      const i = city.buildings.findIndex((q) => q.id === action.id);
      if (i < 0) return fail('edificio-invalido');
      city.buildings.splice(i, 1);
      return OK;
    }
    case 'upgrade': {
      const { skill } = action;
      if (!Object.hasOwn(CASTLE_SKILLS, skill)) return fail('habilidad-invalida');
      if (city.skills[skill] >= CASTLE_SKILLS[skill].max) return fail('limite');
      city.skills[skill]++;
      return OK;
    }
    default:
      return fail('accion-invalida');
  }
}

// Reconstruye la ciudad guardada pasando cada edificio por las reglas: lo que no valga se descarta
export function loadCity(data) {
  const city = createCity();
  city.skills = sanitizeBonuses(data).skills;
  if (!Array.isArray(data?.buildings)) return city;
  for (const b of data.buildings) {
    if (b) applyCityAction(city, { type: 'build', building: b.type, x: b.x, y: b.y, rot: b.rot });
  }
  return city;
}
