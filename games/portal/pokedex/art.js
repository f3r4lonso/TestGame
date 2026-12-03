// Dibujos propios de la Pokédex del jefe. Planos y gruesos, sin marcas ni nada copiado de ningún juego.

const INK = '#201744';
const SHELL = '#e9472f';
const SCREEN = '#8fe3ee';
const MUSTARD = '#f7c23c';
const CREAM = '#fff1d2';

// El aparato dentro de <g data-pocket>: su 0,0 es el centro de la boca del bolsillo y el frente del
// bolsillo tapa lo que queda por debajo de y 0. `scale` compensa el bolsillo de la butaca, que va a 0,8.
export function deviceArt(scale = 1) {
  return `<g transform="rotate(-5) scale(${scale})">
<rect x="-24" y="-44" width="48" height="94" rx="9" fill="${SHELL}" stroke="${INK}" stroke-width="4"/>
<path d="M-17 -36h34" stroke="#f26b54" stroke-width="3" stroke-linecap="round"/>
<rect x="-17" y="-30" width="34" height="30" rx="4" fill="${SCREEN}" stroke="${INK}" stroke-width="3"/>
<path d="M-11 -23h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="-9" cy="16" r="6" fill="${MUSTARD}" stroke="${INK}" stroke-width="3"/>
<circle cx="9" cy="16" r="6" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
</g>`;
}

// Icono del botón de los controles (mismo trazo que los demás: ver `.push-icon svg`).
export const buttonIcon = `<svg viewBox="0 0 24 24" aria-hidden="true">
<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9.5 6.5h5v4.5h-5z"/><path d="M9.5 16h.01M14.5 16h.01"/></svg>`;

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
