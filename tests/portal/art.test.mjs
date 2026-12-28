import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bossArt } from '../../games/portal/assets/boss-art.js';
import { cabinetArt, cabinetColors } from '../../games/portal/assets/cabinet-art.js';
import { deskArt } from '../../games/portal/assets/desk-art.js';
import { desks } from '../../games/portal/desk-lines.js';
import { games } from '../../games/portal/catalog.js';

const BODIES = ['counter', 'chair'];
const EMOJI = /\p{Extended_Pictographic}/u;
const idsOf = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
const tagsWith = (svg, text) => (svg.match(/<[a-z][^>]*>/gi) ?? []).filter((t) => t.includes(text));

// Cada etiqueta abierta se cierra: estos dibujos se insertan tal cual en la página.
function assertBalanced(svg, name) {
  const open = [];
  for (const [, close, tag, self] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(open.pop(), tag, `${name}: cierre de ${tag}`);
    else if (!self) open.push(tag);
  }
  assert.deepEqual(open, [], `${name}: etiquetas sin cerrar`);
}

test('cada juego tiene un dibujo propio, con partes móviles y sin emojis', () => {
  const seen = new Set();
  for (const { id } of games) {
    const art = cabinetArt(id);
    assert.ok(art.trim(), id);
    assert.equal(seen.has(art), false, `${id}: dibujo repetido`);
    seen.add(art);
    assert.match(art, /class="loop-/, id);
    assert.doesNotMatch(art, EMOJI, id);
    assert.doesNotMatch(art, /undefined|NaN/, id);
    assertBalanced(art, id);
  }
});

test('Mundial 2026 tiene un balón animado independiente de la cabeza', () => {
  const svg = cabinetArt('mundial-2026');
  assert.match(svg, /<g class="loop-mundial-ball"><circle/);
  assert.match(svg, /<g data-part="head">/);
});

test('las clases loop-* no se comparten entre juegos', () => {
  const classes = games.flatMap(({ id }) => [
    ...new Set([...cabinetArt(id).matchAll(/class="(loop-[^"]+)"/g)].map((match) => match[1])),
  ]);
  assert.equal(new Set(classes).size, classes.length, `clases repetidas: ${classes}`);
});

test('cada juego tiene un color de mueble propio', () => {
  assert.deepEqual(Object.keys(cabinetColors).sort(), games.map((game) => game.id).sort());
  for (const color of Object.values(cabinetColors)) assert.match(color, /^#[0-9a-f]{6}$/);
  assert.equal(new Set(Object.values(cabinetColors)).size, games.length);
});

test('un juego desconocido falla con un error claro', () => {
  assert.throws(() => cabinetArt('no-existe'), /no-existe/);
});

test('el jefe tiene nariz, párpados, sueño y bolsillo vacío en los dos cuerpos', () => {
  for (const body of BODIES) {
    const svg = bossArt({ body });
    assert.match(svg, /^<svg[^>]* viewBox="/);
    assert.match(svg, /<\/svg>$/);
    for (const part of ['nose', 'lid', 'sleep']) {
      assert.equal(tagsWith(svg, `data-part="${part}"`).length, 1, `${body}: ${part}`);
    }
    assert.match(svg, /<g data-pocket[^>]*><\/g>/, body);
    assert.doesNotMatch(svg, EMOJI, body);
    assert.doesNotMatch(svg, /undefined|NaN/, body);
    assertBalanced(svg, body);
  }
  assert.notEqual(bossArt({ body: 'counter' }), bossArt({ body: 'chair' }));
  assert.throws(() => bossArt({ body: 'sofa' }), /sofa/);
});

test('cada persona de la entrada tiene su dibujo, con las piezas móviles, y el mismo guion', () => {
  const script = Object.keys(desks.boss).sort();
  assert.deepEqual(Object.keys(desks).sort(), ['boss', 'dj', 'hacker']);
  for (const [who, lines] of Object.entries(desks)) {
    const svg = deskArt(who);
    for (const part of ['nose', 'lid', 'sleep']) {
      const tags = tagsWith(svg, `data-part="${part}"`);
      assert.equal(tags.length, 1, `${who}: ${part}`);
      assert.doesNotMatch(tags[0], /\stransform=/, `${who}: ${part}`);
    }
    assert.doesNotMatch(svg, EMOJI, who);
    assert.doesNotMatch(svg, /undefined|NaN/, who);
    assertBalanced(svg, who);
    assert.deepEqual(Object.keys(lines).sort(), script, who);
    for (const line of Object.values(lines).flat()) {
      if (typeof line === 'string') assert.ok(line.length <= 80, `${who}: ${line}`);
    }
    assert.match(lines.known('Lola'), /Lola/);
    assert.match(lines.wrote('Lola', 'aloL'), /«aloL».*«Lola»/);
    assert.doesNotMatch(lines.wrote('Ana', null), /null/);
  }
  assert.throws(() => deskArt('nadie'), /nadie/);
});

test('los ids no chocan entre juegos ni con los dos jefes, y toda referencia existe', () => {
  const drawings = [
    ...games.map((game) => cabinetArt(game.id)),
    ...BODIES.map((body) => bossArt({ body })),
    deskArt('dj'),
    deskArt('hacker'),
  ];
  const ids = drawings.flatMap(idsOf);
  assert.equal(new Set(ids).size, ids.length, `ids repetidos: ${ids}`);
  for (const svg of drawings) {
    const own = idsOf(svg);
    for (const [, ref] of svg.matchAll(/(?:url\(|href=")#([^)"]+)/g)) assert.ok(own.includes(ref));
  }
});

// Una transformación CSS sustituye al atributo `transform`: la pieza saltaría al animarla.
test('las piezas que se mueven por CSS no llevan atributo transform', () => {
  const moving = [
    ...games.flatMap((game) => tagsWith(cabinetArt(game.id), 'class="loop-')),
    ...BODIES.flatMap((body) => tagsWith(bossArt({ body }), 'data-part="')),
  ];
  for (const tag of moving) assert.doesNotMatch(tag, /\stransform=/, tag);
});

test('las fuentes son WOFF2 y llevan su licencia', () => {
  const fonts = new URL('../../games/portal/assets/fonts/', import.meta.url);
  for (const [file, license] of [
    ['bungee-latin.woff2', 'bungee-OFL.txt'],
    ['familjen-grotesk-latin.woff2', 'familjen-grotesk-OFL.txt'],
  ]) {
    assert.equal(readFileSync(new URL(file, fonts)).toString('latin1', 0, 4), 'wOF2', file);
    assert.match(readFileSync(new URL(license, fonts), 'utf8'), /SIL OPEN FONT LICENSE/i, license);
  }
});
