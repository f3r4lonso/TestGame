/* ============================================================
   Bloques - Reglas basicas clasicas
   ============================================================ */

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const statLines = document.getElementById('stat-lines');
const statLevel = document.getElementById('stat-level');
const statScore = document.getElementById('stat-score');
const finalScore = document.getElementById('final-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const btnRestart = document.getElementById('btn-restart');

const COLS = 10,
  ROWS = 20,
  BLOCK = 24;
// Tamaño lógico del tablero: toda la lógica y el dibujo usan estas medidas.
const W = COLS * BLOCK,
  H = ROWS * BLOCK;
const MAX_CANVAS_SCALE = 4;

// El búfer se ajusta al tamaño en pantalla por devicePixelRatio para que no se vea borroso.
let canvasScale = 1;
function fitCanvas() {
  const cssW = canvas.clientWidth || W;
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.min(MAX_CANVAS_SCALE, (cssW / W) * dpr));
  const bw = Math.round(W * scale),
    bh = Math.round(H * scale);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  canvasScale = bw / W;
  ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', fitCanvas);

const COLORS = {
  I: '#00d9ff',
  O: '#fbc531',
  T: '#a55eea',
  S: '#2ed573',
  Z: '#ff4757',
  J: '#3c82f5',
  L: '#ff9f43',
};
const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

let grid = [];
let current = null;
let next = null;
let gameOver = false;
let score = 0,
  lines = 0,
  level = 1;
let dropCounter = 0;
let dropInterval = 800;
let lastTime = 0;
let particles = [];

function initGrid() {
  grid = [];
  for (let r = 0; r < ROWS; r++) grid[r] = Array(COLS).fill(null);
}

// Bolsa de 7 piezas: reparte las 7 en orden aleatorio antes de repetir.
let bag = [];
function randomPiece() {
  if (bag.length === 0) {
    bag = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
}

function spawnPiece() {
  const type = next || randomPiece();
  next = randomPiece();
  const shape = SHAPES[type];
  current = {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
    color: COLORS[type],
  };
  updateNextPreview();
  if (!valid(current)) {
    gameOver = true;
    endGame();
  }
}

function valid(piece) {
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c]) {
        const nx = piece.x + c,
          ny = piece.y + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && grid[ny][nx]) return false;
      }
    }
  }
  return true;
}

function freeze() {
  for (let r = 0; r < current.shape.length; r++) {
    for (let c = 0; c < current.shape[r].length; c++) {
      if (current.shape[r][c]) {
        const ny = current.y + r,
          nx = current.x + c;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) grid[ny][nx] = current.color;
      }
    }
  }
  clearLines();
  spawnPiece();
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r].every((cell) => cell !== null)) {
      grid.splice(r, 1);
      grid.unshift(Array(COLS).fill(null));
      cleared++;
    }
  }
  if (cleared > 0) {
    const base = [0, 100, 300, 500, 800][cleared] || 1200;
    score += base * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(120, 800 - (level - 1) * 60);
  }
  updateHUD();
}

function rotate(matrix) {
  return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
}

function playerRotate(ccw) {
  // Giro a la izquierda = tres giros a la derecha.
  let newShape = rotate(current.shape);
  if (ccw === true) newShape = rotate(rotate(newShape));
  const old = current.shape;
  const oldX = current.x;
  current.shape = newShape;
  // Si choca con pared o bloques, intenta desplazarla un poco ("wall kick").
  for (const k of [0, -1, 1, -2, 2]) {
    current.x = oldX + k;
    if (valid(current)) return;
  }
  current.shape = old;
  current.x = oldX;
}

function playerMove(dir) {
  current.x += dir;
  if (!valid(current)) current.x -= dir;
}

let lastLocked = false;
function playerDrop(soft) {
  lastLocked = false;
  current.y++;
  if (!valid(current)) {
    current.y--;
    lastLocked = true;
    freeze();
  } else if (soft === true) {
    score += 1;
    updateHUD();
  }
  dropCounter = 0;
}

function playerHardDrop() {
  let cells = 0;
  while (valid({ ...current, y: current.y + 1 })) {
    current.y++;
    cells++;
  }
  score += cells * 2;
  lastLocked = true;
  freeze();
  dropCounter = 0;
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c]) {
        ctx.fillStyle = grid[r][c];
        ctx.fillRect(c * BLOCK, r * BLOCK, BLOCK - 1, BLOCK - 1);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeRect(c * BLOCK, r * BLOCK, BLOCK - 1, BLOCK - 1);
      }
    }
  }

  if (current) {
    // Fantasma
    let ghostY = current.y;
    while (valid({ ...current, y: ghostY + 1 })) ghostY++;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let r = 0; r < current.shape.length; r++) {
      for (let c = 0; c < current.shape[r].length; c++) {
        if (current.shape[r][c]) {
          const ny = ghostY + r,
            nx = current.x + c;
          if (ny >= 0) ctx.fillRect(nx * BLOCK, ny * BLOCK, BLOCK - 1, BLOCK - 1);
        }
      }
    }
    // Pieza real
    ctx.fillStyle = current.color;
    for (let r = 0; r < current.shape.length; r++) {
      for (let c = 0; c < current.shape[r].length; c++) {
        if (current.shape[r][c]) {
          const ny = current.y + r,
            nx = current.x + c;
          if (ny >= 0) {
            ctx.fillRect(nx * BLOCK, ny * BLOCK, BLOCK - 1, BLOCK - 1);
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.strokeRect(nx * BLOCK, ny * BLOCK, BLOCK - 1, BLOCK - 1);
          }
        }
      }
    }
  }

  particles.forEach((p) => {
    ctx.globalAlpha = p.life / 25;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  if (paused && !gameOver) {
    ctx.fillStyle = 'rgba(10,10,12,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#00d9ff';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSA', W / 2, H / 2);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('toca PAUSA o P', W / 2, H / 2 + 24);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= COLS; i++) {
    ctx.beginPath();
    ctx.moveTo(i * BLOCK, 0);
    ctx.lineTo(i * BLOCK, H);
    ctx.stroke();
  }
  for (let i = 0; i <= ROWS; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * BLOCK);
    ctx.lineTo(W, i * BLOCK);
    ctx.stroke();
  }
}

function updateNextPreview() {
  const container = document.getElementById('next-preview');
  container.innerHTML = '';
  const type = next;
  const shape = SHAPES[type];
  const color = COLORS[type];
  document.documentElement.style.setProperty('--next-color', color);

  // Recorta la matriz a la forma real de la pieza y la centra en una rejilla fija de 4x2.
  let minR = 99,
    maxR = -1,
    minC = 99,
    maxC = -1;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }
  const h = maxR - minR + 1,
    w = maxC - minC + 1;
  const offR = Math.floor((2 - h) / 2),
    offC = Math.floor((4 - w) / 2);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const sr = r - offR + minR,
        sc = c - offC + minC;
      const filled =
        r - offR >= 0 &&
        r - offR < h &&
        c - offC >= 0 &&
        c - offC < w &&
        shape[sr] &&
        shape[sr][sc];
      const cell = document.createElement('div');
      cell.className = 'next-cell ' + (filled ? 'fill' : '');
      container.appendChild(cell);
    }
  }
}

function updateHUD() {
  statLines.textContent = lines;
  statLevel.textContent = level;
  statScore.textContent = score;
}

function endGame() {
  overlayTitle.textContent = 'Game Over';
  // Se conserva el <span id="final-score"> en lugar de borrarlo con textContent.
  finalScore.textContent = score;
  overlayMsg.replaceChildren('Puntuación final: ', finalScore);
  overlay.classList.add('show');
  if (window.Scores) Scores.showResult('tetris', score, 'Nv' + level);
}
if (window.Scores) Scores.mountButton('tetris', 'Bloques');

function reset() {
  initGrid();
  score = 0;
  lines = 0;
  level = 1;
  bag = [];
  next = null;
  gameOver = false;
  paused = false;
  pausedByModal = false;
  dropInterval = 800;
  spawnPiece();
  updateHUD();
  overlay.classList.remove('show');
}

let paused = false;
// true si la pausa la puso el ranking: al cerrarlo se reanuda solo en ese caso.
let pausedByModal = false;
function togglePause() {
  if (gameOver) return;
  paused = !paused;
  pausedByModal = false;
  dropCounter = 0;
}

window.addEventListener('scores:modal', (e) => {
  const open = !!(e.detail && e.detail.open);
  if (open) {
    if (!paused && !gameOver) {
      paused = true;
      pausedByModal = true;
    }
  } else if (pausedByModal) {
    pausedByModal = false;
    if (!gameOver) paused = false;
    dropCounter = 0;
  }
});

const KEY_ACTIONS = {
  ArrowLeft: () => playerMove(-1),
  ArrowRight: () => playerMove(1),
  ArrowDown: () => playerDrop(true),
  ArrowUp: () => playerRotate(),
  z: () => playerRotate(true),
  Z: () => playerRotate(true),
  ' ': () => playerHardDrop(),
};

document.addEventListener('keydown', (e) => {
  if (document.querySelector('.sc-modal.show')) return; // el ranking gestiona sus teclas
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    e.preventDefault();
    togglePause();
    return;
  }
  const action = KEY_ACTIONS[e.key];
  if (!action) return;
  e.preventDefault();
  if (!gameOver && !paused) action();
});

// Pausa automatica si la pestana pierde el foco o se oculta.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !gameOver) {
    paused = true;
    pausedByModal = false;
  }
});

// Gestos tactiles sobre el tablero: toque = girar, deslizar en horizontal = mover
// (una columna por cada ancho de celda recorrido), deslizar hacia abajo = caida rapida.
const TAP_MAX_MOVE = 10; // px CSS
const TAP_MAX_MS = 300;
const SWIPE_DOWN_MIN = 48; // px CSS
let gesture = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  gesture = {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    anchorX: e.clientX,
    t0: performance.now(),
    moved: false,
  };
});
canvas.addEventListener('pointermove', (e) => {
  if (!gesture || e.pointerId !== gesture.id) return;
  e.preventDefault();
  if (gameOver || paused) return;
  const cell = canvas.getBoundingClientRect().width / COLS || BLOCK;
  let dx = e.clientX - gesture.anchorX;
  while (Math.abs(dx) >= cell) {
    const dir = dx > 0 ? 1 : -1;
    playerMove(dir);
    gesture.anchorX += dir * cell;
    gesture.moved = true;
    dx = e.clientX - gesture.anchorX;
  }
});
function endGesture(e, cancelled) {
  if (!gesture || e.pointerId !== gesture.id) return;
  const g = gesture;
  gesture = null;
  if (cancelled || gameOver || paused) return;
  const dx = e.clientX - g.x0,
    dy = e.clientY - g.y0;
  const dist = Math.hypot(dx, dy);
  if (!g.moved && dist <= TAP_MAX_MOVE && performance.now() - g.t0 <= TAP_MAX_MS) {
    playerRotate();
  } else if (dy >= SWIPE_DOWN_MIN && dy > Math.abs(dx) * 1.2) {
    playerHardDrop();
  }
}
canvas.addEventListener('pointerup', (e) => endGesture(e, false));
canvas.addEventListener('pointercancel', (e) => endGesture(e, true));

// Controles tactiles: tocar o mantener pulsado.
const touchControls = document.getElementById('touch-controls');
if (touchControls) {
  const actions = {
    left: () => playerMove(-1),
    right: () => playerMove(1),
    rotate: () => playerRotate(),
    rotateL: () => playerRotate(true),
    down: () => playerDrop(true),
    drop: () => playerHardDrop(),
    pause: () => togglePause(),
  };
  let holdDelay = null,
    holdRepeat = null;
  const stopHold = () => {
    clearTimeout(holdDelay);
    clearInterval(holdRepeat);
    holdDelay = holdRepeat = null;
  };
  touchControls.querySelectorAll('button').forEach((btn) => {
    const act = actions[btn.dataset.act];
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (gameOver) return;
      if (paused && btn.dataset.act !== 'pause') return;
      btn.classList.add('down');
      if (navigator.vibrate) {
        try {
          navigator.vibrate(btn.dataset.act === 'drop' ? 18 : 8);
        } catch (err) {}
      }
      stopHold();
      act();
      if (btn.dataset.act === 'left' || btn.dataset.act === 'right' || btn.dataset.act === 'down') {
        holdDelay = setTimeout(() => {
          holdRepeat = setInterval(() => {
            if (gameOver || paused) return;
            act();
            if (btn.dataset.act === 'down' && lastLocked) stopHold();
          }, 70);
        }, 220);
      }
    });
    const release = () => {
      btn.classList.remove('down');
      stopHold();
    };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      btn.addEventListener(ev, release),
    );
  });
  touchControls.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', stopHold);
}

btnRestart.addEventListener('click', reset);

function loop(time) {
  if (!lastTime) lastTime = time;
  const dt = time - lastTime;
  lastTime = time;

  if (!gameOver && !paused) {
    dropCounter += Math.min(dt, 100);
    if (dropCounter > dropInterval) playerDrop();
  }

  updateParticles();
  draw();
  requestAnimationFrame(loop);
}
reset();
requestAnimationFrame(loop);
