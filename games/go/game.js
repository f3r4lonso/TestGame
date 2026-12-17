/* ============================================================
   Go 9x9 - puntuacion por area, komi 7, ko simple, suicidio ilegal.
   IA: motor MCTS propio (engine.js) en un Web Worker (ai-worker.js).
   ============================================================ */

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreBEl = document.getElementById('score-b');
const scoreWEl = document.getElementById('score-w');
const turnText = document.getElementById('turn-text');
const aiStatusEl = document.getElementById('ai-status');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const btnRestart = document.getElementById('btn-restart');
const btnPass = document.getElementById('btn-pass');
const btnNew = document.getElementById('btn-new');
const boardWrap = document.getElementById('board-wrap');
const actionsEl = document.getElementById('game-actions');
const modeSel = document.getElementById('game-mode');
const levelSel = document.getElementById('ai-level');
const speedSel = document.getElementById('ai-speed');
const colorSel = document.getElementById('player-color');

const SIZE = 9;
const KOMI = 7;
const BOARD_PX = 540; // tamano logico del tablero: todo se dibuja en estas coordenadas
const MARGIN = 42;
const TILE = (BOARD_PX - MARGIN * 2) / (SIZE - 1);
const MAX_DPR = 3; // tope de densidad del bufer del lienzo
const AI_LABELS = {
  novice: 'Novato',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
  pro: 'Profesional',
};

let board = [];
let turn = 'b';
let gameOver = false;
let passes = 0;
let captures = { b: 0, w: 0 };
let lastMove = null;
let deadStones = []; // [{r,c}] piedras muertas estimadas al terminar
let finalScores = null; // {b, w} con komi y piedras muertas retiradas

let mode = 'pve'; // 'pvp' | 'pve' | 'eve'
let humanColor = 'b';
let aiLevel = 'advanced';
let aiSpeed = 500;
let aiTimer = null;
let aiThinking = false;
let aiToken = 0;
let aiNote = ''; // texto informativo (porcentaje de victoria de la IA)
let gameId = 0; // cambia en cada partida nueva: descarta recuentos de una partida anterior

let history = []; // posiciones planas (despues de cada jugada o pase) para ko y para el motor

// ---------- Utilidades de tablero ----------
function flatBoard() {
  const out = new Array(SIZE * SIZE);
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      out[r * SIZE + c] = v === 'b' ? 1 : v === 'w' ? 2 : 0;
    }
  return out;
}

function initBoard() {
  stopAI();
  gameId++;
  board = [];
  for (let r = 0; r < SIZE; r++) {
    board[r] = [];
    for (let c = 0; c < SIZE; c++) board[r][c] = null;
  }
  turn = 'b';
  passes = 0;
  captures = { b: 0, w: 0 };
  gameOver = false;
  lastMove = null;
  posHistory = [];
  deadStones = [];
  finalScores = null;
  aiNote = '';
  history = [flatBoard()];
  updateScores();
  updateTurnText();
}

function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}
function nameOf(color) {
  return color === 'b' ? 'Negras' : 'Blancas';
}
function updateTurnText() {
  turnText.textContent = 'Turno: ' + nameOf(turn);
}

function isAITurn() {
  if (gameOver) return false;
  if (mode === 'eve') return true;
  if (mode === 'pve') return turn !== humanColor;
  return false;
}

function getGroup(r, c) {
  const color = board[r][c];
  if (!color) return null;
  const visited = new Set();
  const stack = [{ r, c }];
  visited.add(`${r},${c}`);
  const stones = [{ r, c }];
  const libSet = new Set();
  while (stack.length > 0) {
    const { r: cr, c: cc } = stack.pop();
    [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ].forEach(([dr, dc]) => {
      const nr = cr + dr,
        nc = cc + dc;
      if (!inBounds(nr, nc)) return;
      const key = `${nr},${nc}`;
      if (board[nr][nc] === null) libSet.add(key);
      else if (board[nr][nc] === color && !visited.has(key)) {
        visited.add(key);
        stack.push({ r: nr, c: nc });
        stones.push({ r: nr, c: nc });
      }
    });
  }
  return { color, stones, liberties: libSet.size };
}

// Historial de posiciones para la regla del ko (no repetir la posicion anterior).
let posHistory = [];
function boardKey() {
  return board.map((row) => row.map((x) => x || '.').join('')).join('/');
}

function flashMsg(text) {
  turnText.textContent = text;
  setTimeout(() => {
    if (turnText.textContent === text && !gameOver) updateTurnText();
  }, 1100);
}

function placeStone(r, c) {
  if (gameOver || board[r][c] !== null) return false;
  const snapshot = board.map((row) => row.slice());
  const capSnap = { b: captures.b, w: captures.w };
  const restore = () => {
    board = snapshot;
    captures = capSnap;
    lastMove = null;
  };
  board[r][c] = turn;
  lastMove = { r, c };

  [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].forEach(([dr, dc]) => {
    const nr = r + dr,
      nc = c + dc;
    if (!inBounds(nr, nc)) return;
    if (board[nr][nc] && board[nr][nc] !== turn) {
      const g = getGroup(nr, nc);
      if (g && g.liberties === 0) {
        g.stones.forEach((s) => {
          board[s.r][s.c] = null;
        });
        captures[turn] += g.stones.length;
      }
    }
  });

  const own = getGroup(r, c);
  if (own && own.liberties === 0) {
    const prevLast = lastMoveBefore;
    restore();
    lastMove = prevLast;
    flashMsg('Jugada ilegal: suicidio');
    return false;
  }
  const key = boardKey();
  if (posHistory.length >= 2 && posHistory[posHistory.length - 2] === key) {
    const prevLast = lastMoveBefore;
    restore();
    lastMove = prevLast;
    flashMsg('Jugada ilegal: ko');
    return false;
  }
  posHistory.push(key);
  history.push(flatBoard());

  passes = 0;
  updateScores();
  turn = turn === 'b' ? 'w' : 'b';
  updateTurnText();
  return true;
}
let lastMoveBefore = null; // se actualiza antes de cada intento (ver tryPlace)

function tryPlace(r, c) {
  lastMoveBefore = lastMove;
  return placeStone(r, c);
}

function passTurn() {
  if (gameOver) return;
  passes++;
  lastMove = null;
  posHistory.push(boardKey());
  history.push(flatBoard());
  turn = turn === 'b' ? 'w' : 'b';
  updateTurnText();
  if (passes >= 2) endGame();
}

// ---------- Puntuacion (area) ----------
// Puntos de area: piedras + territorio rodeado solo por ese color. 'b' es el tablero a usar.
function areaScore(b) {
  const score = { b: 0, w: 0 };
  const visited = new Set();
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (b[r][c] === 'b') score.b++;
      else if (b[r][c] === 'w') score.w++;
      else if (b[r][c] === null && !visited.has(`${r},${c}`)) {
        let size = 0;
        const stack = [{ r, c }];
        visited.add(`${r},${c}`);
        const border = new Set();
        while (stack.length > 0) {
          const { r: cr, c: cc } = stack.pop();
          size++;
          [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ].forEach(([dr, dc]) => {
            const nr = cr + dr,
              nc = cc + dc;
            if (!inBounds(nr, nc)) return;
            if (b[nr][nc] === null) {
              if (!visited.has(`${nr},${nc}`)) {
                visited.add(`${nr},${nc}`);
                stack.push({ r: nr, c: nc });
              }
            } else border.add(b[nr][nc]);
          });
        }
        if (border.size === 1) score[[...border][0]] += size;
      }
    }
  }
  return score;
}

function updateScores() {
  const s = areaScore(board);
  scoreBEl.textContent = s.b;
  scoreWEl.textContent = s.w + KOMI; // las blancas incluyen el komi
}

// ---------- Fin de partida ----------
async function endGame() {
  gameOver = true;
  stopAI();
  turnText.textContent = 'Contando puntos...';
  updateAIStatus();
  // Si se reinicia la partida mientras se cuenta, se descarta el resultado. Se usa gameId (no
  // aiToken) porque stopAI() tambien se llama sin reiniciar, por ejemplo tras pasar en 1 vs 1.
  const id = gameId;

  let dead = [];
  try {
    dead = await estimateDeadStones();
  } catch (err) {
    console.warn('No se pudo estimar piedras muertas:', err);
  }
  if (id !== gameId) return;
  deadStones = dead.map((i) => ({ r: Math.floor(i / SIZE), c: i % SIZE }));

  const cleaned = board.map((row) => row.slice());
  deadStones.forEach((s) => {
    cleaned[s.r][s.c] = null;
  });
  const a = areaScore(cleaned);
  finalScores = { b: a.b, w: a.w + KOMI };
  scoreBEl.textContent = finalScores.b;
  scoreWEl.textContent = finalScores.w;
  updateTurnText();

  const diff = finalScores.b - finalScores.w;
  const winner = diff > 0 ? 'b' : 'w';
  const tie = diff === 0; // con komi 7 (entero) el empate es posible
  overlayTitle.textContent = tie ? '¡Empate!' : `¡${nameOf(winner)} ganan!`;
  overlayTitle.style.color = tie ? getCss('--text-muted') : getCss('--accent');
  const deadTxt = deadStones.length
    ? ` Piedras muertas retiradas (marcadas con X): ${deadStones.length}.`
    : '';
  overlayMsg.textContent = `Área — Negras: ${finalScores.b}, Blancas: ${a.w} + ${KOMI} de komi = ${finalScores.w}.${deadTxt}`;
  overlay.classList.add('show');
  recordScore(tie ? null : winner, Math.abs(diff));
}

function recordScore(winner, margin) {
  if (!window.Scores || mode === 'eve') return;
  if (mode === 'pve' && winner && winner !== humanColor) return;
  const pts = winner
    ? winner === 'b'
      ? finalScores.b
      : finalScores.w
    : Math.max(finalScores.b, finalScores.w);
  Scores.showResult('go', pts, winner ? '+' + margin : 'Empate');
}
if (window.Scores) {
  Scores.mountButton('go', 'Go');
  // El boton de ranking flota fijo por defecto: se mete en la fila de acciones para no tapar el tablero.
  const fab = document.querySelector('.sc-fab');
  if (fab && actionsEl) actionsEl.prepend(fab);
}

function getCss(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// ---------- IA ----------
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
      console.warn('Worker de Go no disponible, calculo en hilo principal:', e && e.message);
      workerFailed = true;
      worker = null;
      pending.forEach((res) => res({ error: 'worker' }));
      pending.clear();
    };
  } catch (err) {
    console.warn('Worker de Go no disponible, calculo en hilo principal:', err && err.message);
    workerFailed = true;
    worker = null;
  }
  return worker;
}

function buildEngineState() {
  const n = history.length;
  return {
    size: SIZE,
    board: history[n - 1],
    prev: n >= 2 ? history[n - 2] : null,
    toPlay: turn === 'b' ? 1 : 2,
    komi: KOMI,
    lastMove: lastMove ? lastMove.r * SIZE + lastMove.c : -1,
    lastWasPass: passes > 0,
  };
}

// Calculo en el hilo principal, en porciones de ~25 ms para no congelar la pagina.
function searchLocal(state, level, token) {
  return new Promise((resolve) => {
    const s = GoEngine.createSearch(state, level);
    (function tick() {
      if (token !== aiToken) {
        resolve(null);
        return;
      }
      if (s.step(25)) resolve(s.result());
      else setTimeout(tick, 0);
    })();
  });
}

async function pickAIMove(token) {
  const state = buildEngineState();
  const w = getWorker();
  if (w) {
    const id = ++reqId;
    const reply = await new Promise((resolve) => {
      pending.set(id, resolve);
      w.postMessage({ type: 'move', id, state, level: aiLevel });
    });
    if (reply && reply.move !== undefined) return reply;
  }
  // Sin Worker (file://): el motor ya esta cargado como script normal.
  // Se limita el presupuesto para que sea agradable en el hilo principal.
  const lv = aiLevel;
  return searchLocal(state, lv, token);
}

async function estimateDeadStones() {
  const state = { size: SIZE, board: history[history.length - 1], toPlay: 1, sims: 500 };
  const w = getWorker();
  if (w) {
    const id = ++reqId;
    const reply = await new Promise((resolve) => {
      pending.set(id, resolve);
      w.postMessage({ type: 'dead', id, state, sims: 500 });
    });
    if (reply && reply.dead) return reply.dead;
  }
  await new Promise((r) => setTimeout(r, 20));
  return GoEngine.estimateDead(state, 300);
}

function stopAI() {
  aiToken++;
  if (aiTimer !== null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (aiThinking && worker) {
    worker.terminate();
    worker = null;
    pending.clear();
  }
  aiThinking = false;
  updateAIStatus();
}

function updateAIStatus() {
  if (gameOver && !finalScores) aiStatusEl.textContent = '';
  else if (aiThinking) aiStatusEl.textContent = `IA (${AI_LABELS[aiLevel]}) pensando...`;
  else if (workerFailed && mode !== 'pvp')
    aiStatusEl.textContent =
      'Calculo en hilo principal (abre con servidor local para mas velocidad)';
  else aiStatusEl.textContent = aiNote;
}

function scheduleAI() {
  stopAI();
  if (!isAITurn()) return;

  aiThinking = true;
  updateAIStatus();
  const token = aiToken;

  aiTimer = setTimeout(async () => {
    aiTimer = null;
    if (gameOver || !isAITurn()) {
      aiThinking = false;
      updateAIStatus();
      return;
    }
    let res = null;
    try {
      res = await pickAIMove(token);
    } catch (err) {
      console.warn('IA de Go fallo:', err);
    }
    if (token !== aiToken || gameOver || !isAITurn()) return;
    aiThinking = false;

    if (!res || res.move === undefined || res.move === GoEngine.PASS) {
      passTurn();
    } else {
      const r = Math.floor(res.move / SIZE),
        c = res.move % SIZE;
      if (!tryPlace(r, c)) passTurn(); // por seguridad: nunca atascarse
    }
    if (res && typeof res.winrate === 'number' && res.move !== undefined) {
      // winrate es desde el punto de vista de quien jugo
      aiNote = `IA ${AI_LABELS[aiLevel]}: ${Math.round(res.winrate * 100)}% de ganar`;
    }
    updateAIStatus();
    if (!gameOver) scheduleAI();
  }, aiSpeed);
}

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
  ctx.strokeStyle = 'rgba(0,217,255,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < SIZE; i++) {
    const pos = MARGIN + i * TILE;
    ctx.beginPath();
    ctx.moveTo(MARGIN, pos);
    ctx.lineTo(BOARD_PX - MARGIN, pos);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos, MARGIN);
    ctx.lineTo(pos, BOARD_PX - MARGIN);
    ctx.stroke();
  }

  const stars = [2, 4, 6];
  ctx.fillStyle = getCss('--accent') || '#00d9ff';
  stars.forEach((r) => {
    stars.forEach((c) => {
      const x = MARGIN + c * TILE,
        y = MARGIN + r * TILE;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const color = board[r][c];
      if (!color) continue;
      const x = MARGIN + c * TILE,
        y = MARGIN + r * TILE;
      const dead = deadStones.some((s) => s.r === r && s.c === c);
      if (dead) ctx.globalAlpha = 0.45;
      drawStone(x, y, color, lastMove && lastMove.r === r && lastMove.c === c);
      ctx.globalAlpha = 1;
      if (dead) drawCross(x, y);
    }
  }
}

function drawCross(x, y) {
  ctx.strokeStyle = getCss('--danger') || '#ff4757';
  ctx.lineWidth = 3;
  const d = TILE / 4;
  ctx.beginPath();
  ctx.moveTo(x - d, y - d);
  ctx.lineTo(x + d, y + d);
  ctx.moveTo(x + d, y - d);
  ctx.lineTo(x - d, y + d);
  ctx.stroke();
}

function drawStone(x, y, color, highlight) {
  const r = TILE / 2 - 5;
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  if (color === 'b') {
    grad.addColorStop(0, '#555');
    grad.addColorStop(1, '#000');
  } else {
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, '#aaa');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (highlight) {
    ctx.strokeStyle = getCss('--accent') || '#00d9ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- Eventos ----------
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameOver || isAITurn()) return;
  const rect = canvas.getBoundingClientRect();
  // Pasar de pixeles de pantalla (dentro del borde) a coordenadas logicas del tablero.
  const x = ((e.clientX - rect.left - canvas.clientLeft) * BOARD_PX) / canvas.clientWidth,
    y = ((e.clientY - rect.top - canvas.clientTop) * BOARD_PX) / canvas.clientHeight;
  let bestR = 0,
    bestC = 0,
    bestDist = Infinity;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const px = MARGIN + c * TILE,
        py = MARGIN + r * TILE;
      const d = Math.hypot(x - px, y - py);
      if (d < bestDist) {
        bestDist = d;
        bestR = r;
        bestC = c;
      }
    }
  if (bestDist < TILE / 2 + 8 && tryPlace(bestR, bestC)) scheduleAI();
});

function newGame() {
  overlay.classList.remove('show');
  initBoard();
  scheduleAI();
}
btnRestart.addEventListener('click', newGame);
btnNew.addEventListener('click', newGame);
btnPass.addEventListener('click', () => {
  if (gameOver || isAITurn()) return;
  passTurn();
  // Si el pase termino la partida, endGame() ya esta contando: no tocar la IA.
  if (!gameOver) scheduleAI();
});

function applyControls() {
  mode = modeSel.value;
  humanColor = colorSel.value === 'w' ? 'w' : 'b';
  colorSel.disabled = mode !== 'pve';
  btnPass.style.display = mode === 'eve' ? 'none' : '';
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
  aiLevel = levelSel.value in AI_LABELS ? levelSel.value : aiLevel;
  aiNote = '';
  updateAIStatus();
});
speedSel.addEventListener('change', () => {
  aiSpeed = Number(speedSel.value) || aiSpeed;
});

function loop() {
  draw();
  requestAnimationFrame(loop);
}

aiLevel = levelSel.value in AI_LABELS ? levelSel.value : aiLevel;
aiSpeed = Number(speedSel.value) || aiSpeed;
applyControls();
fitBoard();
initBoard();
scheduleAI();
loop();
