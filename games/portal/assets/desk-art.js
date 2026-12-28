// Quién atiende la entrada: el jefe, DJ Gengis o Morry, de cintura para arriba (0 -40 500 460).
// Todos llevan las mismas piezas móviles, sin `transform`: `nose` (centrada en 250,180, bajo su botón),
// `lid` (lo que tapa los ojos mientras no hacen caso) y `sleep` (lo que flota hasta que lo hacen).
import { bossArt } from './boss-art.js';
import { djEmblem, djHead } from './dj-art.js';
import { morryCat, morryGlasses, morryHead } from './hacker-art.js';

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

const MORRY_SKIN = '#d59a76';
const MORRY_SHADE = '#b97d5c';
const JACKET = '#2b2c4a';
const JACKET_SHADE = '#1c1d36';
const PHOSPHOR = '#8fe36a';

// Mientras Morry teclea, el código se refleja en sus gafas de sol.
const code = `<clipPath id="morry-desk-glasses"><path d="${morryGlasses}"/></clipPath>
<g clip-path="url(#morry-desk-glasses)"><g data-part="lid"><path d="M130 124h160v60H130z" fill="#143326"/>${line('M154 150h22M154 162h34M228 150h22M228 162h34', PHOSPHOR, 6)}</g></g>
<path d="${morryGlasses}" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`;

const hackerDesk = () =>
  svg(`
<path d="M36 420c-4-92 32-140 122-156h184c90 16 126 64 122 156z" fill="${JACKET}"/>
<path d="M36 420q-2-74 44-122l12 122zM464 420q2-74-44-122l-12 122z" fill="${JACKET_SHADE}"/>
<path d="M198 236h104v52l-52 42-52-42z" fill="${MORRY_SHADE}"/>
${line('M250 320v100', '#77789a', 5)}
<path d="M182 258l-46 18 30 66 84-22zM318 258l46 18-30 66-84-22z" fill="${JACKET}" stroke="${JACKET_SHADE}" stroke-width="6" stroke-linejoin="round"/>
<g transform="translate(8 -13) scale(1.15)">${morryHead({
    nose: (path) => `<g data-part="nose">${path}</g>`,
    over: code,
  })}</g>
<rect x="136" y="336" width="204" height="96" rx="12" fill="#d8c9a3" stroke="${INK}" stroke-width="6"/>
<g transform="rotate(-4 238 380)"><rect x="172" y="360" width="132" height="42" rx="5" fill="${INK}"/><text x="238" y="391" text-anchor="middle" font-family="Bungee, sans-serif" font-size="28" fill="${PHOSPHOR}">MORRY</text></g>
${hand('translate(110 390)', MORRY_SKIN, MORRY_SHADE)}${hand('translate(358 390)', MORRY_SKIN, MORRY_SHADE)}
<g transform="translate(378 27) scale(.95)">${morryCat}</g>
<g data-part="sleep"><g font-family="Bungee, sans-serif" fill="${CREAM}"><text x="388" y="124" font-size="32">01</text><text x="414" y="76" font-size="42">10</text><text x="52" y="96" font-size="36">11</text></g></g>`);

const desks = { boss: () => bossArt({ body: 'counter' }), dj: djDesk, hacker: hackerDesk };

export function deskArt(who) {
  if (!Object.hasOwn(desks, who)) throw new Error(`Nadie atiende con ese nombre: ${who}`);
  return desks[who]();
}
