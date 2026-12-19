// Física del laberinto de bolita: niveles, aceleración, paredes y agujero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBall, createMaze, LEVELS, step } from '../../games/portal/lost/maze-physics.js';

const RADIUS = 0.3;
const EPS = 1e-6;

// Posición de un carácter en un nivel ASCII.
function find(level, char) {
  const found = [];
  level.forEach((row, y) => [...row].forEach((c, x) => c === char && found.push({ x, y })));
  return found;
}

const isWall = (level, x, y) => level[Math.floor(y)]?.[Math.floor(x)] !== '.' &&
  !['S', 'O'].includes(level[Math.floor(y)]?.[Math.floor(x)]);

// La bola nunca solapa una pared: su centro está en suelo y a ≥ radio de cada celda de pared vecina.
function assertNotInWall(level, ball, label) {
  assert.ok(Number.isFinite(ball.x) && Number.isFinite(ball.y), `${label}: posición no finita`);
  assert.ok(!isWall(level, ball.x, ball.y), `${label}: centro en pared (${ball.x}, ${ball.y})`);
  const cx = Math.floor(ball.x);
  const cy = Math.floor(ball.y);
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) {
      if (!isWall(level, x, y)) continue;
      const nx = Math.max(x, Math.min(ball.x, x + 1));
      const ny = Math.max(y, Math.min(ball.y, y + 1));
      const d = Math.hypot(ball.x - nx, ball.y - ny);
      assert.ok(d >= RADIUS - 0.02, `${label}: solapa la pared (${x}, ${y}) a ${d.toFixed(3)}`);
    }
  }
}

function run(maze, ball, tilt, dt, seconds, check) {
  for (let t = 0; t < seconds - EPS; t += dt) {
    ball = step(maze, ball, tilt, dt);
    check?.(ball);
  }
  return ball;
}

test('hay al menos 5 niveles rectangulares, cerrados, con una salida y un agujero alcanzable', () => {
  assert.ok(LEVELS.length >= 5, `solo ${LEVELS.length} niveles`);
  LEVELS.forEach((level, n) => {
    const label = `nivel ${n + 1}`;
    assert.ok(level.length >= 3, label);
    const width = level[0].length;
    for (const row of level) {
      assert.equal(row.length, width, `${label}: filas de distinto ancho`);
      assert.match(row, /^[#.SO]+$/, `${label}: carácter desconocido en «${row}»`);
    }
    assert.equal(find(level, 'S').length, 1, `${label}: debe tener un S`);
    assert.equal(find(level, 'O').length, 1, `${label}: debe tener un O`);
    assert.match(level[0], /^#+$/, `${label}: borde superior abierto`);
    assert.match(level.at(-1), /^#+$/, `${label}: borde inferior abierto`);
    for (const row of level) assert.ok(row[0] === '#' && row.at(-1) === '#', `${label}: borde lateral`);

    // BFS de S a O por celdas que no son pared.
    const [start] = find(level, 'S');
    const [hole] = find(level, 'O');
    const seen = new Set([`${start.x},${start.y}`]);
    const queue = [start];
    while (queue.length) {
      const { x, y } = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { x: x + dx, y: y + dy };
        const key = `${next.x},${next.y}`;
        if (seen.has(key) || level[next.y]?.[next.x] === '#' || level[next.y]?.[next.x] === undefined) continue;
        seen.add(key);
        queue.push(next);
      }
    }
    assert.ok(seen.has(`${hole.x},${hole.y}`), `${label}: el agujero no se alcanza`);
  });
});

test('createMaze lee medidas, paredes, salida y agujero de cada nivel', () => {
  for (const level of LEVELS) {
    const maze = createMaze(level);
    assert.equal(maze.rows, level.length);
    assert.equal(maze.cols, level[0].length);
    assert.ok(maze.walls instanceof Set);
    assert.equal(maze.walls.size, level.join('').split('#').length - 1, 'una entrada por pared');
    const [s] = find(level, 'S');
    const [o] = find(level, 'O');
    assert.deepEqual([Math.floor(maze.start.x), Math.floor(maze.start.y)], [s.x, s.y]);
    assert.deepEqual([Math.floor(maze.hole.x), Math.floor(maze.hole.y)], [o.x, o.y]);
  }
});

test('la bola nace parada en el centro de la salida y sin ganar', () => {
  const level = LEVELS[0];
  const ball = createBall(createMaze(level));
  const [s] = find(level, 'S');
  assert.equal(ball.x, s.x + 0.5);
  assert.equal(ball.y, s.y + 0.5);
  assert.equal(ball.vx, 0);
  assert.equal(ball.vy, 0);
  assert.equal(ball.won, false);
});

const OPEN = [
  '#######',
  '#.....#',
  '#.S...#',
  '#.....#',
  '#O....#',
  '#######',
];

test('inclinar a la derecha acelera hacia la derecha; hacia abajo, hacia abajo', () => {
  const maze = createMaze(OPEN);
  let ball = step(maze, createBall(maze), { x: 1, y: 0 }, 1 / 60);
  assert.ok(ball.vx > 0, `vx = ${ball.vx}`);
  ball = step(maze, createBall(maze), { x: 0, y: 1 }, 1 / 60);
  assert.ok(ball.vy > 0, `vy = ${ball.vy}`);
  ball = step(maze, createBall(maze), { x: 0, y: 0 }, 1 / 60);
  assert.equal(ball.vx, 0);
  assert.equal(ball.vy, 0);
});

test('sin inclinación, el rozamiento la frena', () => {
  const maze = createMaze(OPEN);
  let ball = createBall(maze);
  ball = run(maze, ball, { x: 1, y: 0 }, 1 / 60, 0.2);
  const speed = Math.abs(ball.vx);
  assert.ok(speed > 0);
  ball = run(maze, ball, { x: 0, y: 0 }, 1 / 60, 0.2);
  assert.ok(Math.abs(ball.vx) < speed, 'no frena');
});

test('5 s contra la pared a máxima inclinación: sigue en el suelo, sin solaparla', () => {
  for (const tilt of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: -1 }]) {
    const maze = createMaze(OPEN);
    const ball = run(maze, createBall(maze), tilt, 1 / 60, 5, (b) => assertNotInWall(OPEN, b, JSON.stringify(tilt)));
    assert.ok(!ball.won, 'no debía caer en el agujero');
  }
});

const THIN_V = [
  '#########',
  '#S..#...#',
  '#...#..O#',
  '#########',
];
const THIN_H = [
  '#####',
  '#S..#',
  '#...#',
  '#####',
  '#...#',
  '#.O.#',
  '#####',
];

test('con dt grande (0,5 s) y mucha velocidad no atraviesa una pared de una celda', () => {
  const cases = [
    { level: THIN_V, tilt: { x: 1, y: 0 }, push: { vx: 1000, vy: 0 }, limit: (b) => b.x < 4 },
    { level: THIN_H, tilt: { x: 0, y: 1 }, push: { vx: 0, vy: 1000 }, limit: (b) => b.y < 3 },
  ];
  for (const { level, tilt, push, limit } of cases) {
    const maze = createMaze(level);
    let ball = { ...createBall(maze), ...push };
    for (let i = 0; i < 20; i++) {
      ball = step(maze, ball, tilt, 0.5);
      assert.ok(limit(ball), `atravesó la pared: (${ball.x}, ${ball.y}) en el paso ${i}`);
      assertNotInWall(level, ball, `paso ${i}`);
      assert.equal(ball.won, false);
    }
  }
});

test('colocada en el agujero gana; lejos de él, no', () => {
  const maze = createMaze(OPEN);
  const [o] = find(OPEN, 'O');
  let ball = { ...createBall(maze), x: o.x + 0.5, y: o.y + 0.5, vx: 0, vy: 0 };
  ball = step(maze, ball, { x: 0, y: 0 }, 1 / 60);
  assert.equal(ball.won, true);
  const far = step(maze, createBall(maze), { x: 0, y: 0 }, 1 / 60);
  assert.equal(far.won, false);
});

test('rodando hasta el agujero acaba ganando', () => {
  const maze = createMaze(OPEN);
  let ball = createBall(maze);
  // S en (2,2), O en (1,4): abajo a la izquierda.
  let won = false;
  for (let i = 0; i < 60 * 10 && !won; i++) {
    ball = step(maze, ball, { x: -0.6, y: 1 }, 1 / 60);
    won = ball.won;
  }
  assert.ok(won, 'no llegó al agujero en 10 s');
});
