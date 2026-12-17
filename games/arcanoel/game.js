/* ============================================================
   Rompeladrillos - Reglas basicas clasicas
   ============================================================ */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreVal = document.getElementById('score-val');
const livesVal = document.getElementById('lives-val');
const levelVal = document.getElementById('level-val');
const finalScore = document.getElementById('final-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const btnRestart = document.getElementById('btn-restart');
const btnPause = document.getElementById('btn-pause');

// Pantallas táctiles: pala más visible y un campo más alto en vertical.
const COARSE = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;

const W = canvas.width;
const BASE_H = 600; // alto del campo en escritorio y en horizontal
const MAX_FIELD_H = 1000; // alto máximo del campo en vertical (móvil)
const FIELD_V_MARGIN = 120; // px CSS reservados al HUD y márgenes (igual que el CSS)
const FIELD_W_RATIO = 0.96; // ancho máximo del lienzo (96vw, igual que el CSS)
const TOUCH_ZONE = 120; // franja para el dedo bajo la pala, solo en campos altos
let H = canvas.height;

let score = 0,
  lives = 3,
  level = 1;
let gameOver = false;
let won = false;
let paused = false;
let pausedByModal = false;
// La bola espera pegada a la pala hasta que el jugador la lanza.
let serving = false;
let balls = [];
let paddle = null;
let blocks = [];
let particles = [];
let shake = 0;

const PADDLE_W = COARSE ? 140 : 120,
  PADDLE_H = COARSE ? 24 : 14;
const PADDLE_BOTTOM = 30; // distancia de la pala al borde inferior (sin franja táctil)
const BALL_R = 7;
const BLOCK_ROWS = 6,
  BLOCK_COLS = 10;
const BLOCK_W = 58,
  BLOCK_H = 24;
const BLOCK_GAP = 6;
// Margen para centrar la rejilla dentro del lienzo (W = 700).
const BLOCK_X0 = Math.round((700 - (BLOCK_COLS * BLOCK_W + (BLOCK_COLS - 1) * BLOCK_GAP)) / 2);

function touchZone() {
  return COARSE && H >= 800 ? TOUCH_ZONE : 0;
}

function paddleY() {
  return H - PADDLE_BOTTOM - touchZone() - (PADDLE_H - 14);
}

function initPaddle() {
  paddle = { x: W / 2 - PADDLE_W / 2, y: paddleY(), w: PADDLE_W, h: PADDLE_H };
}

// En móvil vertical el campo crece hacia abajo para aprovechar la altura sin deformarse.
function fitField() {
  let h = BASE_H;
  if (COARSE && window.innerHeight > window.innerWidth) {
    const availW = window.innerWidth * FIELD_W_RATIO;
    const availH = window.innerHeight - FIELD_V_MARGIN;
    h = Math.floor((W * availH) / availW);
    h = Math.max(BASE_H, Math.min(MAX_FIELD_H, h));
  }
  if (h === H) return;
  H = h;
  canvas.height = H;
  if (paddle) paddle.y = paddleY();
  // Al encoger el campo (p. ej. al girar el móvil) ninguna bola debe quedar por debajo del borde.
  for (const b of balls) if (b.y > H - b.r - 1) b.y = H - b.r - 1;
}

function initBlocks() {
  blocks = [];
  const colors = ['#ff4757', '#ffa502', '#fbc531', '#2ed573', '#00d9ff', '#a55eea'];
  for (let r = 0; r < BLOCK_ROWS; r++) {
    for (let c = 0; c < BLOCK_COLS; c++) {
      if ((r + c) % 4 === 0) continue;
      blocks.push({
        x: BLOCK_X0 + c * (BLOCK_W + BLOCK_GAP),
        y: 60 + r * (BLOCK_H + BLOCK_GAP),
        w: BLOCK_W,
        h: BLOCK_H,
        color: colors[r % colors.length],
        hits: r % 2 === 0 ? 1 : 2,
        alive: true,
      });
    }
  }
}

// Coloca una bola quieta sobre la pala; sale con launchBall().
function spawnBall() {
  balls.push({ x: W / 2, y: H / 2, vx: 0, vy: 0, r: BALL_R });
  serving = true;
  stickBall();
}

function stickBall() {
  const b = balls[0];
  if (!b || !paddle) return;
  b.x = paddle.x + paddle.w / 2;
  b.y = paddle.y - b.r;
}

function launchBall() {
  if (!serving || gameOver || won || paused) return false;
  const b = balls[0];
  if (!b) return false;
  const k = Math.min(1.5, 1 + 0.06 * (level - 1));
  b.vx = 4 * k * (Math.random() > 0.5 ? 1 : -1);
  b.vy = -5 * k;
  serving = false;
  return true;
}

function initGame() {
  clearTimeout(winTimer);
  score = 0;
  lives = 3;
  level = 1;
  gameOver = false;
  won = false;
  setPaused(false);
  balls = [];
  blocks = [];
  particles = [];
  shake = 0;
  fitField();
  initPaddle();
  initBlocks();
  spawnBall();
  scoreVal.textContent = '0';
  livesVal.textContent = '3';
  levelVal.textContent = '1';
}

function createParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      life: 25,
      color,
      size: 2 + Math.random() * 4,
    });
  }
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

const MAX_SPEED = 13;
let winTimer = null;

function levelUp() {
  won = true;
  level++;
  levelVal.textContent = level;
  score += 100;
  clearTimeout(winTimer);
  winTimer = setTimeout(() => {
    blocks = [];
    initBlocks();
    balls = [];
    spawnBall();
    won = false;
  }, 1500);
}

function loseLife() {
  lives--;
  livesVal.textContent = lives;
  if (lives <= 0) {
    scoreVal.textContent = score;
    endGame();
  } else {
    balls = [];
    spawnBall();
  }
}

function update() {
  if (gameOver || won) {
    updateParticles();
    return;
  }
  if (serving) {
    stickBall();
    updateParticles();
    return;
  }

  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    // Subpasos para que la bola rapida no atraviese bloques ni la pala.
    const speed = Math.hypot(b.vx, b.vy);
    const sub = Math.max(1, Math.ceil(speed / 6));
    let lost = false;

    for (let s = 0; s < sub && !lost; s++) {
      b.x += b.vx / sub;
      b.y += b.vy / sub;

      if (b.x - b.r < 0) {
        b.x = b.r;
        b.vx = Math.abs(b.vx);
      } else if (b.x + b.r > W) {
        b.x = W - b.r;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y - b.r < 0) {
        b.y = b.r;
        b.vy = Math.abs(b.vy);
      }

      // Pala: solo rebota si la bola baja.
      if (
        b.vy > 0 &&
        b.y + b.r >= paddle.y &&
        b.y - b.r <= paddle.y + paddle.h &&
        b.x >= paddle.x - b.r &&
        b.x <= paddle.x + paddle.w + b.r
      ) {
        const hitPos = (b.x - paddle.x) / paddle.w - 0.5;
        const sp = Math.min(MAX_SPEED, Math.max(6, speed * 1.03));
        let vx = hitPos * 2 * sp * 0.8;
        if (Math.abs(vx) < 1.2) vx = vx < 0 ? -1.2 : 1.2;
        vx = Math.max(-sp * 0.9, Math.min(sp * 0.9, vx));
        b.vx = vx;
        b.vy = -Math.sqrt(Math.max(1, sp * sp - vx * vx));
        b.y = paddle.y - b.r;
        createParticles(b.x, b.y, '#00d9ff', 4);
      }

      // Bloques: se rebota por el eje de menor solapamiento.
      for (const bl of blocks) {
        if (!bl.alive) continue;
        if (
          b.x + b.r > bl.x &&
          b.x - b.r < bl.x + bl.w &&
          b.y + b.r > bl.y &&
          b.y - b.r < bl.y + bl.h
        ) {
          const ox = Math.min(b.x + b.r - bl.x, bl.x + bl.w - (b.x - b.r));
          const oy = Math.min(b.y + b.r - bl.y, bl.y + bl.h - (b.y - b.r));
          if (ox < oy) {
            b.vx = (b.x < bl.x + bl.w / 2 ? -1 : 1) * Math.abs(b.vx);
          } else {
            b.vy = (b.y < bl.y + bl.h / 2 ? -1 : 1) * Math.abs(b.vy);
          }
          bl.hits--;
          if (bl.hits <= 0) {
            bl.alive = false;
            score += 10;
            createParticles(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.color, 8);
          } else {
            score += 2;
          }
          break;
        }
      }

      if (b.y - b.r > H) {
        lost = true;
      }
    }

    if (lost) {
      balls.splice(i, 1);
      if (balls.length === 0) {
        loseLife();
        if (gameOver) break;
      }
      continue;
    }
  }

  scoreVal.textContent = score;
  if (!gameOver && !won && blocks.length && blocks.every((bl) => !bl.alive)) levelUp();
  updateParticles();
}

function draw() {
  if (shake > 0) {
    ctx.translate(Math.random() * shake - shake / 2, Math.random() * shake - shake / 2);
    shake--;
  }
  ctx.clearRect(0, 0, W, H);

  // Franja táctil bajo la pala (solo campos altos en móvil)
  const tz = touchZone();
  if (tz) {
    ctx.fillStyle = 'rgba(0,217,255,0.04)';
    ctx.fillRect(0, H - tz, W, tz);
    ctx.fillStyle = 'rgba(148,163,184,0.45)';
    ctx.font = '24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('◀  desliza aquí  ▶', W / 2, H - tz / 2 + 8);
  }

  // Bloques
  blocks.forEach((bl) => {
    if (!bl.alive) return;
    ctx.fillStyle = bl.color;
    ctx.globalAlpha = bl.hits === 2 ? 0.6 : 1;
    ctx.fillRect(bl.x, bl.y, bl.w, bl.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.strokeRect(bl.x, bl.y, bl.w, bl.h);
  });
  ctx.globalAlpha = 1;

  // Pala
  ctx.fillStyle = '#00d9ff';
  ctx.shadowColor = '#00d9ff';
  ctx.shadowBlur = 15;
  ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  ctx.shadowBlur = 0;

  // Bolas
  balls.forEach((b) => {
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#00d9ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Particulas
  particles.forEach((p) => {
    ctx.globalAlpha = p.life / 25;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  if (won) {
    ctx.fillStyle = 'rgba(0,217,255,0.2)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#00d9ff';
    ctx.font = 'bold 40px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('NIVEL SUPERADO', W / 2, H / 2);
  } else if (paused && !gameOver) {
    ctx.fillStyle = 'rgba(10,10,12,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#00d9ff';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSA', W / 2, H / 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '26px monospace';
    ctx.fillText(COARSE ? 'Toca para seguir' : 'Clic o P para seguir', W / 2, H / 2 + 44);
  } else if (serving && !gameOver) {
    ctx.fillStyle = '#f5f5f5';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    const msg = COARSE ? 'Toca para lanzar' : 'Clic o Espacio para lanzar';
    ctx.fillText(msg, W / 2, Math.min(H - 120, paddle.y - 80));
  }
}

// Paso fijo de 60 Hz: misma velocidad en pantallas de 60/90/120 Hz.
const STEP = 1000 / 60;
let stepAcc = 0,
  lastTime = 0;
function loop(time) {
  time = time || performance.now();
  const dt = Math.min(time - (lastTime || time), 100);
  lastTime = time;
  stepAcc = paused ? 0 : stepAcc + dt;
  let steps = 0;
  while (stepAcc >= STEP && steps < 6) {
    stepAcc -= STEP;
    steps++;
    update();
  }
  if (steps === 6) stepAcc = 0;
  draw();
  requestAnimationFrame(loop);
}

// Control de la pala con raton o dedo.
function movePaddle(e) {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  let nx = x - paddle.w / 2;
  nx = Math.max(0, Math.min(W - paddle.w, nx));
  paddle.x = nx;
}

canvas.addEventListener('pointermove', (e) => {
  e.preventDefault();
  if (paused) return;
  movePaddle(e);
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  // Captura: el dedo sigue moviendo la pala aunque salga del lienzo.
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  if (gameOver) return;
  if (paused) {
    setPaused(false);
    return;
  }
  movePaddle(e);
  launchBall();
});

function setPaused(value) {
  paused = value;
  if (!value) pausedByModal = false;
  if (btnPause) {
    btnPause.textContent = value ? 'Seguir' : 'Pausa';
    btnPause.setAttribute('aria-pressed', value ? 'true' : 'false');
  }
}

function togglePause() {
  if (gameOver) return;
  setPaused(!paused);
}

if (btnPause) {
  btnPause.addEventListener('click', () => {
    togglePause();
    btnPause.blur();
  });
}

document.addEventListener('keydown', (e) => {
  const t = e.target && e.target.closest ? e.target : null;
  if (t && t.closest('input, textarea')) return;
  if (document.querySelector('.sc-modal.show')) return; // el ranking gestiona sus teclas
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    e.preventDefault();
    togglePause();
  } else if ((e.key === ' ' || e.key === 'Spacebar') && !(t && t.closest('button'))) {
    e.preventDefault();
    if (paused) setPaused(false);
    else launchBall();
  }
});

// Pausa automática si la pestaña se oculta.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !gameOver) {
    setPaused(true);
    pausedByModal = false;
  }
});

// El ranking (scores.js) pausa la partida; al cerrarlo se reanuda si la pausa fue suya.
window.addEventListener('scores:modal', (e) => {
  const open = !!(e.detail && e.detail.open);
  if (open) {
    if (!paused && !gameOver) {
      setPaused(true);
      pausedByModal = true;
    }
  } else if (pausedByModal) {
    setPaused(false);
  }
});

window.addEventListener('resize', fitField);

btnRestart.addEventListener('click', () => {
  overlay.classList.remove('show');
  initGame();
});

function endGame() {
  gameOver = true;
  overlayTitle.textContent = 'Fin del juego';
  // Se conserva el <span id="final-score"> en lugar de borrarlo con textContent.
  finalScore.textContent = score;
  overlayMsg.replaceChildren('Puntuación final: ', finalScore);
  overlay.classList.add('show');
  if (window.Scores) Scores.showResult('arcanoel', score, 'Nv' + level);
}
if (window.Scores) Scores.mountButton('arcanoel', 'Rompeladrillos');

initGame();
loop();
