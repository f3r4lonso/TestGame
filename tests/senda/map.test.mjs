import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFloat, nextInt, seedFrom } from '../../games/senda/sim/rng.js';
import { generateLoop } from '../../games/senda/sim/loop-map.js';

test('misma semilla, mismos números', () => {
  const a = { rng: 42 };
  const b = { rng: 42 };
  const c = { rng: 43 };
  const ra = [];
  const rb = [];
  const rc = [];
  for (let i = 0; i < 100; i++) {
    ra.push(nextFloat(a));
    rb.push(nextFloat(b));
    rc.push(nextFloat(c));
  }
  assert.deepEqual(ra, rb);
  assert.notDeepEqual(ra, rc);
  assert.ok(ra.every((v) => v >= 0 && v < 1));
  assert.ok(nextInt({ rng: 1 }, 5) < 5);
  assert.equal(seedFrom('senda'), seedFrom('senda'));
  assert.notEqual(seedFrom('senda'), seedFrom('eterna'));
});

test('el bucle es cerrado y válido', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { width, height, path } = generateLoop(seed);
    const n = path.length;
    assert.equal(width, 21);
    assert.equal(height, 12);
    assert.ok(n >= 36 && n <= 44, `semilla ${seed}: longitud ${n}`);
    const seen = new Set();
    for (const c of path) {
      assert.ok(c.x >= 0 && c.x < width && c.y >= 0 && c.y < height, `semilla ${seed}: fuera`);
      const k = `${c.x},${c.y}`;
      assert.ok(!seen.has(k), `semilla ${seed}: repetida ${k}`);
      seen.add(k);
    }
    for (let i = 0; i < n; i++) {
      const a = path[i];
      const b = path[(i + 1) % n];
      assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, `semilla ${seed}: salto en ${i}`);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const adj = Math.abs(a.x - path[j].x) + Math.abs(a.y - path[j].y) === 1;
        const neighbour = j === (i + 1) % n || j === (i - 1 + n) % n;
        assert.ok(!adj || neighbour, `semilla ${seed}: pasillo doble en ${i}/${j}`);
      }
    }
  }
});

test('deterministico', () => {
  assert.deepEqual(generateLoop(7), generateLoop(7));
});
