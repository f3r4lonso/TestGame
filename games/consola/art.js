// Dibujos de la consola, con los colores del salón.
import { djArt } from '../portal/assets/dj-art.js';

const INK = '#201744';
const CREAM = '#fff1d2';

// Solo de la cabeza al pecho: el resto queda detrás de la consola.
export const djBust = djArt.replace('viewBox="0 0 460 560"', 'viewBox="66 12 300 238"');

export const speaker = `<svg viewBox="0 0 150 150" aria-hidden="true" focusable="false">
<rect x="3" y="3" width="144" height="160" rx="14" fill="#33246b" stroke="${INK}" stroke-width="6"/>
<circle cx="75" cy="34" r="17" fill="${INK}"/><circle cx="75" cy="34" r="8" fill="#7a4fc0"/>
<circle cx="75" cy="102" r="44" fill="${INK}"/>
<g class="cone"><circle cx="75" cy="102" r="35" fill="#7a4fc0"/><circle cx="75" cy="102" r="24" fill="#5a3596"/><circle cx="75" cy="102" r="11" fill="#f7c23c"/></g>
</svg>`;

// Un vinilo con los puntos de estroboscopio de los platos de verdad en el borde.
export function record(color, letter) {
  const dots = Array.from({ length: 48 }, (_, i) => {
    const angle = (i / 48) * Math.PI * 2;
    const x = 150 + Math.cos(angle) * 141;
    const y = 150 + Math.sin(angle) * 141;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4"/>`;
  }).join('');
  const grooves = [122, 112, 102, 92, 82, 72]
    .map((r) => `<circle cx="150" cy="150" r="${r}"/>`)
    .join('');
  return `<svg viewBox="0 0 300 300" aria-hidden="true" focusable="false">
<circle cx="150" cy="150" r="149" fill="#6d6390"/><g fill="${CREAM}">${dots}</g>
<circle cx="150" cy="150" r="133" fill="#17122b"/>
<g fill="none" stroke="#3b3158" stroke-width="2.5">${grooves}</g>
<path d="M150 17a133 133 0 0 1 52 10l-40 98a27 27 0 0 0-12-3z" fill="#2c2347"/>
<path d="M150 283a133 133 0 0 1-52-10l40-98a27 27 0 0 0 12 3z" fill="#2c2347"/>
<path d="M145 17h10v62h-10z" fill="${CREAM}"/>
<circle cx="150" cy="150" r="58" fill="${color}"/>
<path d="M128 104h44l22 22v48l-22 22h-44l-22-22v-48z" fill="none" stroke="${INK}" stroke-width="5"/>
<text x="150" y="141" text-anchor="middle" font-family="Bungee, sans-serif" font-size="30" fill="${INK}">${letter}</text>
<text x="150" y="184" text-anchor="middle" font-family="Bungee, sans-serif" font-size="15" fill="${INK}">GENGIS</text>
<circle cx="150" cy="155" r="0"/><circle cx="150" cy="150" r="5" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
</svg>`;
}
