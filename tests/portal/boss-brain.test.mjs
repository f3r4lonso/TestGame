import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBossBrain } from '../../games/portal/boss-brain.js';
import { bossLines } from '../../games/portal/boss-lines.js';
import { djLines, intros } from '../../games/portal/dj-lines.js';
import { TRACKS } from '../../games/portal/dj-music.js';
import { BUBBLE_GAP_MS } from '../../games/portal/config.js';
import { assertCleanLine, assertNoSpelledOrState, LOST_SOURCES, SPELLED } from './boss-rules.mjs';

const SOURCES = ['poke', 'music', 'hack', 'pokedex', 'pokedexBack', ...LOST_SOURCES];
// Siempre contestan, sin esperar el hueco: tocarlo, sacar o devolver la Pokédex y todo lo de la caja.
const ALWAYS = ['poke', 'pokedex', 'pokedexBack', ...LOST_SOURCES];

test('el jefe contesta con huecos, sin esperar si se le toca y sin repetir', () => {
  let t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  const first = brain.react('music');
  assert.ok(first);
  t = 3999;
  assert.equal(brain.react('music'), null);
  const poked = brain.react('poke'); // tocarlo no espera
  assert.ok(poked);
  assert.notEqual(brain.react('poke'), poked); // nunca dos seguidas iguales
  t = 3999 + 4000;
  assert.ok(brain.react('music'));
  assert.ok(new Set(Object.values(bossLines).flat()).size >= 20);
});

test('el hueco entre bocadillos es la constante de la configuración', () => {
  let t = 1_000_000;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  assert.ok(brain.react('music'));
  t += BUBBLE_GAP_MS - 1;
  assert.equal(brain.react('music'), null);
  t += 1;
  assert.ok(brain.react('music'));
});

test('una queja callada por el hueco no gasta la frase ni el hueco', () => {
  let t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  brain.react('music');
  t = 100;
  assert.equal(brain.react('music'), null);
  t = BUBBLE_GAP_MS;
  assert.ok(brain.react('music'));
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
        assert.ok(bossLines[source]?.includes(line), `${source}: ${line}`);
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

test('no repite ninguna frase hasta haberlas dicho todas', () => {
  const brain = createBossBrain({ lines: bossLines });
  const round = () => new Set(bossLines.poke.map(() => brain.react('poke')));
  assert.equal(round().size, bossLines.poke.length);
  assert.equal(round().size, bossLines.poke.length);
});

test('los chistes en dos tiempos son [pregunta, remate]', () => {
  const jokes = bossLines.poke.filter(Array.isArray);
  assert.ok(jokes.length >= 10);
  for (const joke of jokes) {
    assert.equal(joke.length, 2);
    assert.match(joke[0], /^¿.+\?$/);
  }
});

test('DJ Gengis presenta cada tema y sus frases cumplen las reglas del salón', () => {
  assert.deepEqual(Object.keys(intros).sort(), TRACKS.map(({ id }) => id).sort());
  for (const line of [...djLines.play, ...djLines.stop, ...Object.values(intros)])
    assertCleanLine('dj', line);
});

test('con una sola frase por fuente la repite en vez de callar', () => {
  let t = 0;
  const brain = createBossBrain({
    lines: { poke: ['Una.'], music: ['Dos.'] },
    now: () => t,
    random: () => 0,
  });
  assert.equal(brain.react('poke'), 'Una.');
  assert.equal(brain.react('poke'), 'Una.');
  t += BUBBLE_GAP_MS;
  assert.equal(brain.react('music'), 'Dos.');
});

test('sin hueco (DJ Gengis) contesta siempre, aunque se le toque muy seguido', () => {
  const brain = createBossBrain({ lines: djLines, gap: 0, now: () => 0 });
  for (let i = 0; i < 20; i++) {
    assert.ok(brain.react('stop'));
    assert.ok(brain.react('play'));
  }
});

test('una fuente desconocida no contesta', () => {
  const brain = createBossBrain({ lines: bossLines, now: () => 0, random: () => 0 });
  assert.equal(brain.react('nada'), null);
});

test('tocarlo, la Pokédex y la caja siempre contestan, aunque el jefe acabe de hablar', () => {
  for (const source of ALWAYS) {
    let t = 0;
    const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
    assert.ok(brain.react('music'));
    t = 100;
    assert.ok(brain.react(source), `${source} esperó el hueco`);
  }
});

test('lost-maze contesta dos veces seguidas sin esperar el hueco', () => {
  const t = 0;
  const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
  const first = brain.react('lost-maze');
  assert.ok(first, 'la primera vez no contesta');
  const second = brain.react('lost-maze');
  assert.ok(second, 'la segunda vez esperó el hueco');
  assert.notEqual(second, first);
});

test('cualquier fuente que empiece por lost- contesta sin hueco, aunque no esté en la lista', () => {
  const lines = { music: ['Disco.'], 'lost-nuevo': ['Uno.', 'Dos.'] };
  const brain = createBossBrain({ lines, now: () => 0, random: () => 0 });
  assert.ok(brain.react('music'));
  assert.ok(brain.react('lost-nuevo'), 'lost-nuevo esperó el hueco');
});

test('hay al menos 20 frases, 6 por fuente (4 al devolver la Pokédex, 5 en la caja), sin repetir entre fuentes', () => {
  assert.deepEqual(Object.keys(bossLines).sort(), [...SOURCES].sort());
  const all = SOURCES.flatMap((source) => bossLines[source]);
  assert.ok(all.length >= 20, `solo ${all.length}`);
  for (const source of SOURCES) {
    const min = source === 'pokedexBack' ? 4 : source.startsWith('lost-') ? 5 : 6;
    assert.ok(bossLines[source].length >= min, `${source}: ${bossLines[source].length}`);
  }
  assert.equal(new Set(all).size, all.length, 'hay frases repetidas');
});

test('el filtro de onomatopeyas rechaza Zzz pero deja pasar pizza', () => {
  assert.ok(SPELLED.some((pattern) => pattern.test('Zzz... un rato más')));
  assert.ok(SPELLED.some((pattern) => pattern.test('zzzz')));
  assert.ok(!SPELLED.some((pattern) => pattern.test('Una pizza para el jefe')));
});

// Solo para la Pokédex y la caja (las demás se aceptaron antes de esta regla).
test('las frases de la Pokédex y de la caja no deletrean onomatopeyas ni dicen en qué estado está el jefe', () => {
  for (const source of ['pokedex', 'pokedexBack', ...LOST_SOURCES]) {
    assert.ok(bossLines[source], `falta la fuente ${source}`);
    for (const line of bossLines[source]) assertNoSpelledOrState(source, line);
  }
});

test('ninguna frase está vacía, pasa de 80 caracteres ni lleva palabras de la lista negra', () => {
  for (const source of SOURCES) {
    assert.ok(bossLines[source], `falta la fuente ${source}`);
    for (const line of bossLines[source].flat()) assertCleanLine(source, line);
  }
});
