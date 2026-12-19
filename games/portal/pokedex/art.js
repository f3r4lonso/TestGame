// Dibujos propios de la Pokédex de Pablo. Planos y gruesos, sin marcas ni nada copiado de ningún juego.
// El aparato de la caja está en lost/assets/lost-art.js.

const INK = '#201744';
const CREAM = '#fff1d2';

// Lo que sale cuando una imagen no llega: un bicho cualquiera, de tinta. Nunca es un personaje.
export function silhouette(label) {
  const node = document.createElement('span');
  node.className = 'dex-silhouette';
  if (label) {
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', label);
  } else {
    node.setAttribute('aria-hidden', 'true');
  }
  node.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
<path d="M24 5c8 0 12 6 12 13 6 2 9 8 6 15-3 8-10 11-18 11S9 41 6 33c-3-7 0-13 6-15 0-7 4-13 12-13z" fill="${INK}"/>
<circle cx="18" cy="23" r="3" fill="${CREAM}"/><circle cx="30" cy="23" r="3" fill="${CREAM}"/>
<path d="M19 31q5 4 10 0" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  return node;
}
