// Laberinto de bolita del Minotauro: se inclina para llevar la bola al agujero. La caja lo importa al sacarlo
// y llama a mount(container, { sound }); destroy() lo deja todo como estaba (rAF, oyentes, DOM).
import { MAZE_COLORS } from './assets/lost-art.js';
import { ACCEL, BALL_RADIUS, createBall, createMaze, LEVELS, step } from './maze-physics.js';
import { getMazeBest, setMazeBest } from '../storage.js';

const MAX_FRAME_S = 0.05; // un fotograma lento no hace saltar la bola
const DROP_S = 0.55; // lo que tarda en caer por el agujero antes del nivel siguiente
const DRAG_FULL_CELLS = 2.5; // arrastre (en celdas) que da la inclinación máxima
const DRAG_MIN_PX = 48;
const GYRO_FULL_DEG = 22; // grados de inclinación del móvil para llegar al máximo
const IMPACT_SPEED = 3; // cambio de velocidad (celdas/s) que cuenta como golpe contra la pared
const IMPACT_COOLDOWN_S = 0.14;
const SHAKE_PX = 3; // sacudida en golpes fuertes (nunca con reduced motion)
const SHAKE_S = 0.12;
const STRONG_IMPACT = 7;
const TIMER_REFRESH_S = 0.1;
const GYRO_WAIT_S = 1; // espera a la primera lectura del giroscopio antes de rendirse
const FRAME_PX = 20; // borde y contorno de foco del canvas, que deben caber en el escenario

const KEYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
};

// Se pide una vez por página; la promesa resuelve al cargar o al fallar (sin estilo sigue funcionando).
let styled = null;
function stylesheet() {
  styled ??= new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./maze.css', import.meta.url).href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
  return styled;
}

export function formatTime(ms) {
  const tenths = Math.round(ms / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1).replace('.', ',');
  return minutes ? `${minutes}:${seconds.padStart(4, '0')}` : `${seconds} s`;
}

const clamp = (v) => Math.max(-1, Math.min(1, v));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mount(container, { sound } = {}) {
  const ready = stylesheet();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const root = element('div', 'maze');
  const bar = element('div', 'maze-bar');
  const levelText = element('span', 'maze-level');
  levelText.setAttribute('aria-live', 'polite'); // anuncia el cambio de nivel
  const timeText = element('span', 'maze-time');
  const bestText = element('span', 'maze-best');
  bar.append(levelText, timeText, bestText);

  const stage = element('div', 'maze-stage');
  const canvas = element('canvas', 'maze-canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute(
    'aria-label',
    'Laberinto. Inclínalo con las flechas, arrastrando o con el móvil para llevar la bola al agujero.',
  );
  stage.append(canvas);

  const controls = element('div', 'maze-controls');
  const hint = element('p', 'maze-hint', 'Arrastra, usa las flechas o inclina el móvil.');
  const again = element('button', 'maze-again', 'Otra vuelta');
  again.type = 'button';
  again.hidden = true;
  controls.append(hint, again);

  let gyroButton = null;
  if (typeof DeviceOrientationEvent !== 'undefined') {
    gyroButton = element('button', 'maze-gyro', 'Usar inclinación del móvil');
    gyroButton.type = 'button';
    gyroButton.setAttribute('aria-pressed', 'false');
    controls.append(gyroButton);
  }

  const status = element('p', 'maze-status');
  status.setAttribute('role', 'status');

  root.append(bar, stage, controls, status);

  const ctx = canvas.getContext('2d');

  // Estado de la partida.
  let levelIndex = 0;
  let maze = null;
  let ball = null;
  let phase = 'play'; // 'play' | 'drop' | 'done'
  let dropLeft = 0;
  let elapsedMs = 0;
  let started = false; // el reloj arranca con la primera inclinación
  let impactCooldown = 0;
  let shakeLeft = 0;
  let timerRefresh = 0;
  let best = getMazeBest();

  // Entrada.
  const held = new Set();
  let drag = null; // { id, x, y, tx, ty }
  let gyro = null; // { tx, ty, base: {x,y} | null }

  // Medidas del dibujo.
  let cell = 0;
  let dpr = 1;
  let wallCells = []; // [x, y, ...] de cada pared
  let shadowCells = []; // [x, y, ...] del suelo justo bajo una pared
  let dprQuery = null;
  let destroyed = false;

  function showBest() {
    bestText.textContent = best ? `Récord: ${formatTime(best)}` : 'Récord: ninguno';
  }

  function loadLevel(index) {
    levelIndex = index;
    maze = createMaze(LEVELS[index]);
    ball = createBall(maze);
    // Celdas a dibujar como [x, y, x, y, ...]: así el fotograma no parte cadenas.
    wallCells = [];
    shadowCells = [];
    for (const k of maze.walls) {
      const [x, y] = k.split(',').map(Number);
      wallCells.push(x, y);
      if (y + 1 < maze.rows && !maze.walls.has(`${x},${y + 1}`)) shadowCells.push(x, y + 1);
    }
    phase = 'play';
    levelText.textContent = `Nivel ${index + 1} de ${LEVELS.length}`;
    canvas.dataset.level = String(index + 1);
    resize();
  }

  function restart() {
    elapsedMs = 0;
    started = false;
    again.hidden = true;
    hint.hidden = false;
    timeText.textContent = formatTime(0);
    status.textContent = '';
    loadLevel(0);
  }

  function finish() {
    phase = 'done';
    const total = Math.round(elapsedMs);
    const record = !best || total < best;
    if (record) {
      best = total;
      setMazeBest(total);
    }
    showBest();
    timeText.textContent = formatTime(total);
    status.textContent = record
      ? `¡Fuera! Tiempo total: ${formatTime(total)}. Nuevo récord.`
      : `¡Fuera! Tiempo total: ${formatTime(total)}. Récord: ${formatTime(best)}.`;
    sound?.play('bell');
    hint.hidden = true;
    again.hidden = false;
  }

  function currentTilt() {
    if (held.size) {
      let x = 0;
      let y = 0;
      for (const k of held) {
        x += KEYS[k][0];
        y += KEYS[k][1];
      }
      return { x: clamp(x), y: clamp(y) };
    }
    if (drag) return { x: drag.tx, y: drag.ty };
    if (gyro) return { x: gyro.tx, y: gyro.ty };
    return { x: 0, y: 0 };
  }

  function update(dt) {
    if (impactCooldown > 0) impactCooldown -= dt;
    if (shakeLeft > 0) shakeLeft -= dt;
    if (phase === 'done') return;

    const tilt = currentTilt();
    if (!started && (tilt.x || tilt.y)) started = true;
    if (started) elapsedMs += dt * 1000;

    if (phase === 'drop') {
      dropLeft -= dt;
      if (dropLeft <= 0) {
        if (levelIndex + 1 < LEVELS.length) {
          loadLevel(levelIndex + 1);
        } else {
          finish();
        }
      }
    } else {
      const before = ball;
      ball = step(maze, ball, tilt, dt);
      // Lo que no explica la inclinación es un golpe contra una pared.
      const change = Math.hypot(ball.vx - before.vx, ball.vy - before.vy) - Math.hypot(tilt.x, tilt.y) * ACCEL * dt;
      if (change > IMPACT_SPEED && impactCooldown <= 0 && !ball.won) {
        impactCooldown = IMPACT_COOLDOWN_S;
        sound?.play('pop');
        if (change > STRONG_IMPACT && !calm.matches) shakeLeft = SHAKE_S;
      }
      if (ball.won) {
        phase = 'drop';
        dropLeft = DROP_S;
        ball = { ...ball, x: maze.hole.x, y: maze.hole.y, vx: 0, vy: 0 };
        sound?.play('coin');
      }
      canvas.dataset.ballX = ball.x.toFixed(2);
      canvas.dataset.ballY = ball.y.toFixed(2);
    }

    timerRefresh -= dt;
    if (timerRefresh <= 0 && phase !== 'done') {
      timerRefresh = TIMER_REFRESH_S;
      timeText.textContent = formatTime(elapsedMs);
    }
  }

  function draw() {
    if (!cell) return;
    const w = maze.cols * cell;
    const h = maze.rows * cell;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (shakeLeft > 0) {
      const k = shakeLeft / SHAKE_S;
      ctx.translate((Math.random() * 2 - 1) * SHAKE_PX * k, (Math.random() * 2 - 1) * SHAKE_PX * k);
    }

    ctx.fillStyle = MAZE_COLORS.board;
    ctx.fillRect(0, 0, w, h);

    // Agujero.
    ctx.fillStyle = MAZE_COLORS.hole;
    ctx.beginPath();
    ctx.arc(maze.hole.x * cell, maze.hole.y * cell, cell * 0.38, 0, Math.PI * 2);
    ctx.fill();

    // Paredes, con un canto oscuro abajo para dar relieve.
    ctx.fillStyle = MAZE_COLORS.wall;
    for (let i = 0; i < wallCells.length; i += 2) {
      ctx.fillRect(wallCells[i] * cell, wallCells[i + 1] * cell, cell + 0.5, cell + 0.5);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < shadowCells.length; i += 2) {
      ctx.fillRect(shadowCells[i] * cell, shadowCells[i + 1] * cell, cell, cell * 0.1);
    }

    // Bola: encoge al caer por el agujero.
    const scale = phase === 'drop' ? Math.max(0.35, dropLeft / DROP_S) : phase === 'done' ? 0 : 1;
    if (scale > 0) {
      const r = BALL_RADIUS * cell * scale;
      const bx = ball.x * cell;
      const by = ball.y * cell;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.arc(bx + r * 0.25, by + r * 0.3, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MAZE_COLORS.ball;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MAZE_COLORS.shine;
      ctx.beginPath();
      ctx.arc(bx - r * 0.35, by - r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function resize() {
    if (!maze) return;
    const width = stage.clientWidth - FRAME_PX;
    const height = stage.clientHeight - FRAME_PX;
    const next = Math.floor(Math.min(width / maze.cols, height / maze.rows));
    if (next <= 0) return;
    cell = next;
    dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${maze.cols * cell}px`;
    canvas.style.height = `${maze.rows * cell}px`;
    canvas.width = Math.round(maze.cols * cell * dpr);
    canvas.height = Math.round(maze.rows * cell * dpr);
    draw();
  }

  // Bucle.
  let frame = 0;
  let last = null;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = last === null ? 0 : Math.min(MAX_FRAME_S, (now - last) / 1000);
    last = now;
    if (dt > 0) {
      waitGyro(dt);
      update(dt);
    }
    draw();
  }
  function startLoop() {
    if (frame || document.hidden || !maze || destroyed) return; // sin pintar aún (esperando al CSS)
    last = null;
    frame = requestAnimationFrame(tick);
  }
  function stopLoop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  // Oyentes.
  const onKeyDown = (event) => {
    const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!KEYS[k] || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); // ni la página ni el pasillo se desplazan
    held.add(k);
  };
  const onKeyUp = (event) => {
    const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(k);
  };
  const onBlur = () => held.clear();

  const onPointerDown = (event) => {
    if (drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, tx: 0, ty: 0 };
  };
  const onPointerMove = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const full = Math.max(DRAG_MIN_PX, cell * DRAG_FULL_CELLS);
    drag.tx = clamp((event.clientX - drag.x) / full);
    drag.ty = clamp((event.clientY - drag.y) / full);
  };
  const onPointerUp = (event) => {
    if (drag && event.pointerId === drag.id) drag = null;
  };

  // Los avisos del giroscopio no pisan el mensaje final de la partida.
  function gyroNotice(text) {
    if (phase !== 'done') status.textContent = text;
  }

  // Ejes del móvil llevados a los de la pantalla, según cómo esté girada.
  const onOrientation = (event) => {
    if (!gyro || event.beta === null || event.gamma === null) return;
    const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360;
    const { beta, gamma } = event;
    const [sx, sy] = {
      0: [gamma, beta],
      90: [beta, -gamma],
      180: [-gamma, -beta],
      270: [-beta, gamma],
    }[angle] ?? [gamma, beta];
    if (!gyro.confirmed) {
      gyro.confirmed = true;
      gyroNotice('Inclinación activada: la postura actual cuenta como plano.');
    }
    gyro.base ??= { x: sx, y: sy }; // la postura al activarlo cuenta como plano
    gyro.tx = clamp((sx - gyro.base.x) / GYRO_FULL_DEG);
    gyro.ty = clamp((sy - gyro.base.y) / GYRO_FULL_DEG);
  };

  function stopGyro() {
    gyro = null;
    window.removeEventListener('deviceorientation', onOrientation);
    gyroButton.setAttribute('aria-pressed', 'false');
    gyroButton.textContent = 'Usar inclinación del móvil';
  }

  // Si tras activarlo no llega ninguna lectura de verdad, el dispositivo no informa de la inclinación.
  function waitGyro(dt) {
    if (!gyro || gyro.confirmed) return;
    gyro.wait -= dt;
    if (gyro.wait > 0) return;
    stopGyro();
    gyroNotice('Este dispositivo no informa de la inclinación.');
  }

  async function toggleGyro() {
    if (gyro) {
      stopGyro();
      gyroNotice('');
      return;
    }
    try {
      // iOS pide permiso, y solo dentro del gesto: va antes de cualquier otro await.
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const answer = await DeviceOrientationEvent.requestPermission();
        if (destroyed) return; // se guardó el juguete mientras se pedía el permiso
        if (answer !== 'granted') {
          gyroNotice('Sin permiso para usar la inclinación del móvil.');
          return;
        }
      }
    } catch {
      if (destroyed) return;
      gyroNotice('Este navegador no deja usar la inclinación del móvil.');
      return;
    }
    gyro = { tx: 0, ty: 0, base: null, confirmed: false, wait: GYRO_WAIT_S };
    window.addEventListener('deviceorientation', onOrientation);
    gyroButton.setAttribute('aria-pressed', 'true');
    gyroButton.textContent = 'Dejar de usar la inclinación';
    gyroNotice('Esperando la inclinación del móvil…');
    canvas.focus({ preventScroll: true });
  }

  const onVisibility = () => {
    if (document.hidden) {
      stopLoop();
      held.clear();
      drag = null;
    } else {
      startLoop();
    }
  };

  const onAgain = () => {
    restart();
    canvas.focus({ preventScroll: true });
  };

  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('lostpointercapture', onPointerUp);
  again.addEventListener('click', onAgain);
  gyroButton?.addEventListener('click', toggleGyro);
  document.addEventListener('visibilitychange', onVisibility);

  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null;
  observer?.observe(stage);
  if (!observer) window.addEventListener('resize', resize);

  // Al cambiar de pantalla o de zoom cambia devicePixelRatio sin que cambie el tamaño del escenario.
  function onDprChange() {
    watchDpr();
    resize();
  }
  function watchDpr() {
    dprQuery?.removeEventListener('change', onDprChange);
    dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener('change', onDprChange);
  }
  watchDpr();

  // Se pinta cuando su CSS ha cargado: así el escenario ya tiene su tamaño al medir el laberinto.
  ready.then(() => {
    if (destroyed) return;
    container.append(root);
    showBest();
    restart();
    startLoop();
    canvas.focus({ preventScroll: true });
  });

  return {
    destroy() {
      destroyed = true;
      stopLoop();
      dprQuery?.removeEventListener('change', onDprChange);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('deviceorientation', onOrientation);
      document.removeEventListener('visibilitychange', onVisibility);
      gyro = null;
      drag = null;
      held.clear();
      root.remove();
    },
  };
}
