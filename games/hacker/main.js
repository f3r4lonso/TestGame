// El ordenador de Morry: pinta el nivel y la terminal. Las reglas, en levels.js y terminal.js.
import * as config from './config.js';
import {
  createStore,
  ensureRecord,
  hintNumber,
  LEVELS,
  playerName,
  PROGRESS_KEY,
  readProgress,
  resetGame,
  solve,
} from './levels.js';
import { createTerminal, pasteInto, segments } from './terminal.js';

const $ = (id) => document.getElementById(id);
const log = $('log');
const input = $('input');
const form = $('prompt');
const next = $('next');
const win = $('win');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');

for (const [name, value] of Object.entries({
  '--touch-min': `${config.TOUCH_MIN_PX}px`,
  '--line-reveal': `${config.LINE_REVEAL_MS}ms`,
  '--letter-reveal': `${config.KEY_LETTER_MS}ms`,
  '--shake': `${config.SHAKE_PX}px`,
  '--shake-time': `${config.SHAKE_MS}ms`,
  '--flash-time': `${config.FLASH_MS}ms`,
})) {
  document.documentElement.style.setProperty(name, value);
}

const store = createStore(() => globalThis.localStorage);
const terminal = createTerminal({
  store,
  fetch: (...args) => fetch(...args),
  base: config.apiBase(location.hostname),
});

let level = 0; // índice del nivel actual
let asked = 0; // pistas pedidas en este nivel
let round = 0;
let solved = false;
let queue = Promise.resolve();

// ===== Sonido: solo tras una acción de quien juega =====
let audio = null;

function beep(notes) {
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    for (const [type, frequency, delay, duration] of notes) {
      const start = audio.currentTime + delay;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = type;
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + duration);
    }
  } catch {}
}

const BUZZ = [['sawtooth', 110, 0, 0.08]];
const FANFARE = [
  ['triangle', 523, 0, 0.14],
  ['triangle', 659, 0.12, 0.14],
  ['triangle', 784, 0.24, 0.3],
];

// Reinicia una animación CSS aunque ya la llevara puesta.
function replay(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

// ===== Terminal =====
// Deja el cursor al final: lo que se teclee después sigue a lo escrito.
function write(value) {
  input.value = value;
  input.setSelectionRange(value.length, value.length);
}

function pasteButton(text) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'paste';
  button.textContent = text;
  button.addEventListener('click', () => {
    write(pasteInto(input.value, text));
    if (!touch.matches) input.focus();
  });
  return button;
}

function print(lines) {
  lines.forEach(({ text, kind = 'out', paste }, i) => {
    const line = document.createElement('p');
    line.className = kind;
    line.style.animationDelay = `calc(var(--line-reveal) * ${i})`;
    if (paste) line.append(pasteButton(text));
    else if (kind === 'echo') line.textContent = text;
    else {
      for (const part of segments(text)) {
        line.append(part.paste ? pasteButton(part.text) : part.text);
      }
    }
    log.append(line);
  });
  log.scrollTop = log.scrollHeight;
}

// `from` es el número de ronda de cuando se pidió: lo que llegue de una ronda anterior se descarta,
// para que una respuesta atrasada no supere el nivel siguiente.
async function execute(command, from) {
  if (from !== round) return;
  const playing = level;
  print([{ text: `> ${command.trim()}`, kind: 'echo' }]);
  const result = await terminal.run(command, LEVELS[playing].files);
  if (from !== round) return;
  print(result.lines);
  if (result.error) {
    replay(form, 'shake');
    beep(BUZZ);
  }
  const key = solved ? null : solve(playing, result.events, store);
  if (key) succeed(key);
}

// En orden: lo pedido mientras el servidor contesta espera su turno.
function run(command) {
  if (!command.trim()) return;
  const from = round;
  queue = queue.then(() => execute(command, from)).catch((error) => console.error(error));
}

// ===== Niveles =====
function start(index) {
  round += 1;
  level = index;
  asked = 0;
  solved = false;
  const { title, challenge, files } = LEVELS[level];
  $('level-title').textContent = `Nivel ${level + 1} de ${LEVELS.length}: ${title}`;
  $('challenge').textContent = `«${challenge}»`;
  log.replaceChildren();
  win.replaceChildren();
  next.hidden = true;
  input.value = '';
  $('files').replaceChildren(
    ...Object.keys(files).map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `cat ${name}`;
      button.dataset.run = `cat ${name}`;
      return button;
    }),
  );
  print([{ text: 'Escribe ayuda o usa los botones.' }]);
}

// La clave aparece letra a letra; el texto completo está desde el principio.
function spell(key) {
  const code = document.createElement('code');
  [...key].forEach((letter, i) => {
    const span = document.createElement('span');
    span.textContent = letter;
    span.style.animationDelay = `calc(var(--letter-reveal) * ${i})`;
    code.append(span);
  });
  return code;
}

function succeed(key) {
  solved = true;
  store.set(PROGRESS_KEY, String(level + 1));
  beep(FANFARE);
  replay(document.body, 'flash');
  if (level === LEVELS.length - 1) {
    showFinal(key);
    return;
  }
  print([{ text: LEVELS[level].success, kind: 'morry' }]);
  win.replaceChildren('Nivel superado. Clave: ', spell(key));
  next.hidden = false;
  log.scrollTop = log.scrollHeight;
}

// ===== Pantalla final =====
// Lluvia de caracteres detrás de la tarjeta.
function rain(canvas) {
  if (calm.matches) return;
  const CELL = 18;
  const SPEED = 420; // px por segundo
  const width = (canvas.width = canvas.clientWidth);
  const height = (canvas.height = canvas.clientHeight);
  const context = canvas.getContext('2d');
  if (!context) return;
  const drops = Array.from({ length: Math.ceil(width / CELL) }, () => -Math.random() * height);
  let elapsed = 0;
  let last = null;
  function frame(now) {
    const delta = last === null ? 0 : Math.min(now - last, 50);
    last = now;
    elapsed += delta;
    context.clearRect(0, 0, width, height);
    if (elapsed >= config.RAIN_MS) return;
    context.font = `${CELL}px monospace`;
    context.fillStyle = '#8fe06a';
    drops.forEach((y, column) => {
      for (let i = 0; i < 6; i++) {
        context.globalAlpha = 1 - i / 6;
        const char = String.fromCharCode(33 + Math.floor(Math.random() * 90));
        context.fillText(char, column * CELL, y - i * CELL);
      }
      drops[column] += (SPEED * delta) / 1000;
    });
    requestAnimationFrame(frame); // con la pestaña oculta no avanza
  }
  requestAnimationFrame(frame);
}

// Sin clave: se abre con todo superado de antes, y se puede jugar de nuevo.
function showFinal(key) {
  $('desk').hidden = true;
  $('final').hidden = false;
  $('final-name').textContent = `${playerName(store)}, has abierto la caja fuerte del jefe.`;
  $('final-key').textContent = key ? `Clave final: ${key}` : '';
  $('again').hidden = Boolean(key);
  $('final-title').focus({ preventScroll: true });
  if (key) rain($('rain'));
}

// ===== Controles =====
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const command = input.value;
  input.value = '';
  run(command);
});

$('desk').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.dataset.run) run(button.dataset.run);
  else if (button?.dataset.fill !== undefined) {
    write(button.dataset.fill);
    // En táctil el teclado solo se abre si hace falta escribir.
    if (!touch.matches || button.dataset.type !== undefined) input.focus();
  }
});

$('hint').addEventListener('click', () => {
  const number = hintNumber(asked++);
  const { hints } = LEVELS[level];
  print([{ text: `Pista ${number + 1}/${hints.length}: ${hints[number]}`, kind: 'morry' }]);
});

next.addEventListener('click', () => start(level + 1));

$('again').addEventListener('click', () => {
  resetGame(store);
  $('final').hidden = true;
  $('desk').hidden = false;
  start(0);
});

ensureRecord(store);
const progress = readProgress(store);
if (progress >= LEVELS.length) showFinal(null);
else start(progress);
