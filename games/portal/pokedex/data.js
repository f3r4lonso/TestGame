// Carga de los JSON de la Pokédex, bajo demanda y de memoria. Un fallo no se guarda: el siguiente
// intento vuelve a pedirlo.
const BASE = new URL('./data/', import.meta.url);

async function getJson(name) {
  const response = await fetch(new URL(name, BASE));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

function once(load) {
  const cache = new Map();
  return (key) => {
    if (!cache.has(key)) {
      cache.set(
        key,
        load(key).catch((error) => {
          cache.delete(key);
          throw error;
        }),
      );
    }
    return cache.get(key);
  };
}

// { total, types: { slug: 'Nombre' }, species: [{ n, name, types, gen }] }
export const loadIndex = once(async () => {
  const data = await getJson('index.json');
  if (!Array.isArray(data?.species) || !data.species.length || !data.types) {
    throw new Error('index.json: forma inesperada');
  }
  return data;
});

// { "<n>": { genus, h, w, text, abilities, evo } } de una generación
export const loadGen = once(async (gen) => {
  const data = await getJson(`gen-${gen}.json`);
  if (!data || typeof data !== 'object') throw new Error(`gen-${gen}.json: forma inesperada`);
  return data;
});
