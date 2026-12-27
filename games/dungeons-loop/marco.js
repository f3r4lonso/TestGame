// Pantallas táctiles: el juego siempre se ve en horizontal, sin pedir que se gire el móvil.
// La página se dibuja dentro de un marco que, con el móvil en vertical, se tumba un cuarto de vuelta.
// Dentro del marco todo es apaisado de verdad (medidas, estilos y toques), y girar el móvil solo
// endereza el marco: la partida sigue. Guion clásico en <head>, para decidir antes de pintar nada.
(() => {
  const inner = window.parent !== window && new URLSearchParams(location.search).has('marco');
  if (inner || !matchMedia('(pointer: coarse)').matches) return;
  // Las pruebas que miran la página por dentro lo apagan; fuera de localhost no se puede
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (local && localStorage.getItem('dungeonsloop.marco') === 'no') return;

  document.documentElement.classList.add('con-marco');
  const url = new URL(location.href);
  url.searchParams.set('marco', '1');
  const frame = document.createElement('iframe');
  frame.id = 'marco';
  frame.title = 'Dungeons Loop';
  frame.allow = 'fullscreen';
  frame.src = url.href;
  Object.defineProperty(window, 'Senda3D', { get: () => frame.contentWindow?.Senda3D });
  document.addEventListener('DOMContentLoaded', () => document.body.replaceChildren(frame));
})();
