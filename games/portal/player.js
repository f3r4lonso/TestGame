// Capa que muestra el juego abierto.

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

  function open(game, trigger) {
    lastFocused = trigger instanceof HTMLElement ? trigger : document.activeElement;
    previousBodyOverflow = document.body.style.overflow;
    current = game;

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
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
    iframe.src = game.path;
    iframe.addEventListener('load', () => loader.remove(), { once: true });
    container.replaceChildren(loader, iframe);

    back.focus({ preventScroll: true });
  }

  function close() {
    if (!current) return;
    const game = current;
    current = null;

    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousBodyOverflow;
    container.replaceChildren();

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }

    onClose?.(game);
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  back.addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current) {
      event.preventDefault();
      close();
    }
  });
  bindFullscreenButton(document.getElementById('btn-overlay-fullscreen'), overlay);

  return { open, close, isOpen: () => current !== null };
}
