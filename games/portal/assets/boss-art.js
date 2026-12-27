// El jefe: un viejo golfo que nunca maduró y arregla las máquinas del salón. Feo, vago y descuidado, sin dar asco. El mismo personaje tras el mostrador (`counter`) y tirado en su butaca (`chair`).
//
// Se dibuja dormido. Para despertarlo, quien lo use pone una clase en el contenedor y este CSS:
//   .awake [data-part='lid'] { transform: translateY(-30px); }  /* párpados arriba */
//   .awake [data-part='sleep'] { visibility: hidden; }          /* sin zetas */
// Al quitar la clase vuelve a dormirse. Los 30px son unidades del dibujo: valen en los dos cuerpos.
// La nariz se aplasta con `transform` y `transform-box: fill-box; transform-origin: center`.
//
// <g data-pocket> va vacío. Su 0,0 es el centro de la boca del bolsillo: lo que se dibuje entre
// x -28..28 e y -44..48 cabe, y el frente del bolsillo tapa lo que quede por debajo de y 0.

const INK = '#201744';
const CREAM = '#fff1d2';
const GOLD = '#f7c23c';
const GOLD_DARK = '#c48a1a';
const SKIN = '#e0a47c';
const SKIN_SHADE = '#c98a62';
const SKIN_DARK = '#9c5f40';
const HAIR = '#aaa6b4';
const HAIR_DARK = '#7d788c';
const SHIRT = '#3f5486';
const SHIRT_SHADE = '#2e3f69';
const TROUSERS = '#4a4458';
const SLIPPER = '#8a5a34';
const OIL = '#2b2430';
const DUST = '#d8c7a4';
const RAG = '#c8452f';

const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Cabeza en un lienzo de 500 x 290. `uid` evita que choquen los ids si los dos jefes conviven.
function head(uid) {
  const eyes = `boss-${uid}-eyes`;
  return `
<path d="M128 70C84 84 78 150 90 214q4 30-10 44 30 8 52-18l14-80zM372 70c44 14 50 80 38 144q-4 30 10 44-30 8-52-18l-14-80z" fill="${HAIR_DARK}"/>
<path d="M124 142q-38-12-34 22t38 34zM376 142q38-12 34 22t-38 34z" fill="${SKIN_SHADE}"/>
<path d="M114 158q-14-2-14 12M386 158q14-2 14 12" fill="none" stroke="${SKIN_DARK}" stroke-width="5" stroke-linecap="round"/>
<path d="M124 146c-6-84 52-124 126-124s132 40 126 124l4 54c2 58-60 82-130 82s-132-24-130-82z" fill="${SKIN}"/>
<path d="M121 196c-6 60 58 86 129 86s135-26 129-86c-8 26-30 40-52 44-40 14-114 14-154 0-22-4-44-18-52-44z" fill="${SKIN_SHADE}"/>
<path d="M122 150C104 60 168 6 262 10c84 2 132 58 116 140-8-34-20-56-40-70-22 4-34-8-42-22-22 14-50 8-64-4-14 22-42 30-66 28-22 16-36 38-44 68z" fill="${HAIR}"/>
${line('M150 76q28-40 82-50M182 74q24-32 66-44M300 32q42 12 58 60M276 28q36 6 56 42', HAIR_DARK, 5)}
<path d="M122 136l22 6 4 60q-4 18-20 14l-8-22zM378 136l-22 6-4 60q4 18 20 14l8-22z" fill="${HAIR}"/>
${line('M194 92q56-10 112 0M208 78q42-7 84 0', SKIN_SHADE, 5)}
<path d="M146 60q22-26 54-30 12 6-4 14-26 10-38 26-14 4-12-10zM286 24q34 2 50 22 2 12-10 6-18-14-38-18-10-6-2-10z" fill="${DUST}" opacity="0.75"/>
<path d="M282 78q20-10 50 0 14 8 0 12-16-2-24 2-22 4-28-4-6-6 2-10z" fill="${OIL}" opacity="0.8"/>
${line('M150 196q14 4 26-2M148 208q16 6 24 0M154 220q8 4 14 0', OIL, 7)}
<path d="M326 184q18-8 28 2 4 12-10 16-6 12-16 6-14-10-2-24z" fill="${OIL}" opacity="0.85"/>
<clipPath id="${eyes}"><ellipse cx="194" cy="138" rx="33" ry="21"/><ellipse cx="306" cy="136" rx="31" ry="20"/></clipPath>
<path d="M158 150q8 32 38 30t36-28zM270 148q6 32 36 32t36-30z" fill="${SKIN_SHADE}"/>
<path d="M160 156q6 32 38 32t36-26q-36 18-74-6zM268 154q6 34 38 34t38-32q-38 22-76-2z" fill="#a8705a"/>
${line('M166 178q28 20 56 2M282 180q26 18 54-4', SKIN_DARK, 4)}
<g clip-path="url(#${eyes})">
<path d="M150 100h196v70H150z" fill="#fff"/>
${line('M164 146l12 3M168 153l9-2M222 150l-9 2M336 146l-11 3M331 152l-8-2', '#d9705f', 2.5)}
<circle cx="199" cy="149" r="10" fill="${INK}"/><circle cx="310" cy="147" r="10" fill="${INK}"/>
<g data-part="lid">
<path d="M150 60h88v88a44 25 0 0 1-88 0zM264 60h84v84a42 25 0 0 1-84 0z" fill="${SKIN_SHADE}"/>
${line('M161 138a33 19 0 0 0 66 0M275 136a31 18 0 0 0 62 0', INK, 7)}${line('M150 151a44 21 0 0 0 88 0M264 148a42 20 0 0 0 84 0', INK, 7)}
</g>
</g>
${line('M150 124q34-28 82-10M270 110q42-18 80 14', HAIR_DARK, 15)}
<path d="M244 122q-16 26-10 44M262 122q12 14 8 34" fill="none" stroke="${SKIN_SHADE}" stroke-width="6" stroke-linecap="round"/>
<path d="M142 226h.1M154 240h.1M150 256h.1M168 252h.1M170 268h.1M186 264h.1M204 272h.1M222 270h.1M238 276h.1M254 270h.1M270 276h.1M286 270h.1M300 271h.1M314 264h.1M330 268h.1M332 252h.1M348 254h.1M344 238h.1M358 228h.1M160 226h.1M342 222h.1" stroke="${HAIR_DARK}" stroke-width="5" stroke-linecap="round"/>
${line('M206 18q-14-20-34-16M238 12q-2-18-16-24M292 16q16-20 34-12M96 190q-18 10-22 30M404 186q20 8 22 30M150 104q-14 10-12 28', HAIR, 5)}
<path d="M178 232q70 34 146-22-6 40-44 50-58 14-102-28z" fill="#4a1a2c"/>
<path d="M206 240q58 14 108-20l-4 16q-44 28-94 14z" fill="#fff"/>
<path d="M284 235l15-8 2 15-14 8z" fill="${GOLD}"/>
${line('M330 204q10-6 8-18', SKIN_DARK, 5)}
${line('M316 232l62 22', '#e8c48a', 6)}
<path d="M250 198c-30-6-66 0-82 26-6 12-12 18-22 20 18 12 40 6 54-6 16-12 34-14 50-12 16-4 36-4 50 6 14 8 34 10 48-4-10 0-16-6-22-14-18-22-48-24-76-16z" fill="${HAIR}"/>
${line('M184 224q18-14 40-14M276 210q22-2 38 10', HAIR_DARK, 4)}
<g data-part="nose"><ellipse cx="250" cy="180" rx="42" ry="32" fill="#cf8058"/><path d="M222 166q6-11 18-13" fill="none" stroke="#e8a682" stroke-width="6" stroke-linecap="round"/><ellipse cx="234" cy="196" rx="8" ry="5" fill="#7c3d2b"/><ellipse cx="267" cy="196" rx="8" ry="5" fill="#7c3d2b"/><path d="M262 160q18 2 22 16-2 8-12 4-14-6-18-14 0-6 8-6z" fill="${OIL}" opacity="0.8"/></g>
<g data-part="sleep" aria-hidden="true"><g font-family="Bungee, sans-serif" fill="${CREAM}"><text x="396" y="104" font-size="32">Z</text><text x="420" y="66" font-size="44">Z</text><text x="450" y="18" font-size="56">Z</text></g></g>`;
}

// El hueco del bolsillo queda detrás de <g data-pocket> y el frente, delante.
function pocket(transform) {
  return `<g transform="${transform}">
<path d="M-38-6q38-8 76 0v20h-76z" fill="${INK}"/>
<g data-pocket></g>
<path d="M-40 2q40 12 80 0l-3 52q-2 8-10 8h-54q-8 0-10-8z" fill="${SHIRT}"/>
<path d="M-40 2q40 12 80 0l-1 12q-39 12-78 0z" fill="${SHIRT_SHADE}"/>
<path d="M-28 24l2 26h52l2-26" fill="none" stroke="${CREAM}" stroke-width="3" stroke-dasharray="7 6"/>
</g>`;
}

// Cadena de oro con su medalla. 0,0 es el punto más bajo.
const chain = (transform) =>
  `<g transform="${transform}">${line('M-54-48Q-34-6 0 0 34-6 54-48', GOLD_DARK, 9)}${line('M-54-48Q-34-6 0 0 34-6 54-48', GOLD, 5)}<circle cy="13" r="14" fill="${GOLD}" stroke="${GOLD_DARK}" stroke-width="4"/></g>`;

// Aceite de motor: un manchurrón, los dedos limpiados en la camisa y polvo. 0,0 es el centro.
const stains = (transform) =>
  `<g transform="${transform}"><path d="M-30-8q2-20 24-16 12-10 24 0 20 0 18 18 8 14-10 18-8 12-22 4-18 8-24-6-14-4-10-18z" fill="${OIL}"/><path d="M-14-10q10-8 20-2" fill="none" stroke="#544a5e" stroke-width="5" stroke-linecap="round"/><path d="M46-14h.1M50 6h.1M-42 16h.1M34 28h.1" stroke="${OIL}" stroke-width="9" stroke-linecap="round"/></g>`;
const wipe = (transform) =>
  `<g transform="${transform}" opacity="0.85">${line('M-20-14q-4 18 2 34M-6-18q-4 22 2 44M8-16q-2 20 2 38M21-10q0 14 2 26', OIL, 9)}</g>`;
const dust = (transform) =>
  `<g transform="${transform}" fill="${DUST}" opacity="0.6"><path d="M-34 0q6-14 22-10 14-8 26 2 18 0 18 10-8 10-24 6-14 8-26 0-16 2-16-8z"/><circle cx="-44" cy="12" r="4"/><circle cx="42" cy="-10" r="5"/><circle cx="36" cy="18" r="3"/></g>`;

// La llave inglesa. 0,0 es por donde la agarra.
const wrench = (transform) =>
  `<g transform="${transform}"><path d="M-9 34V-96h18V34q-9 8-18 0z" fill="#8f9bb0"/><path d="M-9-92C-32-100-34-134-15-147V-121L0-112 15-121V-147C34-134 32-100 9-92z" fill="#b4bfd0"/>${line('M0-80V-20', '#6d7890', 4)}</g>`;

// El trapo, colgado del hombro. 0,0 es lo alto del hombro.
const rag = (transform) =>
  `<g transform="${transform}"><path d="M-26-8q24-14 50 2l8 74-14-6-12 12-14-10-16 8z" fill="${RAG}"/>${line('M-12 4l-3 46M8 4l5 44', '#93301f', 4)}<path d="M-14 34q12-10 24 0 6 14-8 18-18 0-16-18z" fill="${OIL}"/></g>`;

const badge = (transform) =>
  `<g transform="${transform}" aria-hidden="true"><rect x="-44" y="-18" width="88" height="38" rx="5" fill="${INK}"/><rect x="-40" y="-14" width="80" height="30" rx="3" fill="#fff"/><text y="9" text-anchor="middle" font-family="Bungee, sans-serif" font-size="22" fill="${INK}">JEFE</text></g>`;

// Mano apoyada, con los nudillos hacia abajo. 0,0 es el centro de la muñeca.
const hand = (transform) =>
  `<g transform="${transform}"><path d="M-40-20q40-20 80 0l4 38q0 14-11 14t-12-11q0 16-11 16T-1 22q0 15-11 15t-11-15q-1 10-11 10t-11-12z" fill="${SKIN_SHADE}"/><path d="M-45 14l1 6q1 12 11 12t11-10q0 15 11 15t11-15q0 16 11 16t11-16q1 11 12 11t11-14l-1-8q-12 8-22 0-10 8-22 2-12 8-24 0-10 8-21 1z" fill="${OIL}" opacity="0.8"/>${line('M-21 4l-1 16M0 5l-1 17M20 4l1 16', SKIN_DARK, 4)}${line('M-28-14q12 6 22 2', OIL, 6)}</g>`;

function counterBody() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 500 460">
<path d="M130 276C50 284 8 340 14 420h130zM370 276c80 8 122 64 116 144H356z" fill="${SKIN}"/>
<path d="M84 420q-2-44 22-74M416 420q2-44-22-74" fill="none" stroke="${SKIN_DARK}" stroke-width="6" stroke-linecap="round"/>
<path d="M82 420c-8-90 12-130 56-152h224c44 22 64 62 56 152z" fill="${SHIRT}"/>
<path d="M182 256h136l-68 126z" fill="${SKIN}"/><path d="M184 256q66 72 132 0z" fill="${SKIN_DARK}"/>
${chain('translate(250 326)')}
<path d="M176 252l-44 18 38 66 80 52zM324 252l44 18-38 66-80 52z" fill="${SHIRT_SHADE}"/>
${line('M250 386v34', SHIRT_SHADE, 6)}
${stains('translate(206 392) scale(.85)')}${wipe('translate(296 392)')}${dust('translate(388 296)')}
${rag('translate(134 276) rotate(10)')}
${badge('translate(140 368) rotate(-6)')}
${pocket('translate(352 356) scale(.94)')}
${wrench('translate(446 384) rotate(9)')}
${hand('translate(58 382)')}${hand('translate(442 382)')}
${head('counter')}
</svg>`;
}

function chairBody() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 600">
<path d="M60 560h44v40H70zM356 560h44l-10 40h-34z" fill="${INK}"/>
<path d="M54 470V170q0-74 74-74h204q74 0 74 74v300z" fill="#a8382a"/>
<path d="M84 470V182q0-56 56-56h180q56 0 56 56v288z" fill="#c94b38"/>
<path d="M60 430h340v140H60z" fill="#8f2d21"/>
<path d="M86 452h288v44H86z" fill="#c94b38"/>
<path d="M150 238C86 240 48 290 40 338l70 22h40zM310 238c64 2 102 52 110 100l-70 22h-40z" fill="${SKIN}"/>
<path d="M110 440C92 470 150 500 230 500s138-30 120-60l-16-60H126z" fill="${SKIN}"/>
<path d="M106 430c-10 60 16 84 64 84h120c48 0 74-24 64-84-34 50-214 50-248 0z" fill="${TROUSERS}"/>
<path d="M122 474h104l-6 92h-84zM338 474H234l6 92h84z" fill="${TROUSERS}"/>
${line('M134 500l8 62M326 500l-8 62', CREAM, 5)}
<path d="M136 556h84v16h-84zM240 556h84v16h-84z" fill="${CREAM}"/>
<path d="M100 600q-4-38 48-38h40q34 0 32 38zM360 600q4-38-48-38h-40q-34 0-32 38z" fill="${SLIPPER}"/>
<path d="M98 590h122v10H98zM362 590H240v10h122z" fill="${INK}"/>
${line('M126 572q30 12 68 0M334 572q-30 12-68 0', CREAM, 6)}
<path d="M112 440c-20-104-12-176 36-202h164c48 26 56 98 36 202-66 42-170 42-236 0z" fill="${SHIRT}"/>
<path d="M112 426c66 40 170 40 236 0v14c-66 42-170 42-236 0z" fill="${SHIRT_SHADE}"/>
${line('M230 330v138', SHIRT_SHADE, 5)}
<path d="M178 214h104v34l-52 88-52-88z" fill="${SKIN}"/><path d="M178 214v24q52 46 104 0v-24z" fill="${SKIN_DARK}"/>
${chain('translate(230 288) scale(.8)')}
<path d="M174 224l-34 14 30 52 60 48zM286 224l34 14-30 52-60 48z" fill="${SHIRT_SHADE}"/>
${stains('translate(180 392)')}${wipe('translate(282 402)')}${dust('translate(300 254) scale(.8)')}${dust('translate(176 528) scale(.8)')}${dust('translate(290 510) scale(.7)')}
${line('M126 372q20 12 44 10M334 376q-22 14-48 12M262 420q30 4 56-6', SHIRT_SHADE, 5)}
${rag('translate(144 244) scale(.8) rotate(8)')}
${badge('translate(152 326) rotate(-6) scale(.76)')}
${pocket('translate(306 326) scale(.76)')}
<path d="M14 570V366q0-34 46-34t46 34v204zM446 570V366q0-34-46-34t-46 34v204z" fill="#c94b38"/>
<path d="M14 570V366q0-10 4-16 8 16 42 16t42-16q4 6 4 16v26q-46 20-92 0zM446 570V366q0-10-4-16-8 16-42 16t-42-16q-4 6-4 16v26q46 20 92 0z" fill="#a8382a"/>
<g transform="rotate(8 402 480)"><path d="M380 458h44v44h-44z" fill="#f7c23c"/><path d="M380 458h44v44h-44z" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="6 5"/></g>
${wrench('translate(406 352) scale(.9) rotate(10)')}
${hand('translate(60 350) scale(.9)')}${hand('translate(400 350) scale(.9)')}
<g transform="translate(50 22) scale(.72)">${head('chair')}</g>
</svg>`;
}

const bodies = { counter: counterBody, chair: chairBody };

export function bossArt({ body }) {
  if (!Object.hasOwn(bodies, body)) throw new Error(`Cuerpo de jefe desconocido: ${body}`);
  return bodies[body]();
}
