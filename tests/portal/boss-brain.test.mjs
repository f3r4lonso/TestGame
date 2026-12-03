import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBossBrain } from '../../games/portal/boss-brain.js';
import { bossLines } from '../../games/portal/boss-lines.js';
import { BUBBLE_GAP_MS } from '../../games/portal/config.js';

const SOURCES = ['poke', 'forbidden', 'cans', 'pokedex', 'pokedexBack'];
// Siempre contestan, sin esperar el hueco: tocarlo y sacar o devolver la Pokédex.
const ALWAYS = ['poke', 'pokedex', 'pokedexBack'];

// Insultos y términos ofensivos en español: ninguna frase del jefe los contiene.
const BLOCKLIST = [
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
const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

test('el jefe contesta con huecos, sin esperar si se le toca y sin repetir', () => {
  let t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  const first = brain.react('cans');
  assert.ok(first);
  t = 3999;
  assert.equal(brain.react('forbidden'), null);
  const poked = brain.react('poke'); // tocarlo no espera
  assert.ok(poked);
  assert.notEqual(brain.react('poke'), poked); // nunca dos seguidas iguales
  t = 3999 + 4000;
  assert.ok(brain.react('cans'));
  assert.ok(new Set(Object.values(bossLines).flat()).size >= 20);
});

test('el hueco entre bocadillos es la constante de la configuración', () => {
  let t = 1_000_000;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  assert.ok(brain.react('forbidden'));
  t += BUBBLE_GAP_MS - 1;
  assert.equal(brain.react('cans'), null);
  t += 1;
  assert.ok(brain.react('cans'));
});

test('una queja callada por el hueco no gasta la frase ni el hueco', () => {
  let t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  brain.react('cans');
  t = 100;
  assert.equal(brain.react('cans'), null);
  t = BUBBLE_GAP_MS;
  assert.ok(brain.react('cans'));
});

test('nunca repite la misma frase seguida para la misma fuente, con cualquier azar', () => {
  for (const pick of [0, 0.5, 0.999999]) {
    let t = 0;
    const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => pick });
    for (const source of SOURCES) {
      let last = null;
      for (let i = 0; i < 30; i++) {
        t += BUBBLE_GAP_MS;
        const line = brain.react(source);
        assert.ok(bossLines[source].includes(line), `${source}: ${line}`);
        assert.notEqual(line, last, `${source} repite con azar ${pick}`);
        last = line;
      }
    }
  }
});

test('el azar real recorre todas las frases de una fuente', () => {
  let t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t });
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    t += BUBBLE_GAP_MS;
    seen.add(brain.react('poke'));
  }
  assert.equal(seen.size, bossLines.poke.length);
});

test('con una sola frase por fuente la repite en vez de callar', () => {
  let t = 0;
  const brain = createBossBrain({
    lines: { poke: ['Una.'], forbidden: ['Dos.'], cans: ['Tres.'] },
    now: () => t,
    random: () => 0,
  });
  assert.equal(brain.react('poke'), 'Una.');
  assert.equal(brain.react('poke'), 'Una.');
  t += BUBBLE_GAP_MS;
  assert.equal(brain.react('forbidden'), 'Dos.');
});

test('una fuente desconocida no contesta', () => {
  const brain = createBossBrain({ lines: bossLines, now: () => 0, random: () => 0 });
  assert.equal(brain.react('nada'), null);
});

test('sacar y devolver la Pokédex siempre contestan, aunque el jefe acabe de hablar', () => {
  for (const source of ALWAYS) {
    let t = 0;
    const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
    assert.ok(brain.react('cans'));
    t = 100;
    assert.ok(brain.react(source), `${source} esperó el hueco`);
  }
});

test('hay al menos 20 frases, 6 por fuente (4 al devolver la Pokédex), sin repetir entre fuentes', () => {
  assert.deepEqual(Object.keys(bossLines).sort(), [...SOURCES].sort());
  const all = SOURCES.flatMap((source) => bossLines[source]);
  assert.ok(all.length >= 20, `solo ${all.length}`);
  for (const source of SOURCES) {
    const min = source === 'pokedexBack' ? 4 : 6;
    assert.ok(bossLines[source].length >= min, `${source}: ${bossLines[source].length}`);
  }
  assert.equal(new Set(all).size, all.length, 'hay frases repetidas');
});

// Palabras enteras: `pizza` o `mmm` dentro de otra palabra no cuentan.
const SPELLED = [/\bz{2,}\b/i, /\bmm+\b/i, /\bejem\b/i, /\beh{2,}\b/i, /\bay ay\b/i];

test('el filtro de onomatopeyas rechaza Zzz pero deja pasar pizza', () => {
  assert.ok(SPELLED.some((pattern) => pattern.test('Zzz... un rato más')));
  assert.ok(SPELLED.some((pattern) => pattern.test('zzzz')));
  assert.ok(!SPELLED.some((pattern) => pattern.test('Una pizza para el jefe')));
});

// Solo para las fuentes de la Pokédex (las demás se aceptaron antes de esta regla).
test('las frases de la Pokédex no deletrean onomatopeyas ni dicen en qué estado está el jefe', () => {
  const state = [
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
  for (const source of ['pokedex', 'pokedexBack']) {
    for (const line of bossLines[source]) {
      const text = plain(line);
      for (const pattern of SPELLED)
        assert.ok(!pattern.test(text), `${source}: «${line}» deletrea ${pattern}`);
      for (const word of state)
        assert.ok(!text.includes(word), `${source}: «${line}» dice «${word}»`);
    }
  }
});

test('ninguna frase está vacía, pasa de 80 caracteres ni lleva palabras de la lista negra', () => {
  for (const source of SOURCES) {
    for (const line of bossLines[source]) {
      assert.equal(typeof line, 'string');
      assert.ok(line.trim().length > 0, `${source}: vacía`);
      assert.equal(line, line.trim(), `${source}: espacios sobrantes en «${line}»`);
      assert.ok(line.length <= 80, `${source}: «${line}» mide ${line.length}`);
      const words = plain(line).match(/[a-z]+/g) ?? [];
      for (const word of BLOCKLIST) {
        assert.ok(!words.includes(word), `${source}: «${line}» lleva «${word}»`);
      }
    }
  }
});
