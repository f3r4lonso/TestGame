import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../games/senda3d/sim/index.js';
import { generateLoop } from '../../games/senda3d/sim/map.js';

test('el mapa es un bucle válido para las semillas 1..100', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { width, height, path } = createRun({ seed }).map;
    assert.equal(width, 32);
    assert.equal(height, 20);
    const n = path.length;
    assert.ok(n >= 70 && n <= 90, `semilla ${seed}: ${n} casillas`);
    const seen = new Set();
    path.forEach((c) => {
      assert.ok(c.x >= 0 && c.x < width && c.y >= 0 && c.y < height);
      seen.add(c.y * width + c.x);
    });
    assert.equal(seen.size, n, 'sin casillas repetidas');
    for (let i = 0; i < n; i++) {
      const a = path[i];
      const b = path[(i + 1) % n];
      assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, 'vecinas ortogonales');
      // sin pasillos dobles
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const d = Math.abs(a.x - path[j].x) + Math.abs(a.y - path[j].y);
        const adj = (j - i + n) % n === 1 || (i - j + n) % n === 1;
        if (d === 1) assert.ok(adj, `semilla ${seed}: pasillo doble en ${i},${j}`);
      }
    }
  }
});

test('el generador casi nunca recurre al respaldo y varía con la semilla', () => {
  const shapes = new Set();
  for (let seed = 1; seed <= 30; seed++) shapes.add(JSON.stringify(generateLoop(seed).path));
  assert.ok(shapes.size > 20);
});
