// Entrada: atiende al azar el jefe, DJ Gengis o Morry. Apunta el nombre y deja pasar.
import { deskArt } from './assets/desk-art.js';
import { desks } from './desk-lines.js';
import { cleanName, clipName, getName, getSession, setName, splitCharacters } from './storage.js';

const BLANK_NAME = 'Anonimo'; // lo escribe games/scores.js al guardar un récord sin nombre
const DESK_KEY = 'sma_portal_desk'; // con `boss`, `dj` o `hacker` fija quién atiende: para pruebas y capturas
const SQUEEZE_MS = 160;
const REANNOUNCE_MS = 150; // el texto queda vacío este rato para que se vuelva a anunciar

const BELL = `<svg viewBox="0 0 104 74" aria-hidden="true">
<path d="M47 4h10v16H47z" fill="#201744"/><path d="M12 60a40 42 0 0 1 80 0z" fill="#f7c23c"/>
<path d="M68 24q20 12 24 36H76q0-22-8-36z" fill="#d99a1f"/>
<path d="M26 49q4-16 18-20" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
<rect x="3" y="58" width="98" height="15" rx="5" fill="#201744"/></svg>`;

const turn = (lines, count) => lines[(count - 1) % lines.length];

function whoIsOnDuty() {
  const all = Object.keys(desks);
  const fixed = getSession(DESK_KEY);
  return all.includes(fixed) ? fixed : all[Math.floor(Math.random() * all.length)];
}

// `onEnter()` se llama al pasar al salón, con el nombre ya guardado.
export function createEntrance(root, { onEnter, sound }) {
  // Se sortea al cargar la página: durante la visita atiende siempre el mismo.
  const who = whoIsOnDuty();
  const lines = desks[who];
  // Plantilla fija: el nombre solo entra con textContent o value.
  root.innerHTML = `
    <div class="scene">
      <h1 class="door-sign">Sorry, <span>my AI did it</span></h1>
      <div class="boss" data-desk="${who}">
        <div class="boss-art" role="img">${deskArt(who)}</div>
        <button class="boss-nose" type="button" aria-label="Apretarle la nariz"></button>
      </div>
      <button class="bell" type="button" aria-label="Tocar el timbre">${BELL}</button>
    </div>
    <div class="counter">
      <div class="talk">
        <p id="boss-says" role="status"></p>
        <form class="name-form" novalidate>
          <label for="visitor-name">Tu nombre</label>
          <input id="visitor-name" type="text" autocomplete="off"
            autocapitalize="words" spellcheck="false" enterkeyhint="done" />
          <button class="push" type="submit">Dar nombre</button>
        </form>
        <button class="push pass" type="button">Entrar al salón</button>
      </div>
    </div>`;

  const find = (selector) => root.querySelector(selector);
  const boss = find('.boss');
  const art = find('.boss-art');
  const says = find('#boss-says');
  const form = find('.name-form');
  const input = find('#visitor-name');
  const pass = find('.pass');

  let awake = false;
  let rings = 0;
  let pokes = 0;
  let given = ''; // nombre dado en esta visita
  let sayTimer = 0;
  let squeezeTimer = 0;

  // La voz de quien atiende es la única región viva: ni el campo ni el botón la repiten.
  function say(line) {
    clearTimeout(sayTimer);
    if (says.textContent !== line) {
      says.textContent = line;
      return;
    }
    // Un lector solo anuncia lo que cambia: el mismo aviso se vacía y vuelve.
    says.textContent = '';
    sayTimer = setTimeout(() => {
      says.textContent = line;
    }, REANNOUNCE_MS);
  }

  function setAwake(on) {
    awake = on;
    boss.classList.toggle('awake', on);
    art.setAttribute('aria-label', on ? lines.here : lines.away);
  }

  function knownName() {
    const name = getName();
    return name === BLANK_NAME && given !== name ? '' : name;
  }

  find('.bell').addEventListener('click', () => {
    sound.play('bell');
    rings++;
    if (awake) {
      say(turn(pass.hidden ? lines.ringAsking : lines.ringDone, rings));
      return;
    }
    sound.play(lines.grunt);
    if (rings === 1) {
      say(lines.firstRing);
      return;
    }
    rings = 0;
    setAwake(true);
    say(lines.ask);
    form.hidden = false;
    input.focus({ preventScroll: true });
  });

  find('.boss-nose').addEventListener('click', () => {
    sound.play('squish');
    boss.classList.add('squeezed');
    clearTimeout(squeezeTimer);
    squeezeTimer = setTimeout(() => boss.classList.remove('squeezed'), SQUEEZE_MS);
    pokes++;
    say(turn(awake ? lines.noseHere : lines.noseAway, pokes));
  });

  // Sin `maxlength`, que cuenta unidades UTF-16 y parte los emojis compuestos: se corta por letras.
  function clip() {
    const clipped = clipName(input.value);
    if (clipped === input.value) return;
    const caret = Math.min(input.selectionStart ?? clipped.length, clipped.length);
    input.value = clipped;
    input.setSelectionRange(caret, caret);
  }
  input.addEventListener('input', (event) => {
    input.removeAttribute('aria-invalid');
    if (!event.isComposing) clip();
  });
  input.addEventListener('compositionend', clip);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = cleanName(input.value);
    if (!name) {
      input.setAttribute('aria-invalid', 'true');
      say(lines.empty);
      sound.play(lines.grunt);
      input.focus();
      return;
    }
    given = setName(name);
    const wrong = splitCharacters(name).reverse().join('');
    say(lines.wrote(name, wrong === name ? null : wrong));
    form.hidden = true;
    pass.hidden = false;
    pass.focus({ preventScroll: true });
  });

  pass.addEventListener('click', () => {
    // Un nombre escrito sin pulsar "Dar nombre" también vale; vacío conserva el anterior.
    if (!form.hidden) given = setName(input.value) || given;
    sound.play('enter');
    onEnter();
  });

  // Mantener Enter no encadena pasos.
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  });

  return {
    // Quien atiende dice otra frase por su voz de siempre (la única región viva del mostrador).
    speak: say,
    // `editing`: se viene del pasillo, para cambiar el nombre o volver a entrar.
    show({ editing = false } = {}) {
      const name = knownName();
      rings = 0;
      input.value = name;
      input.removeAttribute('aria-invalid');
      form.hidden = !editing;
      pass.hidden = !name;
      setAwake(editing || Boolean(name));
      root.classList.remove('open');
      root.inert = false;
      root.hidden = false;
      if (editing) say(name ? lines.edit : lines.ask);
      else say(name ? lines.known(name) : lines.asleep);
      if (editing) input.focus({ preventScroll: true });
      else if (name) pass.focus({ preventScroll: true });
    },
    // La puerta abierta la oculta style.css, al acabar de deslizarse.
    hide() {
      root.inert = true;
      root.classList.add('open');
      root.hidden = false;
    },
  };
}
