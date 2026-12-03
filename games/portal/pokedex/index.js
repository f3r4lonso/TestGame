// La Pokédex del jefe: asoma de su bolsillo, se saca (toque, arrastre o teclado) y se queda con quien
// la saca. main.js la importa solo si POKEDEX_ENABLED y con la página ya cargada.
// Nada de aquí se descarga antes de sacarla, salvo este módulo y su CSS.
import { getSession, setSession } from '../storage.js';
import { buttonIcon, deviceArt } from './art.js';
import { createPanel } from './panel.js';

const KEY = 'sma_portal_pokedex'; // 'taken' mientras la tiene el visitante
const DRAG_PX = 24; // lo que hay que alejar el puntero del bolsillo para sacarla
const GRAB_MS = 450; // lo que dura el jefe despierto sujetando el aparato
const calm = matchMedia('(prefers-reduced-motion: reduce)');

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

function focusFirst(candidates) {
  for (const node of candidates) {
    if (!node?.isConnected || node.hidden || node.closest('[inert]')) continue;
    node.focus({ preventScroll: true });
    if (document.activeElement === node) return;
  }
}

// Cada jefe tiene un bolsillo (<g data-pocket>) y, encima, un botón de verdad con su zona táctil.
// `onTake({ pocket })` y `onReturn()` dejan que conteste el jefe; `sound.play` suena con pop y coin.
export async function mountPokedex({ pockets, controls, onTake, onReturn, sound }) {
  await stylesheet();

  let taken = getSession(KEY) === 'taken';
  let opener = null;

  const slots = pockets.map((pocket) => {
    const host = pocket.closest('.boss, .hall-boss');
    const svg = pocket.ownerSVGElement;
    const where = pocket.parentElement.transform.baseVal.consolidate().matrix;
    const box = svg.viewBox.baseVal;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dex-pocket';
    button.setAttribute(
      'aria-label',
      host.classList.contains('hall-boss')
        ? 'Sacar la Pokédex del bolsillo del jefe de la butaca'
        : 'Sacar la Pokédex del bolsillo del jefe del mostrador',
    );
    // El aparato asoma por encima de la boca del bolsillo: el botón se centra ahí.
    button.style.left = `${((where.e - box.x) / box.width) * 100}%`;
    button.style.top = `${((where.f - 20 * where.a - box.y) / box.height) * 100}%`;
    host.append(button);
    return { pocket, host, button, scale: 1 / where.a };
  });

  function showDevice(on) {
    for (const slot of slots) {
      slot.pocket.innerHTML = on ? deviceArt(slot.scale) : '';
      slot.button.hidden = !on;
    }
  }

  // El botón de los controles existe solo mientras el visitante tiene la Pokédex.
  const control = document.createElement('button');
  control.type = 'button';
  control.id = 'btn-pokedex';
  control.className = 'push push-icon dex-button';
  control.title = 'Pokédex';
  control.setAttribute('aria-label', 'Pokédex');
  control.setAttribute('aria-haspopup', 'dialog');
  control.setAttribute('data-at-desk', ''); // en la entrada sigue a mano, como el sonido
  control.innerHTML = buttonIcon;
  control.addEventListener('click', () => open(control));

  const panel = createPanel({
    // Cerrarla no la devuelve: sigue en el bolsillo del visitante.
    onKeep() {
      focusFirst([opener, control]);
      opener = null;
    },
    onGiveBack() {
      taken = false;
      setSession(KEY, null);
      control.remove();
      showDevice(true);
      sound.play('coin');
      onReturn();
      // Si salió de un bolsillo, vuelve a él; si no, a un control que siga ahí.
      focusFirst([
        opener?.classList.contains('dex-pocket') ? opener : null,
        document.getElementById('btn-sound'),
      ]);
      opener = null;
    },
  });

  function open(trigger) {
    if (panel.isOpen() || document.querySelector('dialog[open]')) return;
    opener = trigger;
    panel.open();
  }

  function take(slot) {
    if (taken || panel.isOpen() || document.querySelector('dialog[open]')) return;
    taken = true;
    setSession(KEY, 'taken');
    sound.play('pop');
    showDevice(false);
    controls.append(control);
    // Un jefe despierto intenta sujetarla (el dormido solo murmura).
    if (slot.host.classList.contains('awake') && !calm.matches) {
      slot.host.classList.add('dex-grab');
      setTimeout(() => slot.host.classList.remove('dex-grab'), GRAB_MS);
    }
    onTake({ pocket: slot.pocket });
    open(slot.button);
  }

  for (const slot of slots) {
    // El clic cubre el toque, el ratón y el teclado (Enter y espacio). Arrastrar es un extra.
    slot.button.addEventListener('click', () => take(slot));
    slot.button.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const { clientX: x, clientY: y, pointerId } = event;
      const stop = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', stop);
        document.removeEventListener('pointercancel', stop);
      };
      // En `document`: el pasillo captura el puntero al arrastrarlo y los eventos ya no pasan por el botón.
      function move(moved) {
        if (moved.pointerId !== pointerId) return;
        const [dx, dy] = [moved.clientX - x, moved.clientY - y];
        if (Math.hypot(dx, dy) < DRAG_PX) return;
        stop();
        // Un arrastre lateral es del pasillo, no de la Pokédex: sacarla es tirar hacia arriba o abajo.
        if (Math.abs(dx) <= Math.abs(dy)) take(slot);
      }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', stop);
      document.addEventListener('pointercancel', stop);
    });
  }

  showDevice(!taken);
  if (taken) controls.append(control);
}
