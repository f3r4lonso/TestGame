// Física del laberinto de bolita, sin DOM. Todo se mide en celdas; el centro de la celda i está en i + 0.5.
// Niveles en ASCII: '#' pared, '.' suelo, 'S' salida de la bola, 'O' agujero.

export const BALL_RADIUS = 0.3; // celdas
export const HOLE_RADIUS = 0.35; // si el centro de la bola queda a menos, cae
export const ACCEL = 16; // celdas/s² con la inclinación al máximo
export const FRICTION = 1.4; // 1/s: la velocidad se multiplica por e^(-FRICTION·dt)
export const BOUNCE = 0.35; // parte de la velocidad que conserva al rebotar
export const MAX_SPEED = 12; // celdas/s
export const MAX_SUBSTEP_MOVE = 0.2; // celdas por subpaso: menos que el radio, nunca entra en una pared
export const MAX_SUBSTEP_DT = 1 / 120; // s, para que el rozamiento y la aceleración vayan finos

export const LEVELS = [
  ['#######', '#S....#', '#####.#', '#.....#', '#.#####', '#....O#', '#######'],
  [
    '#########',
    '#S..#...#',
    '###.#.#.#',
    '#...#.#.#',
    '#.###.#.#',
    '#.....#.#',
    '#######.#',
    '#O......#',
    '#########',
  ],
  [
    '###########',
    '#S#.....#.#',
    '#.#.###.#.#',
    '#.#.#...#.#',
    '#...#.###.#',
    '#####.....#',
    '#.....#.###',
    '#.#####..O#',
    '###########',
  ],
  [
    '#############',
    '#S....#.....#',
    '####..#.###.#',
    '#.....#...#.#',
    '#.#######.#.#',
    '#.#.....#.#.#',
    '#.#.###.#.#.#',
    '#...#O..#...#',
    '#############',
  ],
  [
    '#############',
    '#S#.....#...#',
    '#.#.###.#.#.#',
    '#.#...#...#.#',
    '#.###.#####.#',
    '#...#.....#.#',
    '###.#####.#.#',
    '#...#...#.#.#',
    '#.###.#.#.#.#',
    '#.....#...#O#',
    '#############',
  ],
];

const key = (x, y) => `${x},${y}`;

export function createMaze(level) {
  const walls = new Set();
  let start = null;
  let hole = null;
  level.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === '#') walls.add(key(x, y));
      else if (char === 'S') start = { x: x + 0.5, y: y + 0.5 };
      else if (char === 'O') hole = { x: x + 0.5, y: y + 0.5 };
    });
  });
  return { cols: level[0].length, rows: level.length, walls, start, hole };
}

export function createBall(maze) {
  return { x: maze.start.x, y: maze.start.y, vx: 0, vy: 0, won: false };
}

function isWall(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return true;
  return maze.walls.has(key(x, y));
}

// Saca la bola de las paredes vecinas y amortigua la velocidad que iba contra ellas.
function collide(maze, ball) {
  const cx = Math.floor(ball.x);
  const cy = Math.floor(ball.y);
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) {
      if (!isWall(maze, x, y)) continue;
      const nx = Math.max(x, Math.min(ball.x, x + 1));
      const ny = Math.max(y, Math.min(ball.y, y + 1));
      let dx = ball.x - nx;
      let dy = ball.y - ny;
      const dist = Math.hypot(dx, dy);
      if (dist >= BALL_RADIUS) continue;
      if (dist === 0) {
        // No debería pasar (cada subpaso avanza menos que el radio): se empuja hacia el centro de su celda.
        dx = cx + 0.5 - ball.x || 1;
        dy = cy + 0.5 - ball.y;
      }
      const len = Math.hypot(dx, dy);
      const ux = dx / len;
      const uy = dy / len;
      const push = BALL_RADIUS - dist;
      ball.x += ux * push;
      ball.y += uy * push;
      const into = ball.vx * ux + ball.vy * uy;
      if (into < 0) {
        ball.vx -= (1 + BOUNCE) * into * ux;
        ball.vy -= (1 + BOUNCE) * into * uy;
      }
    }
  }
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed;
    ball.vy *= MAX_SPEED / speed;
  }
}

const clampTilt = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

// Devuelve una bola nueva tras `dt` segundos con la inclinación `tilt` (cada eje en [-1, 1]).
export function step(maze, ball, tilt, dt) {
  const next = { ...ball };
  if (next.won || !(dt > 0)) return next;
  const ax = clampTilt(tilt?.x) * ACCEL;
  const ay = clampTilt(tilt?.y) * ACCEL;
  clampSpeed(next);
  // Peor caso de velocidad en este paso, para repartirlo en subpasos que no atraviesen nada.
  const reach = (MAX_SPEED + ACCEL * dt) * dt;
  const count = Math.max(1, Math.ceil(dt / MAX_SUBSTEP_DT), Math.ceil(reach / MAX_SUBSTEP_MOVE));
  const h = dt / count;
  const drag = Math.exp(-FRICTION * h);
  for (let i = 0; i < count; i++) {
    next.vx = (next.vx + ax * h) * drag;
    next.vy = (next.vy + ay * h) * drag;
    clampSpeed(next);
    next.x += next.vx * h;
    next.y += next.vy * h;
    collide(maze, next);
    if (Math.hypot(next.x - maze.hole.x, next.y - maze.hole.y) < HOLE_RADIUS) {
      next.won = true;
      break;
    }
  }
  return next;
}
