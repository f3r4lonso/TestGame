import assert from 'node:assert/strict';
import test from 'node:test';
import { solved, turn, isSolved } from '../../games/cubo/model.js';
import { createSession } from '../../games/cubo/session.js';

const inverse = (move) => ({ ...move, dir: -move.dir });
const sequence = [
  { axis: 0, layer: 1, dir: 1 },
  { axis: 2, layer: 0, dir: -1 },
];
const solution = [...sequence].reverse().map(inverse);

test('54 pegatinas distintas, nueve de cada color', () => {
  const start = solved();
  assert.equal(start.length, 54);
  assert.equal(new Set(start.map(({ position, normal }) => `${position}:${normal}`)).size, 54);
  const colors = new Set(start.map((s) => s.color));
  assert.equal(colors.size, 6);
  for (const color of colors) assert.equal(start.filter((s) => s.color === color).length, 9);
  assert.ok(isSolved(start));
});

for (const axis of [0, 1, 2]) {
  test(`eje ${axis}: mano derecha, inversos, cuatro giros y rotación global`, () => {
    const start = solved();
    const original = structuredClone(start);
    let rotated = start;
    for (const layer of [-1, 0, 1]) {
      const move = { axis, layer, dir: 1 };
      const next = turn(start, move);
      assert.deepEqual(start, original);
      assert.ok(!isSolved(next));
      const rotate = (v) => {
        const out = [...v];
        out[(axis + 1) % 3] = -v[(axis + 2) % 3] || 0;
        out[(axis + 2) % 3] = v[(axis + 1) % 3];
        return out;
      };
      assert.deepEqual(
        next,
        start.map(({ position, normal, color }) =>
          position[axis] === layer
            ? { position: rotate(position), normal: rotate(normal), color }
            : { position, normal, color },
        ),
      );
      assert.deepEqual(turn(next, inverse(move)), start);
      assert.deepEqual([move, move, move].reduce(turn, next), start);
      rotated = turn(rotated, move);
    }
    assert.notDeepEqual(rotated, start);
    assert.ok(isSolved(rotated));
  });
}

test('mezcla reversible y mezcla por defecto no resuelta', () => {
  const start = solved();
  const mixed = sequence.reduce(turn, start);
  assert.ok(!isSolved(mixed));
  assert.deepEqual(solution.reduce(turn, mixed), start);
  const game = createSession();
  game.shuffle();
  assert.ok(!isSolved(game.state));
  assert.equal(game.moves, 0);
  assert.equal(game.canUndo, false);
});

test('el primer giro arranca el reloj y el resultado queda fijo al seguir jugando', () => {
  const game = createSession();
  assert.ok(isSolved(game.state));
  game.shuffle(sequence);
  assert.equal(game.startedAt, null);
  game.play(solution[0], 1000);
  assert.equal(game.startedAt, 1000);
  assert.equal(game.result, null);
  game.play(solution[1], 1500);
  const record = { elapsed: 500, moves: 2, eligible: true };
  assert.ok(isSolved(game.state));
  assert.deepEqual(game.result, record);
  game.play(sequence[0], 1700);
  assert.ok(!isSolved(game.state));
  game.play(inverse(sequence[0]), 1800);
  assert.deepEqual(game.result, record);
  game.shuffle(sequence);
  assert.equal(game.result, null);
});

test('deshacer cuenta, respeta la mezcla y reiniciar excluye el récord', () => {
  const game = createSession();
  game.shuffle(sequence);
  const mixed = sequence.reduce(turn, solved());
  game.play(solution[0], 100);
  assert.equal(game.canUndo, true);
  assert.deepEqual(game.undo(200), inverse(solution[0]));
  assert.equal(game.moves, 2);
  assert.equal(game.canUndo, false);
  assert.equal(game.undo(300), undefined);
  assert.equal(game.moves, 2);
  assert.deepEqual(game.state, mixed);
  game.play(solution[0], 400);
  game.reset();
  assert.deepEqual(game.state, mixed);
  assert.equal(game.moves, 0);
  assert.equal(game.canUndo, false);
  assert.equal(game.startedAt, null);
  assert.equal(game.result, null);
  game.play(solution[0], 500);
  game.play(solution[1], 800);
  assert.ok(isSolved(game.state));
  assert.deepEqual(game.result, { elapsed: 300, moves: 2, eligible: false });
});
