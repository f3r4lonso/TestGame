// Quién atiende la entrada: el jefe o DJ Gengis, de cintura para arriba (0 -40 500 460).
// Los dos llevan las mismas piezas móviles, sin `transform`: `nose` (centrada en 250,180, bajo su botón),
// `lid` (lo que tapa los ojos mientras no hacen caso) y `sleep` (lo que flota hasta que lo hacen).
import { bossArt } from './boss-art.js';
import { djEmblem, djHead } from './dj-art.js';

const INK = '#201744';
const CREAM = '#fff1d2';
const MUSTARD = '#f7c23c';
const TOMATO = '#e9472f';

const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 500 460">${content}</svg>`;

// Mano apoyada en el mostrador. 0,0 es el centro de la muñeca.
const hand = (transform, skin, shade) =>
  `<g transform="${transform}"><path d="M-36-20q36-18 72 0l4 36q0 13-10 13t-11-10q0 15-10 15T-1 20q0 14-10 14T-21 20q-1 9-10 9t-10-11z" fill="${skin}"/>${line('M-19 4l-1 14M0 5l-1 15M18 4l1 14', shade, 4)}</g>`;

const DJ_SKIN = '#d9a071';
const DJ_SHADE = '#bf8357';

const note = (x, y, size) =>
  `<path d="M${x} ${y}v${-size}l${size * 0.6} ${size * 0.25}v${size * 0.3}l${-size * 0.45} ${-size * 0.18}V${y}z" fill="${CREAM}"/><ellipse cx="${x - size * 0.12}" cy="${y}" rx="${size * 0.26}" ry="${size * 0.2}" fill="${CREAM}"/>`;

const djDesk = () =>
  svg(`
<circle cx="424" cy="322" r="66" fill="#17122b"/><circle cx="424" cy="322" r="50" fill="none" stroke="#4b4168" stroke-width="3"/><circle cx="424" cy="322" r="37" fill="none" stroke="#4b4168" stroke-width="3"/><circle cx="424" cy="322" r="22" fill="${TOMATO}"/><circle cx="424" cy="322" r="5" fill="${CREAM}"/>
<path d="M36 420c-4-84 30-134 108-150h212c78 16 112 66 108 150z" fill="#8f2114"/>
<path d="M150 270q-46 70-48 150h70zM350 270q46 70 48 150h-70z" fill="${TOMATO}"/>
<path d="M144 420c-6-74 8-124 46-150h120c38 26 52 76 46 150z" fill="#2c2a36"/>
<path d="M196 262h108v26q-54 46-108 0z" fill="${DJ_SHADE}"/>
<path d="M116 296q-14-8-6-24l32-10q14 18 8 40zM384 296q14-8 6-24l-32-10q-14 18-8 40z" fill="${MUSTARD}"/>
<circle cx="130" cy="282" r="7" fill="${INK}"/><circle cx="370" cy="282" r="7" fill="${INK}"/>
${djEmblem('translate(250 368)')}
${hand('translate(66 386)', DJ_SKIN, DJ_SHADE)}${hand('translate(434 386)', DJ_SKIN, DJ_SHADE)}
<g transform="translate(-20 -10) scale(1.25)">${djHead({
    eyes: `<path d="M158 132q20-14 40 0-4 17-20 17t-20-17zM234 134q20-14 40 0-4 17-20 17t-20-17z" fill="#fff"/>
<circle cx="180" cy="137" r="7" fill="${INK}"/><circle cx="252" cy="139" r="7" fill="${INK}"/>
<g data-part="lid"><path d="M156 118h44v16q-4 17-22 17t-22-17zM232 120h44v16q-4 17-22 17t-22-17z" fill="${DJ_SKIN}"/>${line('M160 137q17 13 36 1M236 139q18 11 36-1', INK, 6)}</g>
<path d="M150 88h54v29q-28-5-54 9zM228 86h54v38q-22-13-54-7z" fill="${DJ_SHADE}"/>`,
    nose: (path) => `<g data-part="nose">${path}</g>`,
  })}</g>
<g data-part="sleep">${note(410, 90, 40)}${note(452, 30, 54)}${note(76, 70, 44)}</g>`);

const desks = { boss: () => bossArt({ body: 'counter' }), dj: djDesk };

export function deskArt(who) {
  if (!Object.hasOwn(desks, who)) throw new Error(`Nadie atiende con ese nombre: ${who}`);
  return desks[who]();
}
