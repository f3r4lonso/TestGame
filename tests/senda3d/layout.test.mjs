import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK,
  blockToTile,
  tileToBlock,
  blockCenter,
  worldToBlock,
  blockTiles,
  creatureSlots,
  mountainGroupSizes,
  tileVariant,
  roundDisplay,
} from '../../games/senda3d/layout.js';

test('bloque ↔ casilla: 1 bloque = 2 × 2 casillas', () => {
  assert.equal(BLOCK, 2);
  assert.equal(blockToTile(5), 10);
  assert.equal(tileToBlock(10), 5);
  assert.equal(tileToBlock(11), 5);
  assert.equal(tileToBlock(0), 0);
  assert.deepEqual(blockCenter(3, 2), { x: 7, z: 5 });
  assert.deepEqual(worldToBlock(7, 5), { x: 3, y: 2 });
  assert.deepEqual(worldToBlock(6.01, 4.99), { x: 3, y: 2 });
  assert.deepEqual(worldToBlock(5.99, 3.99), { x: 2, y: 1 });
  // El mapa completo: 16 × 10 bloques = 32 × 20 casillas
  assert.equal(blockToTile(16), 32);
  assert.equal(blockToTile(10), 20);
});

test('blockTiles: las 4 casillas del bloque', () => {
  assert.deepEqual(blockTiles(2, 1), [
    { x: 4, y: 2 },
    { x: 5, y: 2 },
    { x: 4, y: 3 },
    { x: 5, y: 3 },
  ]);
  // Ida y vuelta: el centro de cada casilla cae en el mismo bloque
  for (const t of blockTiles(7, 4))
    assert.deepEqual(worldToBlock(t.x + 0.5, t.y + 0.5), { x: 7, y: 4 });
});

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

test('creatureSlots: hasta 5 criaturas dentro del bloque, sin pisar al héroe ni entre sí', () => {
  for (let n = 1; n <= 5; n++) {
    for (const [dx, dz] of DIRS) {
      const s = creatureSlots(n, dx, dz);
      assert.equal(s.length, n);
      for (const p of s) {
        assert.ok(Math.abs(p.x) <= 0.95 && Math.abs(p.z) <= 0.95, `dentro del bloque ${n}`);
        assert.ok(Math.hypot(p.x, p.z) >= 0.7, 'lejos del héroe (centro)');
      }
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const d = Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z);
          assert.ok(d >= 0.95, `criaturas ${i} y ${j} separadas (${d.toFixed(2)})`);
        }
      }
    }
  }
  assert.deepEqual(creatureSlots(0), []);
  assert.equal(creatureSlots(9).length, 5);
});

test('creatureSlots: la primera criatura queda delante del héroe', () => {
  const [p] = creatureSlots(1, 0, 1);
  assert.ok(p.z > 0.8 && Math.abs(p.x) < 1e-9);
  const [q] = creatureSlots(1, -1, 0);
  assert.ok(q.x < -0.8 && Math.abs(q.z) < 1e-9);
});

const T = (card, x, y) => ({ card, x, y });

test('mountainGroupSizes: grupos conectados ortogonalmente', () => {
  const a = T('montana', 2, 2);
  const b = T('montana', 3, 2);
  const c = T('montana', 4, 2);
  const d = T('montana', 6, 6); // aislada
  const e = T('montana', 5, 3); // solo diagonal con c
  const sizes = mountainGroupSizes([a, b, c, d, e, T('pradera', 9, 9)]);
  assert.equal(sizes.get(a), 3);
  assert.equal(sizes.get(c), 3);
  assert.equal(sizes.get(d), 1);
  assert.equal(sizes.get(e), 1);
});

test('tileVariant: cada combo cambia la variante visual', () => {
  const m = [T('montana', 1, 1), T('montana', 2, 1), T('montana', 3, 1)];
  assert.equal(tileVariant(m[1], m), 'cordillera');
  assert.equal(tileVariant(m[0], m.slice(0, 2)), '');
  const pr = T('pradera', 5, 5);
  assert.equal(tileVariant(pr, [pr]), '');
  assert.equal(tileVariant(pr, [pr, T('lago', 6, 6)]), 'vergel'); // en diagonal también toca
  assert.equal(tileVariant(pr, [pr, T('lago', 8, 5)]), '');
  const bo = T('bosque', 5, 5);
  assert.equal(tileVariant(bo, [bo, T('pantano', 4, 5)]), 'podrido');
  assert.equal(tileVariant(bo, [bo, T('pradera', 4, 5)]), 'pradera');
  assert.equal(tileVariant(bo, [bo, T('pradera', 4, 5), T('pantano', 6, 5)]), 'podrido');
  const ce = T('cementerio', 2, 2);
  assert.equal(tileVariant(ce, [ce, T('altar', 3, 2)]), 'necropolis');
  const al = T('altar', 3, 2);
  assert.equal(tileVariant(al, [ce, al]), 'necropolis');
  const to = T('torre', 7, 7);
  assert.equal(tileVariant(to, [to, T('montana', 8, 8)]), 'montana');
  assert.equal(tileVariant(to, [to]), '');
});

test('roundDisplay: enteros, o un decimal por debajo de 1', () => {
  assert.equal(roundDisplay(6.4), 6);
  assert.equal(roundDisplay(6.5), 7);
  assert.equal(roundDisplay(12), 12);
  assert.equal(roundDisplay(0.84), 0.8);
  assert.equal(roundDisplay(NaN), 0);
});
