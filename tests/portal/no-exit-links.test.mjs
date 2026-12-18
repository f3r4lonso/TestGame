// Los juegos se cargan dentro de un iframe del salón. Un enlace de un juego hacia el índice
// del portal cargaría el salón dentro del propio iframe (salones anidados). La salida al
// salón la da el marco del portal, nunca el juego.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const gamesDir = new URL('../../games/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const skip = new Set(['vendor', 'portal', 'online']);

const games = readdirSync(gamesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !skip.has(d.name))
  .map((d) => d.name)
  .filter((name) => existsSync(join(gamesDir, name, 'index.html')));

test('hay juegos que revisar', () => {
  assert.ok(games.length > 0);
});

for (const name of games) {
  test(`${name}: no enlaza al índice del portal`, () => {
    const html = readFileSync(join(gamesDir, name, 'index.html'), 'utf8');
    const bad = [
      ...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']((?:\.\.\/)+(?:index\.html)?)["']/gi),
    ].map((m) => m[1]);
    assert.deepEqual(bad, [], 'enlace al portal dentro de un juego');
    assert.ok(!/Volver al salón/i.test(html), 'texto «Volver al salón» dentro de un juego');
  });
}
