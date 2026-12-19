// Walkman de la caja de objetos perdidos: el juguete y, si se guarda sonando, su minirreproductor en la barra.
// La caja (box.js) lo importa al sacarlo. La música y el secuenciador están en walkman-music.js.
import { walkmanArt } from './assets/lost-art.js';
import { createDeck } from './walkman-music.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Iconos de la barra, con el trazo de `.push-icon svg`.
const ICONS = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5z"/></svg>',
  tape: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18v14H3z"/><circle cx="8.5" cy="11" r="2"/><circle cx="15.5" cy="11" r="2"/><path d="M7 19l2-4h6l2 4"/></svg>',
};

function stylesheet() {
  const href = new URL('./walkman.css', import.meta.url).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === href)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}

function button(label, className = 'push walkman-key') {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = label;
  return node;
}

function barButton(id, label) {
  const node = document.createElement('button');
  node.type = 'button';
  node.id = id;
  node.className = 'push push-icon walkman-mini';
  node.setAttribute('data-at-desk', ''); // en la entrada sigue a mano, como el sonido
  node.title = label;
  node.setAttribute('aria-label', label);
  return node;
}

export function createWalkman({ sound, controls, onOpen }) {
  stylesheet();
  const deck = createDeck({ getContext: () => sound.context() });
  let mounted = false;

  // ---- El juguete ----
  const root = document.createElement('div');
  root.className = 'walkman';

  const art = document.createElement('div');
  art.className = 'walkman-art';
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = walkmanArt;
  const sideLabel = document.createElementNS(SVG_NS, 'text');
  sideLabel.setAttribute('class', 'walkman-side');
  sideLabel.setAttribute('text-anchor', 'middle');
  sideLabel.setAttribute('dominant-baseline', 'central');
  art.querySelector('[data-tape-side]')?.append(sideLabel);

  const title = document.createElement('p');
  title.className = 'walkman-title';
  title.setAttribute('aria-live', 'polite');

  const keys = document.createElement('div');
  keys.className = 'walkman-keys';
  keys.setAttribute('role', 'group');
  keys.setAttribute('aria-label', 'Mandos del walkman');
  const rewind = button('Rebobinar');
  const playKey = button('Reproducir', 'push walkman-key walkman-play');
  const forward = button('Avanzar');
  const flip = button('Dar la vuelta');
  keys.append(rewind, playKey, forward, flip);
  root.append(art, title, keys);

  // El play enciende el sonido del salón si estaba apagado: es el mismo gesto que crea el contexto.
  function play() {
    if (!sound.isOn()) sound.setOn(true);
    deck.play();
  }

  playKey.addEventListener('click', () => (deck.state().playing ? deck.pause() : play()));
  rewind.addEventListener('click', () => deck.skip(-1));
  forward.addEventListener('click', () => deck.skip(1));
  flip.addEventListener('click', () => deck.flip());

  // ---- Minirreproductor de la barra ----
  const mini = barButton('btn-walkman', 'Walkman: pausar');
  const openButton = barButton('btn-walkman-open', 'Abrir el walkman');
  openButton.setAttribute('aria-haspopup', 'dialog');
  openButton.innerHTML = ICONS.tape;

  mini.addEventListener('click', () => {
    if (deck.state().playing) {
      deck.pause();
      // Los dos botones se van: el foco pasa al del sonido, que siempre está.
      document.getElementById('btn-sound')?.focus({ preventScroll: true });
    } else play();
  });
  openButton.addEventListener('click', () => onOpen(openButton));

  function renderMini({ playing, suspended }) {
    const show = !mounted && (playing || suspended);
    if (!show) {
      mini.remove();
      openButton.remove();
      return;
    }
    const label = playing ? 'Walkman: pausar' : 'Walkman: reanudar';
    if (mini.getAttribute('aria-label') !== label || !mini.firstChild) {
      mini.title = label;
      mini.setAttribute('aria-label', label);
      mini.innerHTML = playing ? ICONS.pause : ICONS.play;
    }
    if (!mini.isConnected) controls.append(mini, openButton);
  }

  function render() {
    const state = deck.state();
    const track = deck.current();
    root.classList.toggle('playing', state.playing);
    playKey.textContent = state.playing ? 'Pausa' : 'Reproducir';
    sideLabel.textContent = state.side;
    const text = `Cara ${state.side}, tema ${state.track + 1}: ${track.title}`;
    if (title.textContent !== text) title.textContent = text;
    renderMini(state);
  }

  deck.onChange(render);

  // Apagar el sonido desde la barra pausa la cinta: no sigue «sonando» en silencio ni vuelve sola.
  sound.onChange((on) => {
    if (on) return;
    const { playing, suspended } = deck.state();
    if (playing || suspended) deck.pause();
  });

  render();

  return {
    mount(container) {
      mounted = true;
      container.append(root);
      render();
    },
    unmount() {
      mounted = false;
      root.remove();
      render();
    },
    // Al entrar en una máquina calla; al volver, reanuda solo si sonaba.
    suspend() {
      deck.suspend();
    },
    restore() {
      deck.restore();
    },
  };
}
