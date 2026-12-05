// Dibujo de Senda Eterna en canvas 2D: vector plano, contorno de tinta de 2 px.
// Solo lee el estado de la simulación; no lo modifica. Coordenadas lógicas: casillas de TILE px.
import { TILE, PALETTE } from './assets/palette.js';
import { CARDS, GRID_HEIGHT, GRID_WIDTH, TICKS_PER_STEP } from './sim/index.js';

const P = PALETTE;
const INK = P.ui.ink;
export const LOGICAL_W = GRID_WIDTH * TILE;
export const LOGICAL_H = GRID_HEIGHT * TILE;

const KIND_ICON = { camino: 'steps', paisaje: 'hill', especial: 'star' };

// ---------- Utilidades de trazo ----------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function outline(ctx, w = 2) {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function fillStroke(ctx, color, w = 2) {
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, w);
}

function circle(ctx, x, y, r, color, w = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillStroke(ctx, color, w);
}

function poly(ctx, pts, color, w = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  fillStroke(ctx, color, w);
}

// ---------- Iconos de tipo de carta (la forma, no solo el color) ----------

function drawKindIcon(ctx, kind, cx, cy, s) {
  const color = P.cardKind[kind];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 1.5 / s;
  ctx.strokeStyle = INK;
  ctx.fillStyle = color;
  const icon = KIND_ICON[kind];
  if (icon === 'steps') {
    ctx.beginPath();
    ctx.ellipse(-3, 2, 2, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(3, -2, 2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'hill') {
    ctx.beginPath();
    ctx.moveTo(-6, 5);
    ctx.lineTo(-1, -4);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(5, -2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(1, -1, 6, 0);
    ctx.quadraticCurveTo(1, 1, 0, 6);
    ctx.quadraticCurveTo(-1, 1, -6, 0);
    ctx.quadraticCurveTo(-1, -1, 0, -6);
    ctx.fill();
  }
  ctx.restore();
}

// Símbolo central de cada carta, en una caja de unos 16 px.
function drawCardGlyph(ctx, id, cx, cy) {
  const ink = INK;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = ink;
  ctx.fillStyle = P.ui.cream;
  switch (id) {
    case 'nido': // tres huevos
      for (const [x, y] of [
        [-5, 3],
        [5, 3],
        [0, -4],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, 4, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    case 'charca': // gota turbia
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-3, 1, 2, 0, Math.PI * 2);
      ctx.arc(3, 3, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
      break;
    case 'osario': // calavera
      circle(ctx, 0, -1, 7, P.ui.cream);
      ctx.fillStyle = ink;
      ctx.fillRect(-4, -3, 3, 3);
      ctx.fillRect(1, -3, 3, 3);
      ctx.fillRect(-3, 6, 6, 3);
      break;
    case 'torre': // torre con almenas
      ctx.beginPath();
      ctx.rect(-5, -3, 10, 12);
      ctx.fill();
      ctx.stroke();
      for (const x of [-5, -1, 3]) {
        ctx.fillRect(x, -7, 3, 4);
        ctx.strokeRect(x, -7, 3, 4);
      }
      break;
    case 'huerto': // brote
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -1);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-4, -3, 4, 2.5, -0.6, 0, Math.PI * 2);
      ctx.ellipse(4, -5, 4, 2.5, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'lago': // ondas
      for (const y of [-4, 2, 8]) {
        ctx.beginPath();
        ctx.moveTo(-8, y);
        ctx.quadraticCurveTo(-4, y - 4, 0, y);
        ctx.quadraticCurveTo(4, y + 4, 8, y);
        ctx.stroke();
      }
      break;
    case 'faro': // farol
      ctx.beginPath();
      ctx.rect(-4, -6, 8, 12);
      ctx.fillStyle = P.cards.faro;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(0, -10);
      ctx.lineTo(6, -6);
      ctx.stroke();
      break;
    case 'campana': // campana
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.quadraticCurveTo(-7, -9, 0, -9);
      ctx.quadraticCurveTo(7, -9, 8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      circle(ctx, 0, 8, 2, P.ui.mustard, 1.5);
      break;
    case 'hoguera': // llama
      poly(
        ctx,
        [
          [0, -9],
          [7, 3],
          [3, 9],
          [-3, 9],
          [-7, 3],
        ],
        P.camp.flame,
      );
      poly(
        ctx,
        [
          [0, -1],
          [3, 4],
          [0, 8],
          [-3, 4],
        ],
        P.camp.flameCore,
        1.5,
      );
      break;
    case 'olvido': // cruz
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, 6);
      ctx.moveTo(6, -6);
      ctx.lineTo(-6, 6);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

// Loseta de carta: fondo con el color de la carta, marco por tipo e icono de tipo en la esquina.
export function drawCardTile(ctx, id, x, y, size = TILE) {
  const def = CARDS[id];
  if (!def) return;
  const k = size / TILE;
  const pad = 3 * k;
  const w = size - pad * 2;
  ctx.save();
  if (def.kind === 'camino') {
    ctx.beginPath();
    ctx.rect(x + pad, y + pad, w, w);
  } else if (def.kind === 'paisaje') {
    roundRect(ctx, x + pad, y + pad, w, w, 8 * k);
  } else {
    const c = 5 * k;
    const l = x + pad;
    const t = y + pad;
    ctx.beginPath();
    ctx.moveTo(l + c, t);
    ctx.lineTo(l + w - c, t);
    ctx.lineTo(l + w, t + c);
    ctx.lineTo(l + w, t + w - c);
    ctx.lineTo(l + w - c, t + w);
    ctx.lineTo(l + c, t + w);
    ctx.lineTo(l, t + w - c);
    ctx.lineTo(l, t + c);
    ctx.closePath();
  }
  ctx.fillStyle = P.cards[id] || P.ui.cream;
  ctx.fill();
  ctx.lineWidth = 2 * Math.max(1, k * 0.75);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.translate(x + size / 2, y + size / 2 + 1 * k);
  ctx.scale(k * 0.8, k * 0.8);
  drawCardGlyph(ctx, id, 0, 0);
  ctx.restore();
  // Icono de tipo sobre una pastilla crema en la esquina superior izquierda.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 8 * k, y + 8 * k, 6 * k, 0, Math.PI * 2);
  ctx.fillStyle = P.ui.cream;
  ctx.fill();
  ctx.lineWidth = 1.5 * k;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  drawKindIcon(ctx, def.kind, x + 8 * k, y + 8 * k, 0.75 * k);
}

// Pinta una carta en un canvas pequeño (para la mano). Lado lógico de 32 px.
export function drawCardArt(canvas, id, cssSize = 48) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  canvas.style.width = cssSize + 'px';
  canvas.style.height = cssSize + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform((cssSize * dpr) / TILE, 0, 0, (cssSize * dpr) / TILE, 0, 0);
  ctx.clearRect(0, 0, TILE, TILE);
  drawCardTile(ctx, id, 0, 0, TILE);
}

// ---------- Criaturas (una silueta cada una) ----------

function drawCrown(ctx, y) {
  poly(
    ctx,
    [
      [-6, y],
      [-6, y - 7],
      [-3, y - 3],
      [0, y - 8],
      [3, y - 3],
      [6, y - 7],
      [6, y],
    ],
    P.elite.border,
    1.5,
  );
}

function drawEnemyShape(ctx, kind, bob) {
  const c = P.enemies[kind];
  if (!c) return;
  ctx.translate(0, bob);
  switch (kind) {
    case 'polilla':
      poly(
        ctx,
        [
          [0, 0],
          [-13, -9],
          [-9, 6],
        ],
        c.body,
      );
      poly(
        ctx,
        [
          [0, 0],
          [13, -9],
          [9, 6],
        ],
        c.body,
      );
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.5, 7, 0, 0, Math.PI * 2);
      fillStroke(ctx, c.accent);
      circle(ctx, 0, -5, 1.4, c.eye, 1);
      break;
    case 'sapo':
      ctx.beginPath();
      ctx.arc(0, 8, 12, Math.PI, 0);
      ctx.closePath();
      fillStroke(ctx, c.body);
      circle(ctx, -6, -4, 3.5, c.accent);
      circle(ctx, 6, -4, 3.5, c.accent);
      circle(ctx, -6, -4, 1.4, c.eye, 1);
      circle(ctx, 6, -4, 1.4, c.eye, 1);
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(6, 3);
      outline(ctx, 1.5);
      break;
    case 'esqueleto':
      circle(ctx, 0, -9, 6, c.body);
      circle(ctx, -2.2, -9, 1.2, c.eye, 1);
      circle(ctx, 2.2, -9, 1.2, c.eye, 1);
      ctx.beginPath();
      for (const y of [-2, 1.5, 5]) {
        ctx.moveTo(-5, y);
        ctx.lineTo(5, y);
      }
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, 7);
      ctx.lineTo(-3, 13);
      ctx.moveTo(3, 7);
      ctx.lineTo(3, 13);
      outline(ctx, 2);
      break;
    case 'lobo':
      ctx.beginPath();
      ctx.roundRect(-13, -3, 24, 10, 5);
      fillStroke(ctx, c.body);
      circle(ctx, 11, -2, 5, c.body);
      poly(
        ctx,
        [
          [8, -6],
          [9, -12],
          [12, -6],
        ],
        c.accent,
        1.5,
      );
      poly(
        ctx,
        [
          [12, -6],
          [14, -11],
          [15, -5],
        ],
        c.accent,
        1.5,
      );
      circle(ctx, 13, -2, 1.2, c.eye, 1);
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.quadraticCurveTo(-18, -6, -14, -10);
      outline(ctx, 3);
      break;
    case 'espectro':
      ctx.beginPath();
      ctx.moveTo(-9, 10);
      ctx.lineTo(-9, -3);
      ctx.arc(0, -3, 9, Math.PI, 0);
      ctx.lineTo(9, 10);
      ctx.quadraticCurveTo(6, 6, 3, 10);
      ctx.quadraticCurveTo(0, 6, -3, 10);
      ctx.quadraticCurveTo(-6, 6, -9, 10);
      ctx.closePath();
      fillStroke(ctx, c.body);
      circle(ctx, -3, -4, 1.6, c.eye, 1);
      circle(ctx, 3, -4, 1.6, c.eye, 1);
      circle(ctx, 11, 2, 3.5, P.cards.faro, 1.5);
      break;
    case 'cosechador':
      poly(
        ctx,
        [
          [-8, 12],
          [-12, 12],
          [-6, -2],
          [6, -2],
          [12, 12],
          [8, 12],
        ],
        c.body,
      );
      poly(
        ctx,
        [
          [-6, -2],
          [0, -14],
          [6, -2],
        ],
        c.body,
      );
      circle(ctx, -2, -4, 1.4, c.eye, 1);
      circle(ctx, 2, -4, 1.4, c.eye, 1);
      ctx.beginPath();
      ctx.moveTo(14, 14);
      ctx.lineTo(14, -10);
      ctx.arc(8, -10, 6, 0, -Math.PI * 0.9, true);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    default:
      circle(ctx, 0, 0, 8, c.body);
  }
}

// Dibuja un enemigo centrado en (cx, cy). `s` es la escala; la élite lleva anillo y corona doradas.
function drawEnemy(ctx, enemy, cx, cy, s, now, reduced) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const bob = reduced ? 0 : Math.sin(now / 260 + (enemy.uid || 0)) * 1.2;
  if (enemy.elite) {
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8 / s;
    ctx.stroke();
    ctx.strokeStyle = P.elite.border;
    ctx.lineWidth = 4 / s;
    ctx.stroke();
  }
  ctx.lineWidth = 2 / s;
  drawEnemyShape(ctx, enemy.kind || enemy.id, bob);
  if (enemy.elite) {
    ctx.translate(0, -2);
    drawCrown(ctx, -13);
  }
  ctx.restore();
}

// ---------- Héroes ----------

function drawHero(ctx, heroId, cx, cy, s, walkPhase) {
  const c = P.heroes[heroId];
  ctx.save();
  ctx.translate(cx, cy + walkPhase);
  ctx.scale(s, s);
  ctx.lineWidth = 2 / s;
  if (heroId === 'guardiana') {
    ctx.beginPath();
    ctx.roundRect(-9, -3, 18, 15, 5);
    fillStroke(ctx, c.body);
    circle(ctx, 0, -8, 6, c.skin);
    poly(
      ctx,
      [
        [-6, -10],
        [-5, -16],
        [0, -13],
        [5, -16],
        [6, -10],
      ],
      c.accent,
      1.5,
    ); // casco y cresta
    circle(ctx, 8, 4, 6, c.accent); // escudo
    circle(ctx, 8, 4, 2, c.body, 1.5);
  } else {
    poly(
      ctx,
      [
        [-4, -3],
        [4, -3],
        [11, 13],
        [-11, 13],
      ],
      c.body,
    ); // túnica en campana
    circle(ctx, 0, -8, 6, c.body); // capucha
    circle(ctx, 0, -7, 3.5, c.skin, 1.5);
    circle(ctx, 10, -4, 3.5, c.accent, 1.5); // esfera flotante
  }
  ctx.restore();
}

function drawSpirit(ctx, cx, cy, s) {
  const c = P.heroes.spirit;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 2, 8, Math.PI, 0);
  ctx.quadraticCurveTo(8, 8, 3, 10);
  ctx.quadraticCurveTo(-2, 6, -8, 2);
  ctx.closePath();
  ctx.fillStyle = c.body;
  ctx.fill();
  circle(ctx, -2, 0, 1.2, c.eye, 1);
  circle(ctx, 3, 0, 1.2, c.eye, 1);
  ctx.restore();
}

// ---------- Suelo y camino ----------

function drawCamp(ctx, x, y, now, reduced) {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 12, 0, Math.PI * 2);
  fillStroke(ctx, P.camp.stone);
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 9);
  ctx.lineTo(cx + 9, cy + 1);
  ctx.moveTo(cx + 9, cy + 9);
  ctx.lineTo(cx - 9, cy + 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = P.camp.wood;
  ctx.lineWidth = 3;
  ctx.stroke();
  const flick = reduced ? 0 : Math.sin(now / 120) * 1.5;
  poly(
    ctx,
    [
      [cx, cy - 12 - flick],
      [cx + 7, cy],
      [cx + 3, cy + 5],
      [cx - 3, cy + 5],
      [cx - 7, cy],
    ],
    P.camp.flame,
  );
  poly(
    ctx,
    [
      [cx, cy - 4 - flick / 2],
      [cx + 3, cy + 1],
      [cx, cy + 4],
      [cx - 3, cy + 1],
    ],
    P.camp.flameCore,
    1.5,
  );
}

function drawGround(ctx, state) {
  for (let y = 0; y < GRID_HEIGHT; y++) {
    for (let x = 0; x < GRID_WIDTH; x++) {
      ctx.fillStyle = (x + y) % 2 ? P.ground.grassAlt : P.ground.grass;
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  const path = state.map.path;
  const set = new Set(path.map((p) => p.x + ',' + p.y));
  ctx.fillStyle = P.path.base;
  for (const p of path) ctx.fillRect(p.x * TILE, p.y * TILE, TILE, TILE);
  // Borde arena solo en los lados que no tocan otro tramo del camino.
  ctx.strokeStyle = P.path.edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const p of path) {
    const x0 = p.x * TILE;
    const y0 = p.y * TILE;
    if (!set.has(p.x - 1 + ',' + p.y)) (ctx.moveTo(x0 + 1, y0), ctx.lineTo(x0 + 1, y0 + TILE));
    if (!set.has(p.x + 1 + ',' + p.y))
      (ctx.moveTo(x0 + TILE - 1, y0), ctx.lineTo(x0 + TILE - 1, y0 + TILE));
    if (!set.has(p.x + ',' + (p.y - 1))) (ctx.moveTo(x0, y0 + 1), ctx.lineTo(x0 + TILE, y0 + 1));
    if (!set.has(p.x + ',' + (p.y + 1)))
      (ctx.moveTo(x0, y0 + TILE - 1), ctx.lineTo(x0 + TILE, y0 + TILE - 1));
  }
  ctx.stroke();
  // Huellas para que se lea el sentido del camino.
  ctx.fillStyle = P.path.mark;
  path.forEach((p, i) => {
    if (i % 3 !== 1) return;
    ctx.beginPath();
    ctx.arc(p.x * TILE + 12, p.y * TILE + 16, 2, 0, Math.PI * 2);
    ctx.arc(p.x * TILE + 20, p.y * TILE + 16, 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

// Posición del héroe entre la casilla actual y la siguiente.
function heroPoint(state) {
  const path = state.map.path;
  const a = path[state.pos];
  if (state.fight) return { x: a.x * TILE + TILE / 2, y: a.y * TILE + TILE / 2 };
  const b = path[(state.pos + 1) % path.length];
  const t = Math.min(1, state.step / TICKS_PER_STEP);
  return {
    x: (a.x + (b.x - a.x) * t) * TILE + TILE / 2,
    y: (a.y + (b.y - a.y) * t) * TILE + TILE / 2,
  };
}

const FOE_SLOTS = [
  [22, 0],
  [22, -17],
  [22, 17],
  [40, -8],
  [40, 9],
];
const ALLY_SLOTS = [
  [-20, 0],
  [-20, -15],
  [-20, 15],
];
const CROWD = {
  1: [[0, 0, 1]],
  2: [
    [-7, 2, 0.7],
    [7, 2, 0.7],
  ],
  3: [
    [-8, -5, 0.6],
    [8, -5, 0.6],
    [0, 8, 0.6],
  ],
};

// ---------- Renderer ----------

export function createRenderer(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  let scale = 1;

  // Escala entera si cabe (×1, ×2); si el ancho disponible es menor que el mapa, se ajusta al ancho.
  function resize(availableCssWidth) {
    const avail = Math.max(240, Math.floor(availableCssWidth));
    const cssW = avail >= LOGICAL_W ? LOGICAL_W * Math.floor(avail / LOGICAL_W) : avail;
    const cssH = (cssW * LOGICAL_H) / LOGICAL_W;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    scale = (cssW * dpr) / LOGICAL_W;
    return { cssW, cssH };
  }

  function tileFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const lx = ((e.clientX - r.left) / r.width) * LOGICAL_W;
    const ly = ((e.clientY - r.top) / r.height) * LOGICAL_H;
    const x = Math.floor(lx / TILE);
    const y = Math.floor(ly / TILE);
    if (x < 0 || y < 0 || x >= GRID_WIDTH || y >= GRID_HEIGHT) return null;
    return { x, y };
  }

  function draw(state, view = {}) {
    const now = view.now || 0;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
    drawGround(ctx, state);
    const path = state.map.path;
    const camp = path[0];
    drawCamp(ctx, camp.x, camp.y, now, reducedMotion);

    // Losetas colocadas.
    for (const cell of Object.values(state.board)) {
      drawCardTile(ctx, cell.card, cell.x * TILE, cell.y * TILE);
    }

    // Casillas válidas para la carta elegida y casilla señalada.
    if (view.valid) {
      ctx.fillStyle = 'rgba(255,241,210,0.4)';
      ctx.strokeStyle = P.ui.cream;
      ctx.lineWidth = 2;
      for (const k of view.valid) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
        ctx.strokeRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
      }
    }
    if (view.hover) {
      ctx.strokeStyle = P.ui.white;
      ctx.lineWidth = 3;
      ctx.strokeRect(view.hover.x * TILE + 1.5, view.hover.y * TILE + 1.5, TILE - 3, TILE - 3);
    }

    // Enemigos en el camino (fuera de pelea).
    path.forEach((p, i) => {
      const list = state.enemies && state.enemies[i];
      if (!list || !list.length) return;
      const cx = p.x * TILE + TILE / 2;
      const cy = p.y * TILE + TILE / 2;
      const boss = list.find((e) => e.boss);
      if (boss) {
        drawEnemy(ctx, boss, cx + 8, cy + 8, 2, now, reducedMotion);
        return;
      }
      const slots = CROWD[Math.min(3, list.length)];
      list
        .slice(0, 3)
        .forEach((e, n) =>
          drawEnemy(ctx, e, cx + slots[n][0], cy + slots[n][1], slots[n][2], now, reducedMotion),
        );
    });

    // Héroe y, en pelea, aliados y enemigos a su alrededor.
    const hp = heroPoint(state);
    const walk = !state.fight && !reducedMotion ? Math.sin(now / 90) * 1 : 0;
    if (state.fight) {
      const base = hp;
      const hx = base.x - 4;
      state.fight.allies
        .slice(0, 3)
        .forEach((a, n) => drawSpirit(ctx, hx + ALLY_SLOTS[n][0], base.y + ALLY_SLOTS[n][1], 0.9));
      drawHero(ctx, state.heroId, hx, base.y, 1, 0);
      state.fight.enemies.slice(0, 5).forEach((e, n) => {
        const s = e.boss ? 1.7 : 0.62;
        const o = e.boss ? [30, 0] : FOE_SLOTS[n];
        drawEnemy(ctx, e, base.x + o[0], base.y + o[1], s, now, reducedMotion);
      });
    } else {
      drawHero(ctx, state.heroId, hp.x, hp.y, 0.9, walk);
      (state.spirits || [])
        .slice(0, 3)
        .forEach((sp, n) => drawSpirit(ctx, hp.x - 14 - n * 7, hp.y + 6, 0.55));
    }
  }

  return { resize, draw, tileFromEvent };
}
