// El jefe: el mismo personaje tras el mostrador (`counter`) y tirado en su butaca (`chair`).
//
// Se dibuja dormido. Para despertarlo, quien lo use pone una clase en el contenedor y este CSS:
//   .awake [data-part='lid'] { transform: translateY(-30px); }  /* párpados arriba */
//   .awake [data-part='sleep'] { visibility: hidden; }          /* sin zetas ni pompa */
// Al quitar la clase vuelve a dormirse. Los 30px son unidades del dibujo: valen en los dos cuerpos.
// La nariz se aplasta con `transform` y `transform-box: fill-box; transform-origin: center`.
//
// <g data-pocket> va vacío. Su 0,0 es el centro de la boca del bolsillo: lo que se dibuje entre
// x -28..28 e y -44..48 cabe, y el frente del bolsillo tapa lo que quede por debajo de y 0.

const INK = '#201744';
const CREAM = '#fff1d2';
const TOMATO = '#e9472f';
const SKIN = '#afbf78';
const SKIN_SHADE = '#98a862';
const SKIN_DARK = '#76834a';
const SHIRT = '#efe6c6';
const SHIRT_SHADE = '#d6c994';

const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Cabeza en un lienzo de 500 x 290. `uid` evita que choquen los ids si los dos jefes conviven.
function head(uid) {
  const eyes = `boss-${uid}-eyes`;
  return `
<path d="M122 140q-52-16-46 24t48 28zM378 140q54-16 48 24t-50 28z" fill="${SKIN_SHADE}"/>
<path d="M112 158q-16-4-18 12M392 158q16-4 18 12" fill="none" stroke="${SKIN_DARK}" stroke-width="6" stroke-linecap="round"/>
${line('M84 168l-14-6M86 176l-15 2M418 168l14-6M416 176l15 2', INK, 3)}
${line('M228 34q-16-26-38-20M250 30q2-30 24-34M270 34q20-18 36-6', INK, 6)}
<path d="M122 150c-8-82 50-120 130-118s136 44 124 126c26 66-30 126-126 126S96 224 122 150z" fill="${SKIN}"/>
<path d="M121 206c-9 56 59 80 129 80s139-24 131-80c-15 40-67 56-131 56s-115-16-129-56z" fill="${SKIN_SHADE}"/>
${line('M196 62q50-12 98 2M210 78q36-8 70 0', SKIN_SHADE, 6)}
<g transform="rotate(-28 334 74)"><rect x="308" y="64" width="54" height="20" rx="10" fill="#f2c79a"/><rect x="326" y="64" width="18" height="20" fill="#d99e6a"/></g>
<clipPath id="${eyes}"><ellipse cx="192" cy="136" rx="36" ry="28"/><ellipse cx="306" cy="128" rx="29" ry="25"/></clipPath>
<path d="M154 150q4 34 40 32t40-32zM274 142q4 29 33 27t31-27z" fill="#8b9a55"/>
<g clip-path="url(#${eyes})">
<path d="M150 100h190v70H150z" fill="#fff3b8"/>
${line('M158 146l14 4M162 156l12-2M226 148l-10 3M328 140l-9 3', TOMATO, 3)}
<circle cx="202" cy="150" r="10" fill="${INK}"/><circle cx="296" cy="139" r="9" fill="${INK}"/>
<g data-part="lid">
<path d="M150 60h84v76a42 28 0 0 1-84 0zM270 60h74v68a37 25 0 0 1-74 0z" fill="#a3b16b"/>
${line('M156 136a36 28 0 0 0 72 0M277 128a29 25 0 0 0 58 0', INK, 12)}
</g>
</g>
<path d="M148 104q46-24 98-2 48-24 98-10" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
${line('M176 92l-6-10M204 88l0-11M284 88l2-11M316 84l6-10', INK, 5)}
<path d="M160 214q92 40 184-10-12 60-86 60t-98-50z" fill="#42152b"/>
<path d="M200 250q52-16 100-6-18 20-46 20-34 0-54-14z" fill="#c9566a"/>
<path d="M186 224l22 6-5 22-15-6zM238 234l22-1 2 14-20 2zM296 224l20-8 1 28-14 2z" fill="#f2d96a"/>
<path d="M328 214q16 34 8 62-10 14-18 0 2-28-6-52z" fill="#bfeaf2"/>
<circle cx="360" cy="196" r="10" fill="#7a5a36"/>
${line('M360 188l6-17M363 190l12-10', INK, 3)}
<path d="M146 226h.1M158 244h.1M176 262h.1M204 274h.1M352 244h.1M300 276h.1M364 226h.1" stroke="${SKIN_DARK}" stroke-width="6" stroke-linecap="round"/>
<g data-part="nose"><ellipse cx="250" cy="180" rx="44" ry="33" fill="#d98a6a"/><path d="M220 166q6-12 20-13" fill="none" stroke="#f0b394" stroke-width="7" stroke-linecap="round"/><ellipse cx="233" cy="196" rx="8" ry="6" fill="#7c3d2b"/><ellipse cx="266" cy="196" rx="8" ry="6" fill="#7c3d2b"/>${line('M233 198l-3 12M266 198l4 12', INK, 3)}<circle cx="277" cy="168" r="7" fill="${TOMATO}"/><circle cx="278" cy="166" r="2.5" fill="${CREAM}"/></g>
<g data-part="sleep" aria-hidden="true"><circle cx="214" cy="222" r="25" fill="#bfeaf2"/><path d="M200 218q2-10 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g font-family="Bungee, sans-serif" fill="${CREAM}"><text x="396" y="104" font-size="32">Z</text><text x="420" y="66" font-size="44">Z</text><text x="450" y="18" font-size="56">Z</text></g></g>`;
}

// El hueco del bolsillo queda detrás de <g data-pocket> y el frente, delante.
function pocket(transform) {
  return `<g transform="${transform}">
<path d="M-38-6q38-8 76 0v20h-76z" fill="${INK}"/>
<g data-pocket></g>
<path d="M-40 2q40 12 80 0l-3 52q-2 8-10 8h-54q-8 0-10-8z" fill="#c9b878"/>
<path d="M-40 2q40 12 80 0l-1 12q-39 12-78 0z" fill="#b3a05c"/>
<path d="M-28 24l2 26h52l2-26" fill="none" stroke="#8f7d42" stroke-width="3" stroke-dasharray="7 6"/>
</g>`;
}

const badge = (transform) =>
  `<g transform="${transform}" aria-hidden="true"><rect x="-44" y="-18" width="88" height="38" rx="5" fill="${INK}"/><rect x="-40" y="-14" width="80" height="30" rx="3" fill="#fff"/><text y="9" text-anchor="middle" font-family="Bungee, sans-serif" font-size="22" fill="${INK}">JEFE</text></g>`;

// Mano apoyada, con los nudillos hacia abajo. 0,0 es el centro de la muñeca.
const hand = (transform) =>
  `<g transform="${transform}"><path d="M-40-20q40-20 80 0l4 38q0 14-11 14t-12-11q0 16-11 16T-1 22q0 15-11 15t-11-15q-1 10-11 10t-11-12z" fill="${SKIN_SHADE}"/>${line('M-21 4l-1 16M0 5l-1 17M20 4l1 16', SKIN_DARK, 4)}</g>`;

function counterBody() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 500 460">
<path d="M130 276C50 284 8 340 14 420h130zM370 276c80 8 122 64 116 144H356z" fill="${SKIN}"/>
<path d="M84 420q-2-44 22-74M416 420q2-44-22-74" fill="none" stroke="${SKIN_DARK}" stroke-width="6" stroke-linecap="round"/>
<path d="M82 420c-8-90 12-130 56-152h224c44 22 64 62 56 152z" fill="${SHIRT}"/>
<path d="M168 260q82 84 164 0z" fill="${SKIN_DARK}"/>
<path d="M162 264q88 92 176 0" fill="none" stroke="${SHIRT_SHADE}" stroke-width="10"/>
${line('M238 296l-5 10M252 298l1 11M266 295l6 10', INK, 3)}
<path d="M96 412q60-22 116-2M404 410q-54-18-96-2" fill="none" stroke="${SHIRT_SHADE}" stroke-width="7" stroke-linecap="round"/>
<path d="M206 354q16-18 34 0 16 2 8 18-12 20-30 10-24-4-12-28z" fill="#d8792f"/><circle cx="254" cy="394" r="8" fill="#d8792f"/><ellipse cx="196" cy="398" rx="20" ry="9" fill="#9fae6b"/>
${badge('translate(160 332) rotate(-9)')}
${pocket('translate(326 342)')}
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
<path d="M106 430c-10 60 16 84 64 84h120c48 0 74-24 64-84-34 50-214 50-248 0z" fill="#33246b"/>
<path d="M134 490h84l-4 66h-72zM242 490h84l-8 66h-72z" fill="${SKIN}"/>
<path d="M130 474h94v38q-48 10-90 2zM330 474h-94v38q48 10 90 2z" fill="#33246b"/>
<path d="M140 526h76l-2 40h-70z" fill="${CREAM}"/><path d="M141 534h74v9h-74z" fill="${TOMATO}"/>
<path d="M244 540h74l-2 26h-70z" fill="#f7c23c"/>
${line('M262 516l-5 8M284 518l1 9M304 515l6 8', INK, 3)}
<path d="M104 600q-4-44 50-44h44q28 0 26 44zM356 600q4-44-50-44h-44q-28 0-26 44z" fill="#7a4fc0"/>
<path d="M104 600q0-12 4-20h114q2 8 2 20zM356 600q0-12-4-20H238q-2 8-2 20z" fill="#5a3596"/>
<path d="M114 420c-16-92-10-156 34-182h164c44 26 50 90 34 182-70 34-162 34-232 0z" fill="${SHIRT}"/>
<path d="M118 408c70 30 154 30 224 0l4 12c-70 34-162 34-232 0z" fill="${SHIRT_SHADE}"/>
<ellipse cx="230" cy="455" rx="9" ry="7" fill="${SKIN_DARK}"/>
${line('M216 468l-5 6M230 470v8M244 468l5 6', INK, 3)}
<path d="M178 214v24q52 46 104 0v-24z" fill="${SKIN_DARK}"/>
<path d="M176 240q54 48 108 0" fill="none" stroke="${SHIRT_SHADE}" stroke-width="8"/>
<path d="M196 330q12-14 26 0 12 2 6 14-10 16-24 8-18-4-8-22z" fill="#d8792f"/><circle cx="232" cy="366" r="6" fill="#d8792f"/><ellipse cx="176" cy="382" rx="18" ry="8" fill="#9fae6b"/>
${badge('translate(166 298) rotate(-9) scale(.8)')}
${pocket('translate(288 312) scale(.8)')}
<path d="M14 570V366q0-34 46-34t46 34v204zM446 570V366q0-34-46-34t-46 34v204z" fill="#c94b38"/>
<path d="M14 570V366q0-10 4-16 8 16 42 16t42-16q4 6 4 16v26q-46 20-92 0zM446 570V366q0-10-4-16-8 16-42 16t-42-16q-4 6-4 16v26q46 20 92 0z" fill="#a8382a"/>
<g transform="rotate(8 402 480)"><path d="M380 458h44v44h-44z" fill="#f7c23c"/><path d="M380 458h44v44h-44z" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="6 5"/></g>
${hand('translate(60 350) scale(.9)')}${hand('translate(400 350) scale(.9)')}
<g transform="translate(50 22) scale(.72)">${head('chair')}</g>
</svg>`;
}

const bodies = { counter: counterBody, chair: chairBody };

export function bossArt({ body }) {
  if (!Object.hasOwn(bodies, body)) throw new Error(`Cuerpo de jefe desconocido: ${body}`);
  return bodies[body]();
}
