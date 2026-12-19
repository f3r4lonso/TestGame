// Bola 8 mágica de la caja de objetos perdidos (la de Madame Zulema, que no lo vio venir).
// box.js la importa al sacarla y llama a mount(container, { sound }) → { destroy() }.
// La pregunta es opcional y nunca sale del navegador ni se guarda: ni siquiera se lee.
// Las respuestas y su sorteo no tocan el DOM, para poder probarlos con `node --test`.
import { eightBallArt } from './assets/lost-art.js';

// Copiadas tal cual de docs/design/jefe.md, «Respuestas de la bola 8», en el mismo orden.
export const ANSWERS = [
  'Sí. Y ahora déjame en paz.',
  'Seguro que sí. Lo firmo mañana.',
  'Claro. Hasta yo lo veo venir.',
  'Sí, pero no se lo cuentes a nadie.',
  'Parece que sí. No me hagas mirar más.',
  'Todo apunta a que sí. Yo apunto a la butaca.',
  'Sin duda. Bueno, con una duda pequeñita.',
  'No. Y no insistas, que me canso.',
  'Ni de broma.',
  'Mejor no. Créeme, lo digo por pereza.',
  'Lo veo negro. Y eso que soy optimista.',
  'No. Pregúntame algo más fácil.',
  'Ni hoy ni mañana. Pasado, tampoco.',
  'Pregunta luego. Estoy en mi descanso.',
  'La bola dice que depende. Yo digo que también.',
  'No sé. Agítala tú, que yo no tengo fuerzas.',
  'Vuelve cuando abra la ventanilla. No abre.',
  'Eso es mucho futuro para un martes.',
  'Las aguas están turbias. Como mi café.',
  'Quizás. Tal vez. Puede. Elige la que quieras.',
];

// Sortea una respuesta distinta de la anterior. Con `last` nulo (o desconocido) sortea entre todas.
export function pickAnswer(last, random = Math.random) {
  const pool = ANSWERS.filter((answer) => answer !== last);
  const index = Math.min(Math.floor(random() * pool.length), pool.length - 1);
  return pool[Math.max(0, index)];
}

// Ventana: triángulo con la punta hacia abajo, inscrito en el círculo de radio 44 de `[data-window]`.
const TRI_R = 44;
const TRI_TOP = -TRI_R / 2; // canto superior (y = -22); la punta está en y = 44
const TRI_HALF = (TRI_R * Math.sqrt(3)) / 2; // media anchura del canto superior (≈ 38)
const TEXT_MARGIN = 3; // aire entre el texto y los cantos del triángulo
const CHAR_WIDTH = 0.53; // anchura media de un carácter, en tamaños de letra (sans-serif negrita)
const LINE_HEIGHT = 1.1;
const FONT_SIZES = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6]; // de mayor a menor, se usa el primero en que cabe
const TEXT_BOTTOM = TRI_R - 2 * TEXT_MARGIN; // línea base más baja permitida, ya cerca de la punta

// Anchura útil del triángulo a la altura y.
const widthAt = (y) => Math.max(0, (2 * TRI_HALF * (TRI_R - y)) / (TRI_R - TRI_TOP) - 2 * TEXT_MARGIN);

function wrap(words, size, top) {
  const lines = [];
  let i = 0;
  while (i < words.length) {
    // La línea ocupa de y - size a y: manda la anchura del borde inferior, que es la más estrecha.
    const y = top + lines.length * size * LINE_HEIGHT + size;
    const max = Math.floor(widthAt(y) / (size * CHAR_WIDTH));
    let line = words[i];
    if (line.length > max) return null;
    i++;
    while (i < words.length && line.length + 1 + words[i].length <= max) line += ` ${words[i++]}`;
    lines.push({ y, text: line });
  }
  return lines;
}

// Reparte el texto en líneas centradas en el triángulo. Devuelve { size, lines: [{ y, text }] }.
export function layoutAnswer(text) {
  const words = text.split(/\s+/).filter(Boolean);
  for (const size of FONT_SIZES) {
    // Se prueba a empezar arriba del todo y se centra el bloque en el centroide (y = 0) si sobra sitio.
    const lines = wrap(words, size, TRI_TOP + TEXT_MARGIN);
    if (!lines) continue;
    const height = lines.length * size * LINE_HEIGHT;
    const centered = wrap(words, size, Math.max(TRI_TOP + TEXT_MARGIN, -height / 2 - size * 0.5));
    const final = centered && centered.length === lines.length ? centered : lines;
    if (final.at(-1).y <= TEXT_BOTTOM) return { size, lines: final, fitted: true };
  }
  return { size: FONT_SIZES.at(-1), lines: squeeze(text, FONT_SIZES.at(-1)), fitted: false };
}

// Último recurso (ninguna de las ANSWERS llega aquí): tamaño mínimo, cortando palabras si hace falta y con
// puntos suspensivos si aun así sobra texto. Nunca se sale del triángulo.
function squeeze(text, size) {
  const lines = [];
  let rest = text.trim();
  const capacity = (n) => Math.floor(widthAt(TRI_TOP + TEXT_MARGIN + n * size * LINE_HEIGHT + size) / (size * CHAR_WIDTH));
  while (rest) {
    const y = TRI_TOP + TEXT_MARGIN + lines.length * size * LINE_HEIGHT + size;
    const max = capacity(lines.length);
    if (y > TEXT_BOTTOM || max < 2) break;
    let cut = rest.length;
    if (rest.length > max) {
      cut = rest.lastIndexOf(' ', max);
      if (cut <= 0) cut = max;
    }
    lines.push({ y, text: rest.slice(0, cut).trim() });
    rest = rest.slice(cut).trim();
  }
  if (rest && lines.length) {
    const lastLine = lines.at(-1);
    const max = capacity(lines.length - 1);
    lastLine.text = `${lastLine.text.slice(0, max - 1).trimEnd()}…`;
  }
  return lines;
}

const SHAKE_MS = 900; // lo que dura el meneo antes de que asome la respuesta
const COOLDOWN_MS = 600; // tras contestar, no se vuelve a agitar sola enseguida
const DRAG_SHAKE_PX = 220; // recorrido acumulado arrastrando la bola que cuenta como agitarla
const DRAG_MAX_PX = 22; // lo que se deja mover la bola al arrastrarla
const MOTION_THRESHOLD = 14; // m/s² de aceleración (sin gravedad) para contar como agitar el móvil
const MOTION_GRAVITY_THRESHOLD = 22; // lo mismo cuando solo hay aceleración con gravedad
const SVG_NS = 'http://www.w3.org/2000/svg';
const TRI_FILL = '#2f5bb5';
const TRI_INK = '#fff1d2';

// Se pinta cuando el CSS ha cargado (o ha fallado: sin estilo sigue funcionando, solo feo). Una vez por página.
let cssReady = null;
function stylesheet() {
  cssReady ??= new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./eight-ball.css', import.meta.url).href;
    link.dataset.eightBall = '';
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
  return cssReady;
}

function drawAnswer(windowGroup, answer) {
  const { size, lines } = layoutAnswer(answer);
  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute('class', 'eight-ball__answer');
  const tri = document.createElementNS(SVG_NS, 'polygon');
  tri.setAttribute('points', `${-TRI_HALF},${TRI_TOP} ${TRI_HALF},${TRI_TOP} 0,${TRI_R}`);
  tri.setAttribute('fill', TRI_FILL);
  tri.setAttribute('stroke', '#8fe3ee');
  tri.setAttribute('stroke-width', '1.5');
  tri.setAttribute('stroke-linejoin', 'round');
  const label = document.createElementNS(SVG_NS, 'text');
  label.setAttribute('text-anchor', 'middle');
  label.setAttribute('font-size', String(size));
  label.setAttribute('fill', TRI_INK);
  label.setAttribute('class', 'eight-ball__text');
  for (const line of lines) {
    const span = document.createElementNS(SVG_NS, 'tspan');
    span.setAttribute('x', '0');
    span.setAttribute('y', line.y.toFixed(2));
    span.textContent = line.text;
    label.append(span);
  }
  group.append(tri, label);
  windowGroup.replaceChildren(group);
}

let uid = 0;

export function mount(container, { sound } = {}) {
  const ready = stylesheet();
  let destroyed = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const id = `eight-ball-${++uid}`;
  const play = (name) => sound?.play?.(name);

  const root = document.createElement('div');
  root.className = 'eight-ball';

  const ball = document.createElement('div');
  ball.className = 'eight-ball__ball';
  ball.setAttribute('aria-hidden', 'true');
  ball.innerHTML = eightBallArt; // arte propio y estático, sin texto variable
  const windowGroup = ball.querySelector('[data-window]');

  const field = document.createElement('div');
  field.className = 'eight-ball__field';
  const label = document.createElement('label');
  label.htmlFor = `${id}-q`;
  label.textContent = 'Tu pregunta (opcional)';
  const input = document.createElement('input');
  input.id = `${id}-q`;
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false; // la pregunta no sale del navegador, ni a correctores en la nube
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'sentences');
  input.maxLength = 120;
  input.placeholder = '¿Ganaré la próxima partida?';
  input.className = 'eight-ball__input';
  field.append(label, input);

  const actions = document.createElement('div');
  actions.className = 'eight-ball__actions';
  const shakeBtn = document.createElement('button');
  shakeBtn.type = 'button';
  shakeBtn.className = 'eight-ball__shake';
  shakeBtn.textContent = 'Agitar';
  actions.append(shakeBtn);

  const hint = document.createElement('p');
  hint.className = 'eight-ball__hint';
  hint.setAttribute('aria-live', 'polite'); // cambia si se niega el permiso de movimiento
  hint.textContent = 'También puedes arrastrar la bola para agitarla.';

  const live = document.createElement('p');
  live.className = 'eight-ball__live';
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('role', 'status');

  // La respuesta legible va bajo la bola y es la región viva; la del triángulo es adorno (la bola es aria-hidden).
  root.append(ball, live, field, actions, hint);
  ready.then(() => {
    if (!destroyed) container.append(root);
  });

  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };

  let last = null;
  let busy = false;
  let coolUntil = 0;

  // Nada de `disabled`: Chrome mandaría el foco al body. aria-disabled y `busy`/`coolUntil` bastan.
  const setShakeOff = (off) => {
    if (off) shakeBtn.setAttribute('aria-disabled', 'true');
    else shakeBtn.removeAttribute('aria-disabled');
  };

  function shake() {
    if (busy || performance.now() < coolUntil) return;
    busy = true;
    setShakeOff(true);
    root.setAttribute('aria-busy', 'true');
    live.textContent = '';
    windowGroup.replaceChildren();
    play('squish');
    const reveal = () => {
      ball.classList.remove('is-shaking');
      last = pickAnswer(last);
      drawAnswer(windowGroup, last);
      live.textContent = last;
      play('pop');
      busy = false;
      root.removeAttribute('aria-busy');
      coolUntil = performance.now() + COOLDOWN_MS;
      later(() => setShakeOff(false), COOLDOWN_MS);
    };
    if (calm.matches) {
      reveal();
    } else {
      ball.classList.remove('is-shaking');
      void ball.offsetWidth; // reinicia la animación
      ball.classList.add('is-shaking');
      later(reveal, SHAKE_MS);
    }
  }

  const onKey = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      shake();
    }
  };

  // Arrastrar la bola: se mueve un poco con el puntero y, con recorrido suficiente, cuenta como agitarla.
  let drag = null;
  const onDown = (event) => {
    if (event.button > 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: event.clientX, oy: event.clientY, path: 0, done: false };
    try {
      ball.setPointerCapture(event.pointerId);
    } catch {
      // el puntero ya no existe (se soltó antes de tiempo): se arrastra sin captura
    }
    ball.classList.add('is-dragging');
  };
  const onMove = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.path += Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    drag.x = event.clientX;
    drag.y = event.clientY;
    const dx = Math.max(-DRAG_MAX_PX, Math.min(DRAG_MAX_PX, drag.x - drag.ox));
    const dy = Math.max(-DRAG_MAX_PX, Math.min(DRAG_MAX_PX, drag.y - drag.oy));
    ball.style.translate = `${dx}px ${dy}px`;
    if (!drag.done && drag.path >= DRAG_SHAKE_PX) {
      drag.done = true;
      shake();
    }
  };
  const onUp = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null;
    ball.classList.remove('is-dragging');
    ball.style.translate = '';
  };

  // Agitar el móvil.
  let motionOn = false;
  const onMotion = (event) => {
    const a = event.acceleration;
    if (a && a.x != null) {
      if (Math.hypot(a.x, a.y ?? 0, a.z ?? 0) >= MOTION_THRESHOLD) shake();
      return;
    }
    const g = event.accelerationIncludingGravity;
    if (g && g.x != null && Math.hypot(g.x, g.y ?? 0, g.z ?? 0) >= MOTION_GRAVITY_THRESHOLD) shake();
  };
  const listenMotion = () => {
    if (motionOn) return;
    motionOn = true;
    window.addEventListener('devicemotion', onMotion);
  };

  const Motion = typeof DeviceMotionEvent === 'undefined' ? null : DeviceMotionEvent;
  let motionBtn = null;
  // Como «Agitar»: aria-disabled en vez de disabled, para no perder el foco.
  const motionOff = (why) => {
    motionBtn.setAttribute('aria-disabled', 'true');
    hint.textContent = why;
  };
  const onMotionBtn = async () => {
    if (!motionBtn || motionBtn.getAttribute('aria-disabled') === 'true') return;
    try {
      const state = await Motion.requestPermission();
      if (!motionBtn) return; // destruida mientras se pedía
      if (state === 'granted') {
        listenMotion();
        shakeBtn.focus({ preventScroll: true }); // el botón se va: que el foco no caiga al body
        motionBtn.remove();
        hint.textContent = 'Agita el móvil, arrastra la bola o pulsa «Agitar».';
      } else {
        motionOff('Sin permiso de movimiento (se da en los ajustes del navegador). Pulsa «Agitar» o arrastra la bola.');
      }
    } catch {
      if (motionBtn) motionOff('Este navegador no deja usar el movimiento. Pulsa «Agitar» o arrastra la bola.');
    }
  };
  // Solo en pantallas táctiles: Chrome de escritorio también tiene requestPermission y no tiene qué agitar.
  const handheld = matchMedia('(pointer: coarse)').matches;
  if (Motion && handheld && typeof Motion.requestPermission === 'function') {
    // iOS: el permiso solo se puede pedir desde un gesto.
    motionBtn = document.createElement('button');
    motionBtn.type = 'button';
    motionBtn.className = 'eight-ball__motion';
    motionBtn.textContent = 'Agitar el móvil';
    motionBtn.addEventListener('click', onMotionBtn);
    actions.append(motionBtn);
  } else if (Motion && handheld) {
    listenMotion();
    hint.textContent = 'También puedes agitar el móvil o arrastrar la bola.';
  }

  shakeBtn.addEventListener('click', shake);
  input.addEventListener('keydown', onKey);
  ball.addEventListener('pointerdown', onDown);
  ball.addEventListener('pointermove', onMove);
  ball.addEventListener('pointerup', onUp);
  ball.addEventListener('pointercancel', onUp);
  ball.addEventListener('lostpointercapture', onUp);

  return {
    destroy() {
      destroyed = true;
      ball.removeEventListener('lostpointercapture', onUp);
      for (const t of timers) clearTimeout(t);
      timers.clear();
      if (motionOn) window.removeEventListener('devicemotion', onMotion);
      motionOn = false;
      shakeBtn.removeEventListener('click', shake);
      input.removeEventListener('keydown', onKey);
      ball.removeEventListener('pointerdown', onDown);
      ball.removeEventListener('pointermove', onMove);
      ball.removeEventListener('pointerup', onUp);
      ball.removeEventListener('pointercancel', onUp);
      motionBtn?.removeEventListener('click', onMotionBtn);
      motionBtn = null;
      root.remove();
    },
  };
}
