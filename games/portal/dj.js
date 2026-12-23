// DJ Gengis en su cabina: al tocarlo pincha un tema y, si ya suena, lo para. Su botón abre la consola.
import { djArt } from './assets/dj-art.js';
import { intros } from './dj-lines.js';
import { createMusic } from './dj-music.js';

const BUBBLE_MS = 3500;
const IDLE = 'Pídele un tema';
const FAILED = 'Ese tema no suena';

// `brain.react(source)` da sus frases. `announce` las lee: la única región viva del pasillo es la del
// jefe. `onTrack(note)` avisa de un tema nuevo, con el texto que hay que leer.
// `onConsole(button)` abre la consola.
export function createDj({ brain, announce, onTrack, onConsole, sound }) {
  const element = document.createElement('div');
  element.className = 'toy hall-dj';
  element.dataset.toy = 'dj';
  element.innerHTML = `
    <button class="hall-dj-body" type="button" aria-pressed="false" aria-label="Música de DJ Gengis">
      ${djArt}<span class="dj-now" aria-hidden="true">${IDLE}</span>
    </button>
    <button class="push hall-dj-console" type="button">Tocar la consola</button>
    <p class="dj-bubble" aria-hidden="true"></p>`;
  const body = element.querySelector('.hall-dj-body');
  const now = element.querySelector('.dj-now');
  const consoleButton = element.querySelector('.hall-dj-console');
  const bubble = element.querySelector('.dj-bubble');
  const introduced = new Set(); // la primera vez presenta el tema; después, dice otra cosa
  let timer = 0;

  function say(line) {
    bubble.textContent = line;
    bubble.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => bubble.classList.remove('show'), BUBBLE_MS);
  }

  const music = createMusic({
    sound,
    onTrack({ id, title }) {
      const line = introduced.has(id) ? brain.react('play') : intros[id];
      introduced.add(id);
      say(line);
      onTrack(`Suena ${title}. DJ Gengis: ${line}`);
    },
    onState({ playing, track, failed }) {
      element.classList.toggle('playing', playing);
      body.setAttribute('aria-pressed', String(playing));
      const text = failed ? FAILED : playing ? track.title : IDLE;
      if (failed && now.textContent !== text) announce(text);
      now.textContent = text;
    },
  });

  body.addEventListener('click', () => {
    if (!music.isPlaying()) {
      music.next();
      sound.play('coin');
      return;
    }
    music.stop();
    sound.play('pop');
    const line = brain.react('stop');
    say(line);
    announce(`DJ Gengis: ${line}`);
  });

  consoleButton.addEventListener('click', () => onConsole(consoleButton));

  // Solo se mueve si se ve.
  new IntersectionObserver(([entry]) => {
    element.classList.toggle('in-view', entry.isIntersecting);
  }).observe(element);

  return { element, suspend: music.suspend, restore: music.restore };
}
