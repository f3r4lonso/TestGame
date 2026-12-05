import test from 'node:test';
import assert from 'node:assert/strict';
import { ticksForFrame } from '../../games/senda/clock.js';

test('100 ms a x1 es 1 tick', () => {
  assert.deepEqual(ticksForFrame(100, 1, 0), { ticks: 1, carryMs: 0 });
});

test('150 ms a x1 es 1 tick y 50 de resto', () => {
  assert.deepEqual(ticksForFrame(150, 1, 0), { ticks: 1, carryMs: 50 });
});

test('el resto se acumula entre fotogramas', () => {
  const a = ticksForFrame(60, 1, 0);
  assert.deepEqual(a, { ticks: 0, carryMs: 60 });
  assert.deepEqual(ticksForFrame(60, 1, a.carryMs), { ticks: 1, carryMs: 20 });
});

test('10 000 ms a x1 se limitan a 20 ticks y se descarta el exceso', () => {
  assert.deepEqual(ticksForFrame(10000, 1, 0), { ticks: 20, carryMs: 0 });
});

test('a x2 cada tick dura 50 ms y el tope es 40', () => {
  assert.deepEqual(ticksForFrame(100, 2, 0), { ticks: 2, carryMs: 0 });
  assert.deepEqual(ticksForFrame(10000, 2, 0), { ticks: 40, carryMs: 0 });
});

test('en pausa no hay ticks y el resto se pierde', () => {
  assert.deepEqual(ticksForFrame(5000, 0, 70), { ticks: 0, carryMs: 0 });
});

test('un tiempo negativo no produce ticks', () => {
  assert.equal(ticksForFrame(-50, 1, 0).ticks, 0);
});
