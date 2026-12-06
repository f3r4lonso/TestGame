import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, BLOCK, blockToTile } from '../../games/senda3d/sim/index.js';
import { generateLoop } from '../../games/senda3d/sim/map.js';

test('el mapa es un bucle de bloques válido (16×10, 24–34) para las semillas 1..100', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { width, height, path } = createRun({ seed }).map;
    assert.equal(width, 16);
    assert.equal(height, 10);
    const n = path.length;
    assert.ok(n >= 24 && n <= 34, `semilla ${seed}: ${n} bloques`);
    const seen = new Set();
    path.forEach((c) => {
      assert.ok(c.x >= 1 && c.x < width - 1 && c.y >= 1 && c.y < height - 1, 'con margen');
      seen.add(c.y * width + c.x);
    });
    assert.equal(seen.size, n, 'sin bloques repetidos');
    for (let i = 0; i < n; i++) {
      const a = path[i];
      const b = path[(i + 1) % n];
      assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, 'vecinos ortogonales');
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const d = Math.abs(a.x - path[j].x) + Math.abs(a.y - path[j].y);
        const adj = (j - i + n) % n === 1 || (i - j + n) % n === 1;
        if (d === 1) assert.ok(adj, `semilla ${seed}: pasillo doble en ${i},${j}`);
      }
    }
  }
});

test('el generador varía con la semilla', () => {
  const shapes = new Set();
  for (let seed = 1; seed <= 30; seed++) shapes.add(JSON.stringify(generateLoop(seed).path));
  assert.ok(shapes.size > 20);
});

test('BLOCK = 2 y blockToTile multiplica', () => {
  assert.equal(BLOCK, 2);
  assert.equal(blockToTile(3), 6);
  assert.equal(blockToTile(1.5), 3);
});
