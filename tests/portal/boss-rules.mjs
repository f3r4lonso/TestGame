// Reglas compartidas de las frases del jefe (boss-brain.test.mjs y lost-objects.test.mjs).
// No acaba en `.test.mjs`: `npm test` no lo ejecuta por sí solo.
import assert from 'node:assert/strict';

// Fuentes de la caja de objetos perdidos: abrirla y sacar cada objeto (la Pokédex usa `pokedex`).
export const LOST_SOURCES = [
  'lost-open',
  'lost-truco',
  'lost-solitaire',
  'lost-cubo',
  'lost-eight',
  'lost-maze',
  'lost-walkman',
];

// Insultos y términos ofensivos en español: ninguna frase del jefe los contiene.
export const BLOCKLIST = [
  'idiota',
  'imbecil',
  'estupido',
  'estupida',
  'tonto',
  'tonta',
  'gilipollas',
  'subnormal',
  'retrasado',
  'mongolo',
  'mierda',
  'puta',
  'puto',
  'cabron',
  'maricon',
  'marica',
  'negrata',
  'sudaca',
  'gitano',
  'moro',
  'inutil',
  'tarado',
  'feo',
  'gordo',
  'asco',
  'basura',
];

// Palabras enteras: `pizza` o `mmm` dentro de otra palabra no cuentan.
export const SPELLED = [/\bz{2,}\b/i, /\bmm+\b/i, /\bejem\b/i, /\beh{2,}\b/i, /\bay ay\b/i];

// El jefe no dice en qué estado está (dormido o despierto): lo enseña el dibujo.
export const STATE_WORDS = [
  'dormido',
  'duermo',
  'sueno',
  'siesta',
  'despierto',
  'despiertes',
  'despertar',
  'ronco',
  'roncar',
  'ojos cerrados',
  'ojos abiertos',
];

export const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

// Sin vacías, sin espacios sobrantes, ≤ 80 caracteres y sin palabras de la lista negra.
export function assertCleanLine(source, line) {
  assert.equal(typeof line, 'string', `${source}: no es texto`);
  assert.ok(line.trim().length > 0, `${source}: vacía`);
  assert.equal(line, line.trim(), `${source}: espacios sobrantes en «${line}»`);
  assert.ok(line.length <= 80, `${source}: «${line}» mide ${line.length}`);
  const words = plain(line).match(/[a-z]+/g) ?? [];
  for (const word of BLOCKLIST) assert.ok(!words.includes(word), `${source}: «${line}» lleva «${word}»`);
}

// La regla de la Pokédex: ni onomatopeyas deletreadas ni el estado del jefe.
export function assertNoSpelledOrState(source, line) {
  const text = plain(line);
  for (const pattern of SPELLED) assert.ok(!pattern.test(text), `${source}: «${line}» deletrea ${pattern}`);
  for (const word of STATE_WORDS) assert.ok(!text.includes(word), `${source}: «${line}» dice «${word}»`);
}
