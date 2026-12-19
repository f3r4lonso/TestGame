/* ============================================================
   Corta Frutas - Reglas basicas clasicas, con sprites de cartel
   ============================================================ */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreVal = document.getElementById('score-val');
const livesVal = document.getElementById('lives-val');
const timeVal = document.getElementById('time-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const finalScore = document.getElementById('final-score');
const btnRestart = document.getElementById('btn-restart');
const startScreen = document.getElementById('start');
const btnPlay = document.getElementById('btn-play');

// Tamano logico del tablero; el lienzo real se escala por la densidad de pantalla.
const W = 700,
  H = 500;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * DPR;
canvas.height = H * DPR;
ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

const INK = '#201744';
const CREAM = '#fff1d2';
const MUSTARD = '#f7c23c';

/* ---------- Sprites ---------- */

const SPRITE_DIR = 'assets/sprites/';
const sprites = {};
function sprite(name) {
  if (!sprites[name]) {
    const img = new Image();
    img.decoding = 'async';
    img.src = `${SPRITE_DIR}${name}.webp`;
    sprites[name] = img;
  }
  return sprites[name];
}
const ready = (img) => img && img.complete && img.naturalWidth > 0;

// Dibuja un sprite centrado, con su lado mayor igual a `size`.
function drawSprite(img, x, y, size, angle = 0, alpha = 1) {
  if (!ready(img)) return false;
  const k = size / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * k,
    h = img.naturalHeight * k;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

const FRUITS = [
  { key: 'manzana', color: '#e9472f', drop: 'gota_roja', points: 10, weight: 30 },
  { key: 'pera', color: '#c8cf5a', drop: 'gota_mostaza', points: 10, weight: 25 },
  { key: 'naranja', color: '#f39a1e', drop: 'gota_mostaza', points: 10, weight: 20 },
  { key: 'sandia', color: '#e9472f', drop: 'gota_roja', points: 15, weight: 15, big: true },
  { key: 'uvas', color: '#7d4aa0', drop: null, points: 15, weight: 12 },
  { key: 'bomba', color: '#33246b', points: -25, weight: 18, bomb: true },
].map((f) => ({
  ...f,
  whole: sprite(f.bomb ? 'bomba_entera' : `${f.key}_entera`),
  lit: f.bomb ? sprite('bomba_mecha') : null,
  halfA: f.bomb ? null : sprite(`${f.key}_mitad_a`),
  halfB: f.bomb ? null : sprite(`${f.key}_mitad_b`),
  juice: f.bomb ? null : sprite(`${f.key}_jugo`),
  dropImg: f.drop ? sprite(f.drop) : null,
}));
const FX = {
  flash: sprite('destello_a'),
  combo: sprite('chispas'),
  boom: sprite('bomba_explosion'),
  smoke: sprite('bomba_humo'),
};

/* ---------- Fondo: moqueta de rombos y franja de pared (como la portada) ---------- */

const background = document.createElement('canvas');
background.width = W * DPR;
background.height = H * DPR;
(function paintBackground() {
  const b = background.getContext('2d');
  b.setTransform(DPR, 0, 0, DPR, 0, 0);
  b.fillStyle = '#33246b';
  b.fillRect(0, 0, W, H);
  b.strokeStyle = 'rgba(32, 23, 68, 0.55)';
  b.lineWidth = 3;
  const s = 34;
  for (let y = 40; y < H + s; y += s) {
    for (let x = (Math.floor(y / s) % 2) * (s / 2) - s; x < W + s; x += s) {
      b.beginPath();
      b.moveTo(x, y - s / 2.6);
      b.lineTo(x + s / 2.6, y);
      b.lineTo(x, y + s / 2.6);
      b.lineTo(x - s / 2.6, y);
      b.closePath();
      b.stroke();
    }
  }
  b.fillStyle = '#1b8487';
  b.fillRect(0, 0, W, 40);
  b.fillStyle = INK;
  b.fillRect(0, 40, W, 5);
})();

/* ---------- Estado ---------- */

let fruits = [];
let halves = [];
let stains = [];
let particles = [];
let effects = [];
let popups = [];
let trail = [];
let strokeId = 0;
let score = 0;
let lives = 3;
let timeLeft = 60;
let gameOver = true; // hasta pulsar Jugar
let timer = null;
let lastTime = 0;
let spawnAccum = 0;
let shake = 0;
let frame = 0;

function randomFruit() {
  const total = FRUITS.reduce((a, f) => a + f.weight, 0);
  let r = Math.random() * total;
  for (const f of FRUITS) {
    r -= f.weight;
    if (r <= 0) return f;
  }
  return FRUITS[0];
}

function spawnFruit() {
  if (gameOver) return;
  const f = randomFruit();
  const radius = (f.big ? 34 : 26) + Math.random() * 8;
  fruits.push({
    type: f,
    x: 80 + Math.random() * (W - 160),
    y: H + 60,
    vx: (Math.random() - 0.5) * 5,
    vy: -(9 + Math.random() * 6),
    radius,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.12,
  });
}

/* ---------- Estela de corte ---------- */

const TRAIL_LIFE = 14;

function addTrailPoint(x, y) {
  trail.push({ x, y, life: TRAIL_LIFE, stroke: strokeId });
  if (trail.length > 40) trail.shift();
}

function updateTrail() {
  for (let i = trail.length - 1; i >= 0; i--) {
    trail[i].life--;
    if (trail[i].life <= 0) trail.splice(i, 1);
  }
}

// Distancia de un punto al segmento ab.
function segDist(px, py, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

// Comprueba cada desplazamiento una sola vez, con las posiciones visibles en ese instante.
function moveBlade(e) {
  const p = canvasPoint(e);
  const from = blade ?? p;
  for (const f of fruits) {
    if (!f.hit && segDist(f.x, f.y, from, p) <= f.radius) {
      f.hit = { dx: p.x - from.x, dy: p.y - from.y };
    }
  }
  blade = { ...p, id: e.pointerId };
  addTrailPoint(p.x, p.y);
}

/* ---------- Actualizacion ---------- */

function updateFruits(dt) {
  let cuts = 0;
  let comboX = 0,
    comboY = 0;
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    f.x += f.vx;
    f.y += f.vy;
    f.vy += 0.35;
    f.angle += f.spin;

    if (f.hit || (blade && Math.hypot(f.x - blade.x, f.y - blade.y) <= f.radius)) {
      if (!f.type.bomb) {
        cuts++;
        comboX = f.x;
        comboY = f.y;
      }
      fruits.splice(i, 1);
      cutFruit(f, f.hit ?? { dx: 1, dy: 0 });
      if (gameOver) return;
      continue;
    }

    if (f.y > H + 120) fruits.splice(i, 1);
  }
  // Combo: 3 o mas frutas de un solo tajo dan bono.
  if (cuts >= 3) {
    const bonus = cuts * 5;
    score += bonus;
    scoreVal.textContent = score;
    effects.push({ img: FX.combo, x: comboX, y: comboY, size: 90, grow: 60, life: 30, max: 30 });
    popups.push({ text: `¡Combo x${cuts}! +${bonus}`, x: comboX, y: comboY - 40, life: 50, big: true });
  }
  spawnAccum += dt;
  if (spawnAccum > 500 && fruits.length < 8) {
    spawnAccum = 0;
    spawnFruit();
  }
}

function cutFruit(f, dir) {
  const t = f.type;
  if (t.bomb) {
    lives--;
    livesVal.textContent = lives;
    shake = 14;
    effects.push({ img: FX.smoke, x: f.x, y: f.y, size: 90, grow: 70, life: 45, max: 45 });
    effects.push({ img: FX.boom, x: f.x, y: f.y, size: 70, grow: 90, life: 24, max: 24 });
    createParticles(f.x, f.y, null, MUSTARD, 14);
    popups.push({ text: 'BOOM', x: f.x, y: f.y - 50, life: 40, big: true, danger: true });
    if (lives <= 0) {
      gameOver = true;
      clearInterval(timer);
      endGame();
    }
    return;
  }

  score += t.points;
  scoreVal.textContent = score;

  // El tajo marca la linea de corte: las mitades salen hacia los dos lados.
  const cutAngle = Math.atan2(dir.dy, dir.dx) - Math.PI / 2;
  const nx = Math.cos(cutAngle),
    ny = Math.sin(cutAngle);
  const size = f.radius * 2.6;
  for (const side of [-1, 1]) {
    halves.push({
      img: side < 0 ? t.halfA : t.halfB,
      color: t.color,
      x: f.x + nx * side * f.radius * 0.3,
      y: f.y + ny * side * f.radius * 0.3,
      vx: f.vx * 0.6 + nx * side * 2.6,
      vy: Math.min(f.vy, 0) * 0.4 + ny * side * 2.6 - 1.5,
      angle: cutAngle,
      spin: side * (0.04 + Math.random() * 0.05),
      size,
      life: 70,
    });
  }
  stains.push({ img: t.juice, x: f.x, y: f.y, size: size * 1.25, angle: Math.random() * Math.PI * 2, life: 110 });
  if (stains.length > 14) stains.shift();
  effects.push({ img: FX.flash, x: f.x, y: f.y, size: 40, grow: 50, life: 10, max: 10 });
  createParticles(f.x, f.y, t.dropImg, t.color, 8);
  popups.push({ text: `+${t.points}`, x: f.x, y: f.y - 20, life: 34 });
}

function createParticles(x, y, img, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 9,
      vy: (Math.random() - 0.5) * 8 - 3,
      life: 26 + Math.random() * 20,
      img,
      color,
      size: img ? 12 + Math.random() * 10 : 3 + Math.random() * 4,
    });
  }
}

function updateEffects() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.3;
    if (--p.life <= 0) particles.splice(i, 1);
  }
  for (let i = halves.length - 1; i >= 0; i--) {
    const h = halves[i];
    h.x += h.vx;
    h.y += h.vy;
    h.vy += 0.35;
    h.angle += h.spin;
    if (--h.life <= 0 || h.y > H + 120) halves.splice(i, 1);
  }
  for (const list of [stains, effects, popups]) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (--list[i].life <= 0) list.splice(i, 1);
    }
  }
  if (shake > 0) shake--;
}

/* ---------- Flujo de partida ---------- */

function endGame() {
  gameOver = true;
  blade = null;
  trail = [];
  overlayTitle.textContent = lives <= 0 ? '¡Sin vidas!' : '¡Tiempo!';
  overlayMsg.firstChild.textContent = 'Puntuación final: ';
  finalScore.textContent = score;
  overlay.classList.add('show');
  if (window.Scores) Scores.showResult('fruitninja', score, '');
}
if (window.Scores) Scores.mountButton('fruitninja', 'Corta Frutas');

function reset() {
  clearInterval(timer);
  fruits = [];
  halves = [];
  stains = [];
  particles = [];
  effects = [];
  popups = [];
  trail = [];
  score = 0;
  lives = 3;
  timeLeft = 60;
  gameOver = false;
  spawnAccum = 0;
  shake = 0;
  scoreVal.textContent = '0';
  livesVal.textContent = '3';
  timeVal.textContent = '60';
  overlay.classList.remove('show');
  startScreen.classList.remove('show');
  timer = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    timeVal.textContent = timeLeft;
    if (timeLeft <= 0) {
      gameOver = true;
      clearInterval(timer);
      endGame();
    }
  }, 1000);
}

/* ---------- Entrada ---------- */

let blade = null;

// Pasa el puntero a coordenadas internas del lienzo (que puede estar escalado).
function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left - canvas.clientLeft) * (W / canvas.clientWidth),
    y: (e.clientY - rect.top - canvas.clientTop) * (H / canvas.clientHeight),
  };
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameOver || blade) return;
  strokeId++;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  moveBlade(e);
});

canvas.addEventListener('pointermove', (e) => {
  if (blade?.id !== e.pointerId || gameOver) return;
  e.preventDefault();
  moveBlade(e);
});

['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((ev) => {
  canvas.addEventListener(ev, (e) => {
    if (blade?.id === e.pointerId) blade = null;
  });
});

btnRestart.addEventListener('click', reset);
btnPlay.addEventListener('click', reset);

/* ---------- Dibujo ---------- */

function drawTrail() {
  // Tramos de la misma pasada, con cola fina y cabeza gruesa: crema con borde tinta.
  for (const pass of [
    { color: INK, extra: 5 },
    { color: CREAM, extra: 0 },
  ]) {
    ctx.strokeStyle = pass.color;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1],
        b = trail[i];
      if (a.stroke !== b.stroke) continue;
      const k = b.life / TRAIL_LIFE;
      ctx.lineWidth = 2 + 10 * k + pass.extra;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawFallback(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawPopup(p) {
  const k = Math.min(1, p.life / 15);
  ctx.globalAlpha = k;
  ctx.font = `900 ${p.big ? 26 : 20}px 'Space Mono', monospace`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.fillStyle = p.danger ? '#e9472f' : p.big ? MUSTARD : CREAM;
  const y = p.y - (34 - Math.min(p.life, 34)) * 0.8;
  ctx.strokeText(p.text, p.x, y);
  ctx.fillText(p.text, p.x, y);
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  ctx.drawImage(background, 0, 0, W, H);

  stains.forEach((s) => drawSprite(s.img, s.x, s.y, s.size, s.angle, Math.min(0.85, s.life / 60)));

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawTrail();

  halves.forEach((h) => {
    const alpha = Math.min(1, h.life / 20);
    if (!drawSprite(h.img, h.x, h.y, h.size, h.angle, alpha)) {
      ctx.globalAlpha = alpha;
      drawFallback(h.x, h.y, h.size / 3, h.color);
      ctx.globalAlpha = 1;
    }
  });

  fruits.forEach((f) => {
    const t = f.type;
    // La bomba parpadea entre mecha apagada y encendida.
    const img = t.bomb && Math.floor(frame / 6) % 2 ? t.lit : t.whole;
    if (!drawSprite(img, f.x, f.y, f.radius * 2.6, f.angle)) {
      drawFallback(f.x, f.y, f.radius, t.color);
    }
  });

  particles.forEach((p) => {
    const alpha = Math.min(1, p.life / 20);
    if (p.img) {
      drawSprite(p.img, p.x, p.y, p.size, Math.atan2(p.vy, p.vx) - Math.PI / 2, alpha);
    } else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });

  effects.forEach((e) => {
    const k = 1 - e.life / e.max;
    drawSprite(e.img, e.x, e.y, e.size + e.grow * k, 0, Math.min(1, (e.life / e.max) * 1.6));
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  popups.forEach(drawPopup);
  ctx.restore();
}

// Paso fijo de 60 Hz: la velocidad del juego no depende de la pantalla (60/90/120 Hz).
const STEP = 1000 / 60;
let stepAcc = 0;
function loop(time) {
  const dt = Math.min(time - lastTime, 100);
  lastTime = time;
  stepAcc += dt;
  let steps = 0;
  while (stepAcc >= STEP && steps < 6) {
    stepAcc -= STEP;
    steps++;
    frame++;
    if (!gameOver) updateFruits(STEP);
    updateTrail();
    updateEffects();
  }
  if (steps === 6) stepAcc = 0;
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
