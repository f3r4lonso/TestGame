// El jefe en su butaca del pasillo: duerme, se despierta al tocarlo y gruñe con sus quejas.
import { bossArt } from './assets/boss-art.js';

const BUBBLE_MS = 3000; // lo que dura el bocadillo
const SLEEP_MS = 6000; // sin que lo molesten, vuelve a dormirse
const SQUEEZE_MS = 160;
const REANNOUNCE_MS = 150; // el texto queda vacío este rato para que se vuelva a anunciar
const EDGE_GAP = 8; // lo mínimo que queda entre el bocadillo y el borde del pasillo

const LABELS = {
  asleep: 'Despertar al jefe, que duerme en la butaca',
  awake: 'Tocar al jefe, que está despierto en la butaca',
};

// Molestias que no despiertan a un jefe dormido (sacar y devolver su aparato).
const QUIET = new Set(['pokedex', 'pokedexBack']);

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

// `brain.react(source)` da la frase o null. `hallway.isVisible(id)` dice si el jefe está a la vista.
// `stage` es el pasillo visible: ahí van la región viva y el bocadillo del borde.
export function createBoss({ brain, hallway, sound, stage = document.getElementById('hall') }) {
  // Plantilla fija: las frases entran solo con textContent.
  const element = document.createElement('div');
  element.className = 'hall-boss';
  element.dataset.toy = 'boss';
  element.innerHTML = `
    <button class="hall-boss-body" type="button">${bossArt({ body: 'chair' })}</button>
    <button class="hall-boss-nose" type="button" aria-label="Estrujar la nariz del jefe"></button>
    <p class="boss-bubble" aria-hidden="true"></p>`;
  const body = element.querySelector('.hall-boss-body');
  const nose = element.querySelector('.hall-boss-nose');
  const bubble = element.querySelector('.boss-bubble');

  // Lo único que se anuncia es esta región: los bocadillos se dibujan pero no se leen.
  const live = document.createElement('p');
  live.className = 'speech-live';
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  const edge = document.createElement('p');
  edge.className = 'edge-bubble';
  edge.setAttribute('aria-hidden', 'true');
  stage.append(live, edge);

  let bubbleTimer = 0;
  let sleepTimer = 0;
  let squeezeTimer = 0;
  let sayTimer = 0;
  let liveTimer = 0;

  function setAwake(on) {
    element.classList.toggle('awake', on);
    body.setAttribute('aria-label', on ? LABELS.awake : LABELS.asleep);
  }
  setAwake(false);

  function wake() {
    setAwake(true);
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => setAwake(false), SLEEP_MS);
  }

  // Solo se anuncia lo que cambia: el mismo texto se vacía y vuelve. Se vacía solo a los 3 s.
  function announce(text) {
    clearTimeout(sayTimer);
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      live.textContent = '';
    }, BUBBLE_MS);
    if (live.textContent !== text) {
      live.textContent = text;
      return;
    }
    live.textContent = '';
    sayTimer = setTimeout(() => {
      live.textContent = text;
    }, REANNOUNCE_MS);
  }

  function hush() {
    bubble.classList.remove('show');
    edge.classList.remove('show');
    clearTimeout(sayTimer);
    clearTimeout(liveTimer);
    live.textContent = '';
  }

  // Mantiene el bocadillo dentro del pasillo y su rabito apuntando a la cabeza.
  function place() {
    bubble.style.setProperty('--nudge', '0px');
    const view = stage.getBoundingClientRect();
    const seat = element.getBoundingClientRect();
    // Medidas de diseño (sin la escala de la aparición): `show` acaba de ponerse.
    const left = seat.left + bubble.offsetLeft;
    const width = bubble.offsetWidth;
    let nudge = 0;
    if (left + width > view.right - EDGE_GAP) nudge = view.right - EDGE_GAP - (left + width);
    if (left + nudge < view.left + EDGE_GAP) nudge = view.left + EDGE_GAP - left;
    bubble.style.setProperty('--nudge', `${nudge}px`);
    const tail = seat.left + seat.width / 2 - (left + nudge) - 8;
    bubble.style.setProperty('--tail', `${clamp(tail, 14, Math.max(14, width - 34))}px`);
  }

  function say(line, near, note = '') {
    announce(note ? `${note} ${line}` : line);
    const shown = near ? bubble : edge;
    (near ? edge : bubble).classList.remove('show');
    shown.textContent = line;
    shown.classList.add('show');
    if (near) place();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hush, BUBBLE_MS);
  }

  // Tocarlo a él (`poke`) siempre lo despierta y se contesta junto a él, y sacarle el aparato
  // (`pokedex`) también se contesta junto a él, pero sin despertarlo. Las demás molestias
  // lo despiertan solo si está a la vista; si no, la queja sale por el borde.
  // `note` es el texto visible del juguete (la tarjeta del botón «No»): se anuncia siempre, solo
  // o seguido de la queja del jefe, para que quien usa un lector de pantalla lo oiga una vez.
  // El hueco entre bocadillos limita al jefe, no a la nota.
  function disturb(source, note = '') {
    const line = brain.react(source);
    if (!line) {
      // Callado por el hueco: no despierta a un jefe dormido, pero uno despierto sigue
      // contando la molestia para su sueño.
      if (element.classList.contains('awake')) wake();
      if (note) announce(note);
      return;
    }
    const near = source === 'poke' || source === 'pokedex' || hallway.isVisible('boss');
    // Con el aparato, un jefe dormido murmura y sigue dormido; uno despierto sigue contando el rato.
    if (near && (!QUIET.has(source) || element.classList.contains('awake'))) wake();
    say(line, near, note);
  }

  body.addEventListener('click', () => {
    sound.play('grumble');
    disturb('poke');
  });

  nose.addEventListener('click', () => {
    sound.play('squish');
    element.classList.add('squeezed');
    clearTimeout(squeezeTimer);
    squeezeTimer = setTimeout(() => element.classList.remove('squeezed'), SQUEEZE_MS);
    disturb('poke');
  });

  // Respira solo si se ve: fuera de la vista no hay nada que animar.
  new IntersectionObserver(([entry]) => {
    element.classList.toggle('in-view', entry.isIntersecting);
  }).observe(element);

  return { element, disturb };
}
