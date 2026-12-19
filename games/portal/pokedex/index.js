// La Pokédex de Pablo: está en la caja de objetos perdidos y se abre al sacarla. La caja importa este
// módulo solo si POKEDEX_ENABLED y en el momento de sacarla: nada de aquí se descarga antes.
import { createPanel } from './panel.js';

function stylesheet() {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./pokedex.css', import.meta.url).href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve); // sin estilo sigue funcionando, solo feo
    document.head.append(link);
  });
}

// `open(trigger, onClose)` abre el panel encima de lo que haya (la caja sigue abierta debajo).
// Cerrarlo de cualquier forma la guarda en la caja y llama `onClose()`; el foco vuelve a `trigger`.
export async function createPokedex({ sound }) {
  await stylesheet();

  let opener = null;
  let done = null;

  const panel = createPanel({
    onClose() {
      sound?.play('coin');
      const [trigger, callback] = [opener, done];
      opener = null;
      done = null;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      callback?.();
    },
  });

  return {
    open(trigger, onClose) {
      if (panel.isOpen()) return;
      opener = trigger instanceof HTMLElement ? trigger : null;
      done = onClose;
      sound?.play('pop');
      panel.open();
    },
  };
}
