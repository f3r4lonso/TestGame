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

const W = canvas.width,
  H = canvas.height;

let score = 0,
  lives = 3,
  level = 1;
let gameOver = false;
let won = false;
let balls = [];
let paddle = null;
let blocks = [];
let particles = [];
let shake = 0;

const PADDLE_W = 120,
  PADDLE_H = 14;
const BALL_R = 7;
const BLOCK_ROWS = 6,
  BLOCK_COLS = 10;
const BLOCK_W = 58,
  BLOCK_H = 24;
const BLOCK_GAP = 6;
// Margen para centrar la rejilla dentro del lienzo (W = 700).
const BLOCK_X0 = Math.round((700 - (BLOCK_COLS * BLOCK_W + (BLOCK_COLS - 1) * BLOCK_GAP)) / 2);

function initPaddle() {
  paddle = { x: W / 2 - PADDLE_W / 2, y: H - 30, w: PADDLE_W, h: PADDLE_H };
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

function spawnBall() {
  const k = Math.min(1.5, 1 + 0.06 * (level - 1));
  balls.push({
    x: W / 2,
    y: H / 2,
    vx: 4 * k * (Math.random() > 0.5 ? 1 : -1),
    vy: -5 * k,
    r: BALL_R,
  });
}

function initGame() {
  clearTimeout(winTimer);
  score = 0;
  lives = 3;
  level = 1;
  gameOver = false;
  won = false;
  balls = [];
  blocks = [];
  particles = [];
  shake = 0;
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
  stepAcc += dt;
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
  movePaddle(e);
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  movePaddle(e);
  if (gameOver || won) return;
  if (balls.length === 0) spawnBall();
});

btnRestart.addEventListener('click', () => {
  overlay.classList.remove('show');
  initGame();
});

function endGame() {
  gameOver = true;
  overlayTitle.textContent = 'Fin del juego';
  overlayMsg.textContent = 'Score final: ';
  finalScore.textContent = score;
  overlay.classList.add('show');
  if (window.Scores) Scores.showResult('arcanoel', score, 'Nv' + level);
}
if (window.Scores) Scores.mountButton('arcanoel', 'Rompeladrillos');

initGame();
loop();
