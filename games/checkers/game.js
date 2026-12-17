/* ============================================================
   Damas (inglesas / americanas, reglas WCDF)
   Reglas e IA: libreria rapid-draughts (vendor/rapid-draughts).
   Jugador 1 = piezas oscuras (cian, abajo, empieza). Jugador 2 = claras (rojo).
   ============================================================ */

const { DraughtsPlayer, DraughtsStatus, EnglishDraughts, EnglishDraughtsComputerFactory } =
  RapidDraughts;
const DARK = DraughtsPlayer.DARK;
const LIGHT = DraughtsPlayer.LIGHT;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreP1El = document.getElementById('score-p1');
const scoreP2El = document.getElementById('score-p2');
const turnText = document.getElementById('turn-text');
const aiStatusEl = document.getElementById('ai-status');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const btnRestart = document.getElementById('btn-restart');
const modeSel = document.getElementById('game-mode');
const levelSel = document.getElementById('ai-level');
const speedSel = document.getElementById('ai-speed');
const colorSel = document.getElementById('player-color');
const btnNew = document.getElementById('btn-new');
const boardWrap = document.getElementById('board-wrap');
const actionsEl = document.getElementById('game-actions');

const TILE = 70;
const ROWS = 8,
  COLS = 8;
const BOARD_PX = TILE * COLS; // tamano logico del tablero: todo se dibuja en estas coordenadas
const MAX_DPR = 3; // tope de densidad del bufer del lienzo

// Niveles: profundidad de busqueda alpha-beta (+ quiescence) y probabilidad de jugada al azar.
const AI_LEVELS = {
  novice: { label: 'Novato', maxDepth: 2, quiescence: false, randomChance: 0.5 },
  intermediate: { label: 'Intermedio', maxDepth: 4, quiescence: false, randomChance: 0 },
  advanced: { label: 'Avanzado', maxDepth: 8, quiescence: false, randomChance: 0 },
  pro: { label: 'Profesional', maxDepth: 9, quiescence: true, randomChance: 0 },
};
const LOCAL_MAX_DEPTH = 8; // tope si hay que calcular en el hilo principal (sin Worker)

const C_LIGHT = '#f0d9b5';
const C_DARK = '#b58863';
const C_SELECT = 'rgba(0, 217, 255, 0.35)';
const C_MOVE = 'rgba(0, 217, 255, 0.2)';
const C_JUMP = 'rgba(255, 71, 87, 0.25)';
const C_LAST = 'rgba(255, 193, 7, 0.3)';

let game = null; // partida de rapid-draughts
let curBoard = []; // game.board en cache (64 casillas, fila a fila)
let curMoves = []; // game.moves en cache
let posIndex = []; // posicion de casilla oscura (0..31) -> indice en curBoard
let selected = null; // posicion de la pieza elegida
let lastMove = null; // {from, to} (posiciones)
let gameOver = false;
let particles = [];

let mode = 'pve'; // 'pvp' | 'pve' | 'eve'
let humanColor = DARK;
let aiLevel = 'advanced';
let aiSpeed = 600;
let aiTimer = null;
let aiThinking = false;
let aiToken = 0;

// ---------- Orientacion: el lado humano siempre se ve abajo ----------
function rotated() {
  return !(mode === 'pve' && humanColor === LIGHT);
}
// indice del tablero de la libreria <-> casilla en pantalla (misma transformacion en ambos sentidos)
function idxToDisp(i) {
  const r = Math.floor(i / 8),
    c = i % 8;
  return rotated() ? { r: 7 - r, c: 7 - c } : { r, c };
}
function dispToIdx(r, c) {
  return rotated() ? (7 - r) * 8 + (7 - c) : r * 8 + c;
}
function posToDisp(pos) {
  return idxToDisp(posIndex[pos]);
}

// ---------- Estado ----------
function refresh() {
  curBoard = game.board;
  curMoves = game.moves;
}

function initBoard() {
  stopAI();
  game = EnglishDraughts.setup();
  refresh();
  posIndex = [];
  curBoard.forEach((sq, i) => {
    if (sq.dark) posIndex[sq.position] = i;
  });
  selected = null;
  lastMove = null;
  gameOver = false;
  particles = [];
  updateUI();
}

function countPieces() {
  const n = { [DARK]: 0, [LIGHT]: 0 };
  curBoard.forEach((sq) => {
    if (sq.piece) n[sq.piece.player]++;
  });
  return n;
}

function playerName(p) {
  return p === DARK ? 'Jugador 1' : 'Jugador 2';
}

function isAITurn() {
  if (gameOver) return false;
  if (mode === 'eve') return true;
  if (mode === 'pve') return game.player !== humanColor;
  return false;
}

function updateUI() {
  const n = countPieces();
  scoreP1El.textContent = n[DARK];
  scoreP2El.textContent = n[LIGHT];
  if (!gameOver) {
    turnText.textContent = 'Turno: ' + playerName(game.player);
  }
  if (aiThinking) aiStatusEl.textContent = `IA (${AI_LEVELS[aiLevel].label}) pensando...`;
  else
    aiStatusEl.textContent =
      workerFailed && mode !== 'pvp'
        ? 'Calculo en hilo principal (abre con servidor local para la IA completa)'
        : '';
}

function flashMsg(text) {
  turnText.textContent = text;
  setTimeout(() => {
    if (turnText.textContent === text && !gameOver)
      turnText.textContent = 'Turno: ' + playerName(game.player);
  }, 1100);
}

// ---------- Jugar una jugada ----------
function performMove(move) {
  const mover = game.player;
  move.captures.forEach((pos) => {
    const d = posToDisp(pos);
    createParticles(
      d.c * TILE + TILE / 2,
      d.r * TILE + TILE / 2,
      mover === DARK ? '#00d9ff' : '#ff4757',
      10,
    );
  });
  game.move(move);
  lastMove = { from: move.origin, to: move.destination };
  selected = null;
  refresh();
  updateUI();
  checkGameOver();
}

function selectCell(r, c) {
  if (gameOver || isAITurn()) return;
  const sq = curBoard[dispToIdx(r, c)];
  if (!sq || !sq.dark) {
    selected = null;
    return;
  }

  if (selected !== null) {
    const mv = curMoves.find((m) => m.origin === selected && m.destination === sq.position);
    if (mv) {
      performMove(mv);
      scheduleAI();
      return;
    }
  }

  if (sq.piece && sq.piece.player === game.player) {
    if (selected === sq.position) {
      selected = null;
      return;
    }
    if (curMoves.some((m) => m.origin === sq.position)) {
      selected = sq.position;
    } else {
      selected = null;
      if (curMoves.some((m) => m.captures.length > 0)) flashMsg('Captura obligatoria');
    }
  } else {
    selected = null;
  }
}

// ---------- Fin de partida ----------
function checkGameOver() {
  const st = game.status;
  if (st === DraughtsStatus.PLAYING) return;
  if (st === DraughtsStatus.DARK_WON) endGame(DARK, 'Sin piezas o sin movimientos del rival.');
  else if (st === DraughtsStatus.LIGHT_WON)
    endGame(LIGHT, 'Sin piezas o sin movimientos del rival.');
  else endGame(null, 'Tablas: 40 jugadas sin capturas ni avances de peones.');
}

function endGame(winner, reason) {
  gameOver = true;
  stopAI();
  if (winner) {
    overlayTitle.textContent = `¡${playerName(winner)} gana!`;
    overlayTitle.style.color = winner === DARK ? getCss('--accent') : getCss('--danger');
  } else {
    overlayTitle.textContent = '¡Tablas!';
    overlayTitle.style.color = getCss('--text-muted');
  }
  overlayMsg.textContent = reason || '';
  overlay.classList.add('show');
  recordScore(winner);
}

// Puntaje: victoria 500 + 50 por pieza propia que queda. Tablas 300. IA vs IA no puntua.
function recordScore(winner) {
  if (!window.Scores || mode === 'eve') return;
  if (mode === 'pve' && winner && winner !== humanColor) return;
  const left = countPieces();
  const pts = winner ? 500 + 50 * left[winner] : 300;
  Scores.showResult(
    'checkers',
    pts,
    winner ? (mode === 'pve' ? 'vs IA' : 'J' + (winner === DARK ? 1 : 2)) : 'Tablas',
  );
}
if (window.Scores) {
  Scores.mountButton('checkers', 'Damas');
  // El boton de ranking flota fijo por defecto: se mete en la fila de acciones para no tapar el tablero.
  const fab = document.querySelector('.sc-fab');
  if (fab && actionsEl) actionsEl.prepend(fab);
}
function getCss(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// ---------- IA (rapid-draughts alpha-beta, en Web Worker) ----------
let worker = null;
let workerFailed = false;
let reqId = 0;
const pending = new Map();

function getWorker() {
  if (workerFailed) return null;
  if (worker) return worker;
  try {
    worker = new Worker('ai-worker.js');
    worker.onmessage = (e) => {
      const res = pending.get(e.data.id);
      if (res) {
        pending.delete(e.data.id);
        res(e.data);
      }
    };
    worker.onerror = (e) => {
      console.warn('Worker de damas no disponible, calculo en hilo principal:', e && e.message);
      workerFailed = true;
      worker = null;
      pending.forEach((res) => res({ error: 'worker' }));
      pending.clear();
      updateUI();
    };
  } catch (err) {
    console.warn('Worker de damas no disponible, calculo en hilo principal:', err && err.message);
    workerFailed = true;
    worker = null;
  }
  return worker;
}

async function computeLocal(data, cfg) {
  const g = EnglishDraughts.setup(data);
  if (cfg.randomChance && Math.random() < cfg.randomChance)
    return EnglishDraughtsComputerFactory.random()(g);
  return EnglishDraughtsComputerFactory.alphaBeta({
    maxDepth: Math.min(cfg.maxDepth, LOCAL_MAX_DEPTH),
    quiescence: cfg.quiescence,
  })(g);
}

async function pickAIMove() {
  const cfg = AI_LEVELS[aiLevel];
  const data = game.engine.serialize();
  const w = getWorker();
  if (w) {
    const id = ++reqId;
    const reply = await new Promise((resolve) => {
      pending.set(id, resolve);
      w.postMessage({
        id,
        data,
        maxDepth: cfg.maxDepth,
        quiescence: cfg.quiescence,
        randomChance: cfg.randomChance,
      });
    });
    if (reply && reply.move) return reply.move;
  }
  // Sin Worker (por ejemplo abriendo con file://): dejar pintar la UI y calcular aqui.
  await new Promise((r) => setTimeout(r, 30));
  return computeLocal(data, cfg);
}

function stopAI() {
  aiToken++;
  if (aiTimer !== null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (aiThinking && worker) {
    // cancelar una busqueda en curso
    worker.terminate();
    worker = null;
    pending.clear();
  }
  aiThinking = false;
}

function scheduleAI() {
  stopAI();
  if (!isAITurn()) {
    updateUI();
    return;
  }

  aiThinking = true;
  updateUI();
  const token = aiToken;

  aiTimer = setTimeout(async () => {
    aiTimer = null;
    if (gameOver || !isAITurn()) {
      aiThinking = false;
      updateUI();
      return;
    }
    let move = null;
    try {
      move = await pickAIMove();
    } catch (err) {
      console.warn('IA de damas fallo:', err);
    }
    if (token !== aiToken || gameOver || !isAITurn()) return; // partida reiniciada o cambiada

    // Comprobar que la jugada es legal; si no, jugar una cualquiera.
    if (
      !move ||
      !curMoves.some((m) => m.origin === move.origin && m.destination === move.destination)
    ) {
      move = curMoves[Math.floor(Math.random() * curMoves.length)];
    } else {
      move =
        curMoves.find(
          (m) =>
            m.origin === move.origin &&
            m.destination === move.destination &&
            m.captures.length === move.captures.length &&
            m.captures.every((p) => move.captures.includes(p)),
        ) || curMoves.find((m) => m.origin === move.origin && m.destination === move.destination);
    }
    aiThinking = false;
    if (move) performMove(move);
    updateUI();
    if (!gameOver) scheduleAI();
  }, aiSpeed);
}

// ---------- Particulas ----------
function createParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x - 3 + Math.random() * 6,
      y: y - 3 + Math.random() * 6,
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

// ---------- Eventos ----------
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameOver) return;
  const rect = canvas.getBoundingClientRect();
  // Pasar de pixeles de pantalla (dentro del borde) a coordenadas logicas del tablero.
  const x = ((e.clientX - rect.left - canvas.clientLeft) * BOARD_PX) / canvas.clientWidth,
    y = ((e.clientY - rect.top - canvas.clientTop) * BOARD_PX) / canvas.clientHeight;
  const c = Math.floor(x / TILE),
    r = Math.floor(y / TILE);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  selectCell(r, c);
});

function newGame() {
  overlay.classList.remove('show');
  initBoard();
  scheduleAI();
}
btnRestart.addEventListener('click', newGame);
btnNew.addEventListener('click', newGame);

function applyControls() {
  mode = modeSel.value;
  humanColor = colorSel.value === 'light' ? LIGHT : DARK;
  colorSel.disabled = mode !== 'pve';
}

modeSel.addEventListener('change', () => {
  applyControls();
  overlay.classList.remove('show');
  initBoard();
  scheduleAI();
});
colorSel.addEventListener('change', () => {
  applyControls();
  overlay.classList.remove('show');
  initBoard();
  scheduleAI();
});
levelSel.addEventListener('change', () => {
  aiLevel = levelSel.value in AI_LEVELS ? levelSel.value : aiLevel;
  updateUI();
});
speedSel.addEventListener('change', () => {
  aiSpeed = Number(speedSel.value) || aiSpeed;
});

// ---------- Tamano del lienzo ----------
// El lienzo ocupa el hueco cuadrado mas grande de .board-wrap (sin pasar del tamano logico) y su
// bufer se escala por devicePixelRatio para que se vea nitido; se dibuja siempre en BOARD_PX.
function fitBoard() {
  const border = canvas.offsetWidth - canvas.clientWidth || 8;
  const avail = Math.min(boardWrap.clientWidth, boardWrap.clientHeight);
  const css = Math.max(120, Math.floor(Math.min(avail, BOARD_PX + border)));
  canvas.style.width = css + 'px';
  canvas.style.height = css + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const buf = Math.round((css - border) * dpr);
  if (canvas.width !== buf) {
    canvas.width = buf;
    canvas.height = buf;
  }
  ctx.setTransform(buf / BOARD_PX, 0, 0, buf / BOARD_PX, 0, 0);
}
if (window.ResizeObserver) new ResizeObserver(fitBoard).observe(boardWrap);
window.addEventListener('resize', fitBoard);

// ---------- Dibujo ----------
function draw() {
  ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);
  const dests = selected === null ? [] : curMoves.filter((m) => m.origin === selected);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const sq = curBoard[dispToIdx(r, c)];
      ctx.fillStyle = sq.dark ? C_DARK : C_LIGHT;
      ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      if (!sq.dark) continue;

      if (lastMove && (lastMove.from === sq.position || lastMove.to === sq.position)) {
        ctx.fillStyle = C_LAST;
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
      if (selected === sq.position) {
        ctx.fillStyle = C_SELECT;
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
      const d = dests.find((m) => m.destination === sq.position);
      if (d) {
        ctx.fillStyle = d.captures.length ? C_JUMP : C_MOVE;
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const sq = curBoard[dispToIdx(r, c)];
      if (sq.piece) drawPiece(c * TILE + TILE / 2, r * TILE + TILE / 2, sq.piece);
    }
  }
  particles.forEach((p) => {
    ctx.globalAlpha = p.life / 25;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

function drawPiece(x, y, p) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  // Las sombras no siguen la transformacion del contexto: escalarlas a mano con el bufer.
  const k = canvas.width / BOARD_PX;
  ctx.shadowBlur = 10 * k;
  ctx.shadowOffsetY = 4 * k;
  const isP1 = p.player === DARK;
  const color = isP1 ? '#00d9ff' : '#ff4757';
  const grad = ctx.createRadialGradient(-8, -8, 2, 0, 0, 24);
  grad.addColorStop(0, color);
  grad.addColorStop(1, isP1 ? '#006b8a' : '#b31c38');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (p.king) {
    ctx.fillStyle = '#fbc531';
    ctx.shadowBlur = 0;
    for (let i = 0; i < 3; i++) {
      const ang = (i * 2 * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 16, Math.sin(ang) * 16);
      ctx.lineTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
      ctx.lineTo(Math.cos(ang + 0.4) * 16, Math.sin(ang + 0.4) * 16);
      ctx.fill();
    }
    ctx.fillStyle = '#0a0a0c';
    ctx.font = 'bold 13px Courier New';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('D', 0, 2);
  }
  ctx.restore();
}

function loop() {
  draw();
  updateParticles();
  requestAnimationFrame(loop);
}

aiLevel = levelSel.value in AI_LEVELS ? levelSel.value : aiLevel;
aiSpeed = Number(speedSel.value) || aiSpeed;
applyControls();
fitBoard();
initBoard();
scheduleAI();
loop();
