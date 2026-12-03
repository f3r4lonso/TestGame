// Genera los JSON estáticos de la Pokédex a partir de PokéAPI. Uso: `npm run pokedex:build`.
// Consulta solo https://pokeapi.co/api/v2 (sin imágenes), guarda cada respuesta en el directorio
// temporal para que repetir la ejecución no haga peticiones, y escribe los archivos al final y de
// golpe. Si algo falla, sale con código 1 sin tocar los datos que ya están en el repositorio.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const API = 'https://pokeapi.co/api/v2';
export const TOTAL = 1025;
export const GENERATIONS = 9;
export const TYPE_SLUGS = [
  'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel',
  'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy',
]; // prettier-ignore
const MAX_IN_FLIGHT = 8;
const MAX_RETRIES = 3;
const USER_AGENT = 'salon-pokedex-build/1.0';

// --- Funciones puras ---

// Texto de PokéAPI a una sola línea: saltos, saltos de página y guiones blandos pasan a espacio.
export function cleanText(text) {
  return text
    .replace(/[\n\r\f­]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const toMetres = (decimetres) => decimetres / 10;
export const toKilograms = (hectograms) => hectograms / 10;

export function idFromUrl(url) {
  const match = /\/(\d+)\/?$/.exec(url);
  if (!match) throw new Error(`No se pudo leer el número de ${url}`);
  return Number(match[1]);
}

// Etapas por profundidad: cada etapa lista los números de especie a esa profundidad, en el
// orden de la cadena.
export function evolutionStages(evolution) {
  const stages = [];
  const visit = (node, depth) => {
    const n = idFromUrl(node.species.url);
    stages[depth] ??= [];
    if (!stages[depth].includes(n)) stages[depth].push(n);
    for (const next of node.evolves_to) visit(next, depth + 1);
  };
  visit(evolution.chain, 0);
  return stages;
}

const spanish = (list) => list.find((e) => e.language.name === 'es');
const english = (list) => list.find((e) => e.language.name === 'en');

// --- Descarga con caché, límite de concurrencia y reintentos ---

export function createFetcher({
  cacheDir,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = () => {},
} = {}) {
  const stats = { requests: 0, retries: 0, cached: 0 };
  const pending = new Map();
  const waiting = [];
  let open = 0;
  let slowdown = 0; // espera extra antes de cada petición tras un 429 o 5xx

  const acquire = async () => {
    if (open >= MAX_IN_FLIGHT) await new Promise((resolve) => waiting.push(resolve));
    open++;
  };
  const release = () => {
    open--;
    waiting.shift()?.();
  };

  const cacheFile = (path) => join(cacheDir, `${path.replace(/[^\w-]+/g, '_')}.json`);

  async function download(path) {
    const target = `${API}/${path}`;
    for (let attempt = 0; ; attempt++) {
      await acquire();
      let res;
      try {
        if (slowdown) await sleep(slowdown);
        stats.requests++;
        res = await fetchImpl(target, {
          headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
          signal: AbortSignal.timeout(30000),
        });
      } catch (error) {
        res = { ok: false, status: 0, error };
      } finally {
        release();
      }
      if (res.ok) {
        slowdown = Math.max(0, slowdown - 50);
        return res.json();
      }
      const retryable = res.status === 0 || res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= MAX_RETRIES) {
        throw new Error(
          `HTTP ${res.status} en ${path}${res.error ? `: ${res.error.message}` : ''}`,
        );
      }
      stats.retries++;
      let wait = 1000 * 2 ** attempt;
      if (res.status === 429 || res.status >= 500) slowdown = Math.min(slowdown + 250, 2000);
      const retryAfter = Number(res.headers?.get('retry-after'));
      if (retryAfter > 0) wait = Math.max(wait, retryAfter * 1000);
      log(`reintento ${attempt + 1} de ${path} (${res.status}) en ${wait} ms`);
      await sleep(wait);
    }
  }

  async function load(path) {
    if (!/^[a-z-]+\/[\w-]+$/.test(path)) throw new Error(`Ruta no permitida: ${path}`);
    const file = cacheFile(path);
    try {
      const cached = JSON.parse(readFileSync(file, 'utf8'));
      stats.cached++;
      return cached;
    } catch {
      // Sin caché válida: se descarga.
    }
    const data = await download(path);
    mkdirSync(cacheDir, { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(data));
    renameSync(tmp, file);
    return data;
  }

  return {
    stats,
    get(path) {
      if (!pending.has(path)) pending.set(path, load(path));
      return pending.get(path);
    },
  };
}

// Ejecuta `task` sobre cada elemento con como mucho `limit` a la vez, conservando el orden.
async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await task(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// --- Construcción de los datos ---

const fail = (message) => {
  throw new Error(message);
};

// `api.get(path)` devuelve el JSON de PokéAPI. Devuelve `{ files, counters }` con el texto de
// cada archivo, o lanza si algún dato no cuadra.
export async function buildData(api, { total = TOTAL, log = () => {} } = {}) {
  const counters = {
    missingSpanishName: 0,
    missingGenus: 0,
    missingText: 0,
    missingAbility: 0,
  };

  const types = {};
  for (const slug of TYPE_SLUGS) {
    const name = spanish((await api.get(`type/${slug}`)).names)?.name;
    if (!name) fail(`El tipo ${slug} no tiene nombre en español`);
    types[slug] = name;
  }

  const abilityNames = new Map();
  const abilityName = async (slug) => {
    if (!abilityNames.has(slug)) {
      abilityNames.set(
        slug,
        api.get(`ability/${slug}`).then((a) => spanish(a.names)?.name ?? null),
      );
    }
    return abilityNames.get(slug);
  };

  const numbers = Array.from({ length: total }, (_, i) => i + 1);
  const entries = await mapLimit(numbers, MAX_IN_FLIGHT, async (n) => {
    const species = await api.get(`pokemon-species/${n}`);
    const variety = species.varieties.find((v) => v.is_default) ?? fail(`Sin variedad en ${n}`);
    const pokemonId = idFromUrl(variety.pokemon.url);
    if (pokemonId !== n) fail(`El pokémon por defecto de la especie ${n} es ${pokemonId}`);
    const [pokemon, evolution] = await Promise.all([
      api.get(`pokemon/${pokemonId}`),
      api.get(`evolution-chain/${idFromUrl(species.evolution_chain.url)}`),
    ]);
    if (pokemon.id !== n) fail(`pokemon/${pokemonId} devuelve el id ${pokemon.id}, no ${n}`);

    const gen = idFromUrl(species.generation.url);
    if (!Number.isInteger(gen) || gen < 1 || gen > GENERATIONS) fail(`Generación ${gen} en ${n}`);

    const typeSlugs = [...pokemon.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name);
    for (const slug of typeSlugs) if (!(slug in types)) fail(`Tipo desconocido ${slug} en ${n}`);
    if (typeSlugs.length < 1 || typeSlugs.length > 2) fail(`Tipos inesperados en ${n}`);

    let name = spanish(species.names)?.name;
    if (!name) {
      counters.missingSpanishName++;
      name = english(species.names)?.name ?? fail(`La especie ${n} no tiene nombre`);
      log(`sin nombre español: ${n} (${name})`);
    }

    const h = toMetres(pokemon.height);
    const w = toKilograms(pokemon.weight);
    if (!(h > 0) || !(w > 0)) fail(`Altura o peso no válidos en ${n}: h=${h} w=${w}`);

    const abilities = [];
    for (const { ability } of [...pokemon.abilities].sort((a, b) => a.slot - b.slot)) {
      const translated = await abilityName(ability.name);
      if (translated) {
        if (!abilities.includes(translated)) abilities.push(translated);
      } else counters.missingAbility++;
    }

    const detail = {};
    const genus = spanish(species.genera ?? [])?.genus;
    if (genus) detail.genus = genus;
    else counters.missingGenus++;
    detail.h = h;
    detail.w = w;
    const flavor = [...species.flavor_text_entries].reverse().find((e) => e.language.name === 'es');
    const text = flavor ? cleanText(flavor.flavor_text) : '';
    if (text) detail.text = text;
    else counters.missingText++;
    detail.abilities = abilities;
    detail.evo = evolutionStages(evolution);

    return { summary: { n, name, types: typeSlugs, gen }, detail };
  });

  // Comprobaciones finales: solo si todo cuadra se devuelven archivos.
  const known = new Set(numbers);
  for (const { detail, summary } of entries) {
    for (const stage of detail.evo) {
      for (const m of stage) if (!known.has(m)) fail(`La evolución ${m} de ${summary.n} no existe`);
    }
    if (!detail.evo.flat().includes(summary.n)) fail(`La cadena de ${summary.n} no la incluye`);
  }

  const files = {};
  files['index.json'] =
    `${JSON.stringify({ total, types, species: entries.map((e) => e.summary) })}\n`;
  for (let g = 1; g <= GENERATIONS; g++) {
    const gen = {};
    for (const { summary, detail } of entries) if (summary.gen === g) gen[summary.n] = detail;
    files[`gen-${g}.json`] = `${JSON.stringify(gen)}\n`;
  }
  return { files, counters };
}

// Escribe todos los archivos con nombres temporales y los renombra al final. Si algo falla, borra
// los temporales y deja intactos los archivos de destino.
export function writeFilesAtomic(dir, files) {
  const temps = [];
  try {
    for (const [name, content] of Object.entries(files)) {
      const tmp = join(dir, `${name}.${process.pid}.tmp`);
      temps.push([tmp, join(dir, name)]);
      writeFileSync(tmp, content);
    }
    for (const [tmp, target] of temps) renameSync(tmp, target);
  } catch (error) {
    for (const [tmp] of temps) rmSync(tmp, { force: true });
    throw error;
  }
}

// --- Ejecución ---

async function main() {
  const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'pokedex', 'data');
  const cacheDir = join(tmpdir(), 'salon-pokedex-cache');
  const started = Date.now();
  const log = (message) =>
    console.log(`[${((Date.now() - started) / 1000).toFixed(0)} s] ${message}`);
  const fetcher = createFetcher({ cacheDir, log });

  const progress = setInterval(
    () => log(`peticiones: ${fetcher.stats.requests}, desde caché: ${fetcher.stats.cached}`),
    10000,
  );
  try {
    const { files, counters } = await buildData(fetcher, { log });
    mkdirSync(outDir, { recursive: true });
    writeFilesAtomic(outDir, files);
    log(
      `Hecho. Peticiones de red: ${fetcher.stats.requests}, reintentos: ${fetcher.stats.retries}`,
    );
    console.log('Contadores:', JSON.stringify(counters));
    console.log(`Archivos escritos en ${outDir}`);
  } finally {
    clearInterval(progress);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  });
}
