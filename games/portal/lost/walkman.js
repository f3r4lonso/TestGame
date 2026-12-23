// Walkman de la caja de objetos perdidos: el juguete y, si se guarda sonando, su minirreproductor en la barra.
// La caja (box.js) lo importa al sacarlo. La música y el secuenciador están en walkman-music.js.
// box.js debe crear UNA sola instancia con createWalkman y reutilizarla: cada instancia tiene su pletina y se
// suscribe al sonido. Si hay que tirarla, `destroy()` para la cinta, quita el minirreproductor y se da de baja.
import { walkmanArt } from './assets/lost-art.js';
import { createDeck } from './walkman-music.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Iconos de la barra, con el trazo de `.push-icon svg`.
const ICONS = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5z"/></svg>',
  tape: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18v14H3z"/><circle cx="8.5" cy="11" r="2"/><circle cx="15.5" cy="11" r="2"/><path d="M7 19l2-4h6l2 4"/></svg>',
};

// Se pide una vez por página; la promesa resuelve al cargar o al fallar (sin estilo sigue funcionando).
let styled = null;
function stylesheet() {
  styled ??= new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./walkman.css', import.meta.url).href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
  return styled;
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

  const stopTape = () => deck.pause();

  // El play enciende el sonido del salón si estaba apagado: es el mismo gesto que crea el contexto.
  function play() {
    if (!sound.isOn()) sound.setOn(true);
    sound.claimMusic?.(stopTape);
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

  const offDeck = deck.onChange(render);

  // Apagar el sonido desde la barra pausa la cinta: no sigue «sonando» en silencio ni vuelve sola.
  const offSound = sound.onChange((on) => {
    if (on) return;
    const { playing, suspended } = deck.state();
    if (playing || suspended) deck.pause();
  });

  render();

  let mounts = 0; // si se guarda (o se vuelve a sacar) antes de cargar el CSS, gana la última orden
  let destroyed = false;

  return {
    // Pinta cuando walkman.css ya está, para no enseñarlo sin estilo. Devuelve esa espera.
    async mount(container) {
      if (destroyed) return;
      const id = ++mounts;
      mounted = true;
      render(); // el minirreproductor se va ya: el walkman vuelve a estar en la mano
      await stylesheet();
      if (id !== mounts || !mounted || destroyed) return;
      container.append(root);
      render();
    },
    unmount() {
      mounts++;
      mounted = false;
      root.remove();
      if (!destroyed) render();
    },
    // Para la cinta, quita el minirreproductor y se da de baja de la pletina y del sonido.
    destroy() {
      if (destroyed) return;
      destroyed = true;
      mounts++;
      mounted = false;
      offDeck();
      offSound();
      deck.pause();
      root.remove();
      mini.remove();
      openButton.remove();
    },
    // Al entrar en una máquina calla; al volver, reanuda solo si sonaba.
    suspend() {
      if (!destroyed) deck.suspend();
    },
    restore() {
      if (!destroyed) deck.restore();
    },
  };
}
