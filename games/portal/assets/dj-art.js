// DJ Gengis en su cabina (460 x 560; el borde inferior es el suelo). Escucha con los ojos cerrados.
// Con música, style.css mueve `dj-head` y enciende `dj-led`: esas piezas no llevan `transform`.
const INK = '#201744';
const CREAM = '#fff1d2';
const TOMATO = '#e9472f';
const MUSTARD = '#f7c23c';
const SKIN = '#d9a071';
const SKIN_SHADE = '#bf8357';
const HAIR = '#2a2026';
const SHIRT = '#2c2a36';

const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Octógono de lado a lado, centrado en 0,0.
const octagon = (w, h, c, attrs) =>
  `<path d="M${-w + c} ${-h}H${w - c}L${w} ${-h + c}V${h - c}L${w - c} ${h}H${-w + c}L${-w} ${h - c}V${-h + c}Z" ${attrs}/>`;

const deck = (x) => `
<ellipse cx="${x}" cy="362" rx="72" ry="21" fill="#0f0a24"/>
<ellipse cx="${x}" cy="358" rx="68" ry="19" fill="#17122b"/>
<ellipse cx="${x}" cy="358" rx="50" ry="13" fill="none" stroke="#4b4168" stroke-width="2"/>
<ellipse cx="${x}" cy="358" rx="22" ry="7" fill="${x < 230 ? TOMATO : '#4dc9b8'}"/>
<ellipse cx="${x}" cy="358" rx="4" ry="2" fill="${CREAM}"/>`;

// El bajo, apoyado en la cabina, con su correa estampada.
const bass = `
<g transform="rotate(9 410 300)">
<path d="M402 40h16v300h-16z" fill="#8a5a34"/>
${line('M402 80h16M402 108h16M402 136h16M402 164h16M402 192h16M402 220h16', CREAM, 2)}
<path d="M400 44l-6-40q20-14 32 4l-6 36z" fill="${CREAM}"/>
${line('M396 12h-9M398 26h-9M399 38h-9', INK, 6)}
<path d="M408 52q-64 130-10 320" fill="none" stroke="#e8d9b8" stroke-width="13"/>
<path d="M408 52q-64 130-10 320" fill="none" stroke="${TOMATO}" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>
</g>`;

export const djEmblem = (transform) => `<g transform="${transform}">
${octagon(50, 34, 18, `fill="none" stroke="${CREAM}" stroke-width="5"`)}
${octagon(40, 25, 13, `fill="none" stroke="${CREAM}" stroke-width="2.5"`)}
<text y="13" text-anchor="middle" font-family="Bungee, sans-serif" font-size="35" fill="${CREAM}">G</text>
</g>`;

// En la cabina escucha con los ojos cerrados; en la entrada (desk-art.js) los abre y se le aprieta la nariz.
const closedEyes = line('M162 134q15 12 32 2M238 136q17 10 32-2', INK, 6);
export const djHead = ({
  eyes = closedEyes,
  nose = (path) => path,
} = {}) => `<path d="M142 132c-2-66 32-92 74-92s76 26 74 92c-2 72-26 112-74 112s-72-40-74-112z" fill="${SKIN}"/>
<path d="M142 122c2-52 32-82 74-82s72 30 74 82c-10-32-26-50-74-50s-64 18-74 50z" fill="${SKIN_SHADE}"/>
<path d="M142 142c2 72 26 112 74 112s72-40 74-112c-6 22-14 34-26 40-14-14-34-14-48-6-14-8-34-8-48 6-12-6-20-18-26-40z" fill="${HAIR}"/>
<path d="M192 199q24-9 48 0-8 13-24 13t-24-13z" fill="#a4483a"/>
<path d="M174 194q18-22 42-13 24-9 42 13-20-6-42-3-22-3-42 3z" fill="${HAIR}"/>
${nose(`<path d="M207 134q-10 30-8 34 17 10 34 0 2-4-8-34z" fill="${SKIN_SHADE}"/>`)}
${eyes}
${line('M158 113q18-13 38-4M236 109q20-9 38 4', HAIR, 10)}
<path d="M134 134C122 12 310 12 298 134" fill="none" stroke="${INK}" stroke-width="13"/>
<path d="M134 134C122 12 310 12 298 134" fill="none" stroke="#5a3596" stroke-width="5"/>
<rect x="112" y="108" width="36" height="66" rx="17" fill="${MUSTARD}"/><rect x="138" y="112" width="13" height="58" rx="6" fill="${INK}"/>
<rect x="284" y="108" width="36" height="66" rx="17" fill="${MUSTARD}"/><rect x="281" y="112" width="13" height="58" rx="6" fill="${INK}"/>
<path d="M170 58q-2-34 12-38 2-13 15-10 7-13 19-6 11-8 20 3 13-4 16 9 14 4 10 42-46-20-92 0z" fill="#d8b765"/>
${line('M190 46l1-22M207 40l1-24M226 40l0-23M243 45l-1-20', '#b08d42', 4)}`;

export const djArt = `<svg viewBox="0 0 460 560" aria-hidden="true" focusable="false">
${bass}
<path d="M120 236Q60 280 46 420h344q-14-140-80-184z" fill="#8f2114"/>
<path d="M132 238q-34 60-40 180h40zM300 238q34 60 40 180h-40z" fill="${TOMATO}"/>
<path d="M108 372c-8-88 12-128 62-142h92c50 14 70 54 62 142z" fill="${SHIRT}"/>
<path d="M176 226q40 40 80 0v18q-40 34-80 0z" fill="${SKIN_SHADE}"/>
${djEmblem('translate(216 304)')}
<path d="M126 232q-10-6-4-18l22-6q10 14 6 30zM306 232q10-6 4-18l-22-6q-10 14-6 30z" fill="${MUSTARD}"/>
<circle cx="138" cy="226" r="6" fill="${INK}"/><circle cx="294" cy="226" r="6" fill="${INK}"/>

<g class="dj-head">
${djHead()}
</g>

<path d="M20 344h420l14 34H6z" fill="#5a3596"/>
${deck(104)}${deck(336)}
<path d="M182 346h72l7 28h-86z" fill="${INK}"/>
${line('M194 364h52', '#6d6390', 4)}<rect x="222" y="357" width="9" height="13" rx="2" fill="${CREAM}"/>
<circle cx="198" cy="353" r="3" fill="${MUSTARD}"/><circle cx="218" cy="353" r="3" fill="${TOMATO}"/><circle cx="238" cy="353" r="3" fill="#4dc9b8"/>

<path d="M116 258q-42 16-44 82l34 12q8-44 34-58z" fill="${SHIRT}"/>
<path d="M72 332q-6 14 6 24l26 3q14-6 8-20l-8-6z" fill="${SKIN}"/>${line('M84 346l-2 10M95 348l-1 10', SKIN_SHADE, 3)}
<path d="M314 258q42 16 44 82l-34 12q-8-44-34-58z" fill="${SHIRT}"/>
<path d="M358 332q6 14-6 24l-26 3q-14-6-8-20l8-6z" fill="${SKIN}"/>${line('M346 346l2 10M335 348l1 10', SKIN_SHADE, 3)}

<path d="M6 378h448v182H6z" fill="#7a4fc0"/><path d="M6 378h448v13H6z" fill="${INK}"/>
<path d="M6 540h448v20H6z" fill="#5a3596"/>
<g transform="translate(230 415)">
${octagon(150, 22, 12, `fill="${INK}" stroke="${MUSTARD}" stroke-width="6"`)}
<text y="10" text-anchor="middle" font-family="Bungee, sans-serif" font-size="27" fill="${CREAM}"><tspan fill="${MUSTARD}">DJ</tspan> GENGIS</text>
</g>
<g class="dj-led" fill="${MUSTARD}"><circle cx="40" cy="420" r="10"/><circle cx="40" cy="512" r="10"/><circle cx="420" cy="466" r="10"/></g>
<g class="dj-led dj-led-b" fill="#4dc9b8"><circle cx="40" cy="466" r="10"/><circle cx="420" cy="420" r="10"/><circle cx="420" cy="512" r="10"/></g>
</svg>`;
