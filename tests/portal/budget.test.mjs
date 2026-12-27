// Presupuesto de peso del salón. El servidor no comprime: se mide sumando los archivos tras gzip
// (WOFF2 e imágenes comprimidas, a su tamaño real). La lista sale del grafo real de importaciones y de las reglas
// @font-face, no de una lista fija que pueda quedarse atrás.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FIRST_LOAD_BUDGET = 300 * 1024;
const POKEDEX_BUDGET = 150 * 1024;

const rel = (file) => relative(ROOT, file).split(sep).join('/');
const read = (file) => readFileSync(file);

// Importaciones estáticas (`import ... from 'x'`, `export ... from 'x'`, `import 'x'`).
// Un `import()` dinámico no cuenta: se carga más tarde.
function staticImports(file) {
  const source = read(file).toString('utf8');
  const found = [];
  const pattern = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^'"();]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const [, spec] of source.matchAll(pattern)) {
    if (spec.startsWith('.')) found.push(resolve(dirname(file), spec));
  }
  return found;
}

function moduleGraph(entries) {
  const seen = new Set();
  const pending = [...entries];
  while (pending.length) {
    const file = pending.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    pending.push(...staticImports(file));
  }
  return seen;
}

// Archivos locales que pide una hoja de estilo: `url(...)` sin los `data:` ni los externos.
function cssUrls(file) {
  const css = read(file).toString('utf8');
  const urls = [];
  for (const [, , url] of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    if (!/^(?:data:|https?:|#)/.test(url)) urls.push(resolve(dirname(file), url));
  }
  return urls;
}

// Lo que pide index.html antes de que nadie toque nada.
function pageFiles() {
  const htmlFile = resolve(ROOT, 'index.html');
  const html = read(htmlFile).toString('utf8');
  const withoutNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
  const local = (url) => !/^(?:data:|https?:|\/\/)/.test(url);
  const styles = [...withoutNoscript.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)]
    .map((m) => m[1])
    .filter(local)
    .map((url) => resolve(ROOT, url));
  const scripts = [...withoutNoscript.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)]
    .map((m) => m[1])
    .filter(local)
    .map((url) => resolve(ROOT, url));
  const modules = [
    ...withoutNoscript.matchAll(/<script\b[^>]*type="module"[^>]*\bsrc="([^"]+)"/g),
  ].map((m) => resolve(ROOT, m[1]));
  const entries = [...scripts, ...modules];
  const js = [...moduleGraph(entries)].filter((file) => file.endsWith('.js'));
  // `moduleGraph` incluye los guiones clásicos (scores.js) sin importaciones, igual que el resto.
  // Imágenes que los dibujos de las máquinas piden al pintarse.
  const images = js.flatMap((file) =>
    [
      ...read(file)
        .toString('utf8')
        .matchAll(/layer\('([\w-]+)'/g),
    ].map((m) => resolve(dirname(file), `${m[1]}.webp`)),
  );
  return {
    images,
    html: [htmlFile],
    css: styles,
    js: [...new Set([...scripts, ...js])],
    fonts: styles.flatMap(cssUrls).filter((file) => file.endsWith('.woff2')),
  };
}

function measure(files, kind) {
  return files.map((file) => {
    const raw = read(file);
    const size = kind === 'binary' ? raw.length : gzipSync(raw).length;
    return { file: rel(file), raw: raw.length, size };
  });
}

function table(rows, title) {
  const width = Math.max(...rows.map((row) => row.file.length), 4);
  const lines = rows.map(
    (row) =>
      `${row.file.padEnd(width)}  ${String(row.raw).padStart(8)}  ${String(row.size).padStart(8)}`,
  );
  const total = rows.reduce((sum, row) => sum + row.size, 0);
  const totalRaw = rows.reduce((sum, row) => sum + row.raw, 0);
  return {
    total,
    text: [
      title,
      `${'archivo'.padEnd(width)}  ${'bruto'.padStart(8)}  ${'enviado'.padStart(8)}`,
      ...lines,
      `${'TOTAL'.padEnd(width)}  ${String(totalRaw).padStart(8)}  ${String(total).padStart(8)}`,
    ].join('\n'),
  };
}

function firstLoadRows() {
  const page = pageFiles();
  return [
    ...measure(page.html, 'text'),
    ...measure(page.css, 'text'),
    ...measure(page.js, 'text'),
    ...measure(page.fonts, 'binary'),
    ...measure(page.images, 'binary'),
  ];
}

test('la lista de la primera carga sale del grafo real y no incluye lo que se carga después', () => {
  const rows = firstLoadRows();
  const files = rows.map((row) => row.file);
  for (const expected of [
    'index.html',
    'style.css',
    'main.js',
    'games/scores.js',
    'games/portal/hallway.js',
    'games/portal/assets/boss-art.js',
    'games/portal/assets/cabinet-art.js',
    'games/portal/assets/bad-education.webp',
    'games/portal/assets/bad-education-shadow.webp',
    'games/portal/assets/laberinto-arrakis.webp',
    'games/portal/assets/dungeons-loop.webp',
  ]) {
    assert.ok(files.includes(expected), `falta ${expected} en la primera carga`);
  }
  assert.equal(files.filter((file) => file.endsWith('.woff2')).length, 2, 'dos fuentes WOFF2');
  // La Pokédex, las herramientas y la caja de objetos perdidos se importan solo al usarlas.
  const LATER = /games\/portal\/(?:pokedex|tools|lost)\/|\.json$/;
  for (const sample of ['games/portal/lost/box.js', 'games/portal/lost/lost.css']) {
    assert.ok(LATER.test(sample), `la expresión no cubre ${sample}`);
  }
  const later = files.filter((file) => LATER.test(file));
  assert.deepEqual(later, [], 'lo que carga después no puede entrar por importación estática');
});

test('la primera carga pesa menos de 300 KB (gzip; fuentes e imágenes en bruto)', () => {
  const { total, text } = table(firstLoadRows(), 'Primera carga');
  console.log(`\n${text}\n`);
  assert.ok(
    total < FIRST_LOAD_BUDGET,
    `${total} bytes, el límite es ${FIRST_LOAD_BUDGET}\n${text}`,
  );
});

test('la Pokédex, al sacarla, pesa menos de 150 KB (módulos, CSS e index.json, gzip)', () => {
  const entry = resolve(ROOT, 'games/portal/pokedex/index.js');
  const css = resolve(ROOT, 'games/portal/pokedex/pokedex.css');
  const first = new Set(firstLoadRows().map((row) => row.file));
  const js = [...moduleGraph([entry])].filter((file) => !first.has(rel(file)));
  const data = resolve(ROOT, 'games/portal/pokedex/data/index.json');
  const rows = [...measure(js, 'text'), ...measure([css, data], 'text')];
  const { total, text } = table(rows, 'Pokédex bajo demanda');
  console.log(`\n${text}\n`);
  assert.ok(total < POKEDEX_BUDGET, `${total} bytes, el límite es ${POKEDEX_BUDGET}\n${text}`);
});
