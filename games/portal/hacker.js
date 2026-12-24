// Morry en su rincón: al tocarlo presume y su botón abre su ordenador (games/hacker/).
import { hackerArt } from './assets/hacker-art.js';

const BUBBLE_MS = 3000;
const PROGRESS_KEY = 'sma_hack_progress'; // lo escribe games/hacker/

function hasProgress() {
  try {
    return /^[1-5]$/.test(localStorage.getItem(PROGRESS_KEY) ?? '');
  } catch {
    return false;
  }
}

// `brain.react(source)` da sus frases y `announce` las lee (la región viva es la del jefe).
// `onAccept(button, note)` recibe lo que ha dicho, para anunciarlo junto a la queja del jefe.
export function createHacker({ brain, announce, onAccept, sound }) {
  const element = document.createElement('div');
  element.className = 'toy hall-hacker';
  element.dataset.toy = 'hacker';
  element.innerHTML = `
    <div class="hall-hacker-body" role="button" tabindex="0" aria-label="Hablar con Morry, el hacker">${hackerArt}</div>
    <button class="push hall-hacker-accept" type="button">Aceptar el reto</button>
    <p class="hacker-bubble" aria-hidden="true"></p>`;
  const body = element.querySelector('.hall-hacker-body');
  const accept = element.querySelector('.hall-hacker-accept');
  const bubble = element.querySelector('.hacker-bubble');
  let timer = 0;

  function say(source) {
    const line = brain.react(source);
    bubble.textContent = line;
    bubble.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => bubble.classList.remove('show'), BUBBLE_MS);
    return `Morry: ${line}`;
  }

  function poke() {
    sound.play('pop');
    announce(say('idle'));
  }

  body.addEventListener('click', poke);
  body.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) poke();
  });

  accept.addEventListener('click', () => onAccept(accept, say(hasProgress() ? 'back' : 'accept')));

  // Solo se mueve si se ve.
  new IntersectionObserver(([entry]) => {
    element.classList.toggle('in-view', entry.isIntersecting);
  }).observe(element);

  return { element };
}
