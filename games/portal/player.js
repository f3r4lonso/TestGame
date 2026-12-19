// Entrada en una máquina y capa que muestra el juego abierto.
import { cabinetColors } from './assets/cabinet-art.js';
import { ENTER_MS } from './config.js';

const COIN_MS = 360;
const ZOOM_MS = 500;
const OPEN_MS = ENTER_MS - 100; // margen para que el temporizador llegue a tiempo
const EXTERNAL_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-modals allow-popups ' +
  'allow-popups-to-escape-sandbox allow-pointer-lock';

// El botón refleja el estado real, también al salir con Escape.
export function bindFullscreenButton(button, element) {
  button.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      const request = element.requestFullscreen?.();
      if (request) request.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const active = !!document.fullscreenElement;
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? 'Salir de pantalla completa' : 'Pantalla completa';
  });
}

// Cae la ficha, la cámara se acerca a la pantalla y se llama a `done`. Devuelve cómo cancelarlo.
function playEntrance(cabinet, done) {
  const hall = document.getElementById('hall');
  const view = hall.getBoundingClientRect();
  const box = cabinet.getBoundingClientRect();

  // La ranura es la marcada en el panel izquierdo de la puerta de las monedas.
  const slot = cabinet.querySelector('.slot').getBoundingClientRect();
  const slotY = slot.top + slot.height / 2;
  const coin = document.createElement('div');
  coin.className = 'coin';
  coin.style.left = `${slot.left + slot.width / 2}px`;
  coin.style.top = `${slotY}px`;
  coin.style.width = `${box.width * 0.2}px`;
  document.body.append(coin);
  const fall = (y, turn, height = 1) => ({
    transform: `translate(-50%, -50%) translateY(${y}px) scale(${turn}, ${height})`,
  });
  coin.animate(
    [
      { ...fall(-slotY - box.width * 0.2, 1), easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { ...fall(0, 1), offset: 0.6 },
      { ...fall(0, 0.2), offset: 0.85 },
      fall(0, 0.2, 0),
    ],
    { duration: COIN_MS, fill: 'forwards' },
  );

  // Pantalla del mueble: la marcada en su dibujo.
  const glass = cabinet.querySelector('.screen').getBoundingClientRect();
  const screen = {
    x: glass.left + glass.width / 2 - view.left,
    y: glass.top + glass.height / 2 - view.top,
    width: glass.width,
    height: glass.height,
  };
  const scale = Math.max(1.1, Math.min(view.width / screen.width, view.height / screen.height));
  // El punto fijo que deja la pantalla en el centro, sin enseñar lo que hay fuera del pasillo.
  const fixed = (at, size) => Math.max(0, Math.min((scale * at - size / 2) / (scale - 1), size));
  const transformOrigin = `${fixed(screen.x, view.width)}px ${fixed(screen.y, view.height)}px`;
  const zoom = hall.animate(
    [
      { transform: 'scale(1)', transformOrigin },
      { transform: `scale(${scale})`, transformOrigin },
    ],
    {
      delay: OPEN_MS - ZOOM_MS,
      duration: ZOOM_MS,
      easing: 'cubic-bezier(0.6, 0, 0.3, 1)',
      fill: 'forwards',
    },
  );

  function stop() {
    clearTimeout(timer);
    zoom.cancel();
    coin.remove();
  }
  const timer = setTimeout(() => {
    stop();
    done();
  }, OPEN_MS);
  return stop;
}

// Una entrada del historial mientras hay juego, para que Atrás lo cierre.
// Un juego puede añadir las suyas: comparten `history.state` con la nuestra.
function createGameEntry({ isOpen, onBack }) {
  let returning = false; // volver es asíncrono: hasta que acaba no se toca el historial
  let timer = 0;
  const atGame = () => Boolean(history.state?.portalGame);

  function settle() {
    clearTimeout(timer);
    returning = false;
    if (isOpen()) sync(); // se abrió otro juego mientras tanto
  }

  // Deja el historial de acuerdo con lo que se ve.
  function sync() {
    if (returning || isOpen() === atGame()) return;
    const { navigation } = globalThis;
    if (isOpen()) {
      history.pushState({ portalGame: true, hall: navigation?.currentEntry?.key }, '');
      return;
    }
    returning = true;
    const { hall } = history.state;
    if (hall && navigation?.entries().some((entry) => entry.key === hall)) {
      // Salta de una vez las entradas del juego.
      navigation.traverseTo(hall).committed.then(settle, settle);
    } else {
      // Sin la Navigation API se da un solo paso, que nunca sale del portal. Si el juego añadió
      // entradas, no llega a la del salón: quedan en el historial y Atrás pasa por ellas.
      // Si el paso cae en una entrada del juego ya cerrado, puede no haber `popstate`.
      timer = setTimeout(settle, 500);
      history.back();
    }
  }

  addEventListener('popstate', () => {
    if (returning) settle();
    else if (isOpen() && !atGame()) onBack();
    else sync(); // Adelante, con el juego ya cerrado
  });
  sync(); // recarga con un juego abierto

  return { sync };
}

// `onClose(game)` se llama antes de devolver el foco, para reactivar lo que había debajo.
export function createPlayer({ onClose }) {
  const overlay = document.getElementById('game-overlay');
  const container = document.getElementById('game-container');
  const title = document.getElementById('overlay-title');
  const openTab = document.getElementById('btn-open-tab');
  const back = document.getElementById('btn-back');

  let current = null;
  let lastFocused = null;
  let previousBodyOverflow = '';
  let cancelEntrance = null;

  function open(game, trigger) {
    if (current) return;
    lastFocused = trigger instanceof HTMLElement ? trigger : document.activeElement;
    previousBodyOverflow = document.body.style.overflow;
    current = game;
    entry.sync();

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const immersive = game.immersive && matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (immersive || calm || !lastFocused?.matches('.cabinet')) show(game, immersive);
    else {
      cancelEntrance = playEntrance(lastFocused, () => {
        cancelEntrance = null;
        show(game);
      });
    }
  }

  function show(game, immersive = false) {
    overlay.style.setProperty('--enamel', game.enamel ?? cabinetColors[game.id]);
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    if (immersive) {
      enterImmersive();
    }
    document.body.style.overflow = 'hidden';
    title.textContent = game.title;
    openTab.href = game.path;

    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');
    const notice = document.createElement('span');
    notice.textContent = `Cargando ${game.title}.`;
    const loader = document.createElement('div');
    loader.className = 'overlay-loading';
    loader.setAttribute('role', 'status');
    loader.append(spinner, notice);

    const iframe = document.createElement('iframe');
    iframe.title = game.title;
    iframe.allow = 'fullscreen';
    // Los juegos de otros dominios no pueden mover la pestaña del salón (no hay `allow-top-navigation*`).
    // Los locales van sin sandbox: Ajedrez abre su modo en línea con `target="_top"`.
    if (game.external) iframe.sandbox = EXTERNAL_SANDBOX;
    iframe.src = game.path;
    iframe.addEventListener('load', () => loader.remove(), { once: true });
    container.replaceChildren(loader, iframe);

    back.focus({ preventScroll: true });
  }

  // Móvil: el juego ocupa toda la pantalla, sin la barra superior (queda un «Volver» pequeño),
  // y se pide pantalla completa y apaisado. Ambas peticiones pueden rechazarse sin problema.
  function enterImmersive() {
    overlay.classList.add('immersive');
    overlay.requestFullscreen?.()?.then(
      () => {
        if (document.fullscreenElement === overlay) screen.orientation?.lock?.('landscape')?.catch(() => {});
      },
      () => {},
    );
  }

  function close() {
    if (!current) return;
    overlay.classList.remove('immersive');
    screen.orientation?.unlock?.();
    const game = current;
    current = null;
    cancelEntrance?.();
    cancelEntrance = null;

    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousBodyOverflow;
    container.replaceChildren();

    // La pantalla completa del salón se conserva.
    const exiting = document.fullscreenElement === overlay ? document.exitFullscreen() : null;
    onClose?.(game);
    const trigger = lastFocused;
    lastFocused = null;
    const restoreFocus = () => {
      if (!current && trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
    if (exiting) exiting.then(restoreFocus, restoreFocus);
    else restoreFocus();
    entry.sync();
  }

  const entry = createGameEntry({ isOpen: () => current !== null, onBack: close });

  back.addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    // Mantener Enter abriría y cerraría el juego sin parar.
    if (
      event.key === 'Enter' &&
      event.repeat &&
      event.target.closest('.cabinet, #btn-lost, #btn-walkman-open, #btn-back')
    ) {
      event.preventDefault();
    }
    if (event.key === 'Escape' && current) {
      event.preventDefault();
      close();
    }
  });
  bindFullscreenButton(document.getElementById('btn-overlay-fullscreen'), overlay);

  return { open, close, isOpen: () => current !== null };
}
