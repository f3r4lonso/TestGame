import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { games } from '../../games/portal/catalog.js';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('la descripción de la página cuenta los juegos del catálogo', () => {
  const [, count] = html.match(/name="description"\s+content="[^"]*?(\d+) juegos/) ?? [];
  assert.equal(Number(count), games.length);
});

test('la lista sin JavaScript enlaza todos los juegos del catálogo', () => {
  const noScript = html.slice(html.indexOf('class="no-script"'));
  for (const { title, path } of games) {
    assert.ok(noScript.includes(`href="${path}"`), `${title}: falta ${path}`);
  }
});
