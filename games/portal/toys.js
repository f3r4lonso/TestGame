// Juguetes del pasillo: burbujas, botón prohibido y máquina de latas.
// Cada uno es un grupo con nombre de botones reales. Un arrastre del pasillo nunca los pulsa:
// hallway.js lo corta en captura antes de que llegue el clic.

const BUBBLES = 25;
const REFILL_MS = 350; // la última burbuja se ve reventada antes de rellenar
const HIT_MS = 260;

// Una por lata: tomate, mostaza, turquesa, violeta, naranja y crema.
const CAN_COLORS = ['#e9472f', '#f7c23c', '#4dc9b8', '#9d7bf0', '#d8792f', '#fff1d2'];
const CANS = CAN_COLORS.length;

// Tarjeta del botón «No». Son del cartel, no del jefe (las frases del jefe: boss-lines.js).
const NOTES = [
  'Prohibido tocar.',
  'Te lo ha dicho el cartel.',
  'Que no, de verdad.',
  'Nada ocurre. Nada de nada.',
  'Este botón no hace nada. Ahí lo tienes.',
  'Ya te has pasado de «No».',
  'Sigue sin pasar nada.',
  'Hay quien lo pulsa mil veces. Vas bien.',
  'La tarjeta también pone «No».',
];

const calm = matchMedia('(prefers-reduced-motion: reduce)');

function make(tag, className, attributes = {}) {
  const node = document.createElement(tag);
  node.className = className;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function group(id, className, name) {
  const node = make('div', `toy ${className}`, { role: 'group', 'aria-label': name });
  node.dataset.toy = id;
  return node;
}

function bubbles({ sound }) {
  const toy = group('bubbles', 'toy-bubbles', 'Plástico de burbujas');
  const all = Array.from({ length: BUBBLES }, (_, index) => {
    const bubble = make('button', 'bubble', {
      type: 'button',
      'aria-label': `Burbuja ${index + 1} de ${BUBBLES}`,
      'aria-pressed': 'false',
    });
    bubble.addEventListener('click', () => pop(bubble));
    return bubble;
  });
  toy.append(...all);

  let popped = 0;
  let timer = 0;

  // Una reventada sale del orden de tabulación: con teclado se recorren solo las que quedan.
  function pop(bubble) {
    if (bubble.getAttribute('aria-pressed') === 'true') return;
    bubble.setAttribute('aria-pressed', 'true');
    bubble.tabIndex = -1;
    sound.play('pop');
    if (++popped < BUBBLES) return;
    clearTimeout(timer);
    timer = setTimeout(refill, calm.matches ? 0 : REFILL_MS);
  }

  function refill() {
    popped = 0;
    for (const bubble of all) {
      bubble.setAttribute('aria-pressed', 'false');
      bubble.removeAttribute('tabindex');
    }
  }

  return toy;
}

function forbidden({ onDisturb, sound }) {
  const toy = group('forbidden', 'toy-forbidden', 'Botón prohibido');
  const card = make('p', 'forbidden-card');
  card.textContent = NOTES[0];
  const button = make('button', 'forbidden-button', {
    type: 'button',
    'aria-label': 'No tocar',
  });
  const plate = make('span', 'plate', { 'aria-hidden': 'true' });
  plate.textContent = 'No';
  button.append(plate);
  toy.append(card, button, make('div', 'forbidden-post', { 'aria-hidden': 'true' }));

  let note = 0;
  button.addEventListener('click', () => {
    sound.play('squish');
    note = (note + 1) % NOTES.length;
    card.textContent = NOTES[note];
    onDisturb('forbidden', NOTES[note]); // la tarjeta se anuncia por la región viva del jefe
  });
  return toy;
}

function cans({ onDisturb, sound }) {
  const toy = group('cans', 'toy-cans vend', 'Máquina de latas');
  const windowGlass = make('div', 'vend-window', { 'aria-hidden': 'true' });
  const shelf = CAN_COLORS.map((color) => {
    const can = make('span', 'can');
    can.style.setProperty('--can-color', color);
    return can;
  });
  windowGlass.append(...shelf);
  const hit = make('button', 'push vend-hit', {
    type: 'button',
    'aria-label': 'Golpear la máquina de latas',
  });
  hit.textContent = 'Golpear';
  const tray = make('div', 'vend-tray', { 'aria-hidden': 'true' });
  const dropped = make('span', 'can tray-can');
  tray.append(dropped);
  toy.append(windowGlass, hit, tray);

  let fallen = 0;
  let timer = 0;
  hit.addEventListener('click', () => {
    sound.play('can');
    if (fallen === CANS) {
      // El séptimo golpe las rellena.
      fallen = 0;
      for (const can of shelf) can.classList.remove('gone');
      toy.classList.remove('has-can');
    } else {
      shelf[fallen].classList.add('gone');
      dropped.style.setProperty('--can-color', CAN_COLORS[fallen]);
      toy.classList.add('has-can');
      fallen++;
    }
    // Reinicia el meneo aunque el anterior no haya acabado.
    toy.classList.remove('hit');
    void toy.offsetWidth;
    toy.classList.add('hit');
    clearTimeout(timer);
    timer = setTimeout(() => toy.classList.remove('hit'), HIT_MS);
    onDisturb('cans');
  });
  return toy;
}

const builders = { bubbles, forbidden, cans };

// `onDisturb(source, note)` avisa al jefe cuando el juguete lo molesta (`forbidden` o `cans`).
// `note` es el texto que el juguete acaba de mostrar, para que se anuncie; las burbujas y las latas
// no muestran texto.
export function createToy(id, { onDisturb = () => {}, sound }) {
  if (!Object.hasOwn(builders, id)) throw new Error(`Juguete desconocido: ${id}`);
  return builders[id]({ onDisturb, sound });
}
