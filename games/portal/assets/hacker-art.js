// Morry, el friki pseudohacker del salón (460 x 560; el borde inferior es el suelo). Gorro, gafas de sol y
// perilla, con su gato al lado. La pegatina «ROT 7» es la pista del nivel 3.

const INK = '#201744';
const CREAM = '#fff1d2';
const TOMATO = '#e9472f';
const SUN = '#f7c23c';
const SKIN = '#d59a76';
const SKIN_SHADE = '#b97d5c';
const HAIR = '#3a2a28';
const BEANIE = '#2f7d84';
const BEANIE_DARK = '#215c63';
const JACKET = '#2b2c4a';
const JACKET_SHADE = '#1c1d36';
const PHOSPHOR = '#8fe36a';

const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Cabeza y gato, compartidos con la entrada (desk-art.js). `over` se dibuja encima de los cristales.
export const morryGlasses =
  'M140 134h62q6 0 6 8-2 34-33 34t-35-38q0-4 0-4zM280 134h-62q-6 0-6 8 2 34 33 34t35-38q0-4 0-4z';
export const morryHead = ({
  nose = (path) => path,
  over = '',
} = {}) => `<circle cx="135" cy="152" r="17" fill="${SKIN}"/><circle cx="285" cy="152" r="17" fill="${SKIN}"/>
<circle cx="285" cy="174" r="8" fill="none" stroke="${SUN}" stroke-width="4"/>
<rect x="126" y="146" width="9" height="30" rx="4.5" fill="#fff"/>
<path d="M140 116c0-50 30-70 70-70s70 20 70 70v42c0 52-34 88-70 88s-70-36-70-88z" fill="${SKIN}"/>
<path d="M141 164q3 56 37 74 32 18 64 0 34-18 37-74-8 34-30 40-39-16-78 0-22-6-30-40z" fill="${HAIR}" opacity=".28"/>
<path d="M178 210q14-14 32-9 18-5 32 9-4 8-10 4-22-10-44 0-6 4-10-4zM190 232q20 8 40 0 4 18-20 22-24-4-20-22z" fill="${HAIR}"/>
${line('M190 221q22 7 42-2', '#8f4f45', 5)}
${nose(line('M207 150q-4 26-10 36 13 10 27 0', SKIN_SHADE, 6))}
<path d="M136 126c-8-74 26-108 74-108s82 34 74 108q-74-20-148 0z" fill="${BEANIE}"/>
${line('M158 98q-6-44 26-68M184 94q-4-48 12-72M210 92v-72M236 94q4-48-12-72M262 98q6-44-26-68', BEANIE_DARK, 4)}
<path d="M133 100q77-24 154 0l-1 30q-76-22-152 0z" fill="${BEANIE_DARK}"/>
<path d="${morryGlasses}" fill="#3b3a55" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
${over}${line('M206 138q4-6 8 0M148 146l20-6M224 146l20-6', INK, 6)}${line('M150 148l16-5M226 148l16-5', '#9d9bc0', 4)}`;
export const morryCat = `${line('M46 398q-34-6-28-46', '#fff', 17)}
<path d="M38 414q-8-64 34-68t48 36q6 32-10 32z" fill="#fff"/>
<path d="M82 372q26-6 34 22-18 14-34-22z" fill="${INK}"/>
<path d="M52 320l-4-44 28 22zM116 320l6-44-30 22z" fill="${INK}"/><path d="M56 306l-3-18 12 10zM112 306l4-18-13 10z" fill="#f09ab0"/>
<ellipse cx="84" cy="328" rx="38" ry="33" fill="#fff"/>
<path d="M46 326q0-34 36-31l-4 24q-14 14-32 7zM122 326q0-30-30-31l2 16q12 14 28 15z" fill="${INK}"/>
${line('M62 328q8-6 16 0M92 328q8-6 16 0', SUN, 6)}
<path d="M79 340h11l-5.500 6z" fill="#f09ab0"/>${line('M85 346q-4 8-11 4M85 346q4 8 11 4M62 342l-24-4M62 350l-22 6M108 342l24-4M108 350l22 6', '#8a86a8', 2.5)}
${line('M58 408v4M76 408v4M96 408v4', '#c9cbe0', 5)}`;

export const hackerArt = `<svg viewBox="0 0 460 560" aria-hidden="true" focusable="false">
<path d="M62 420c-6-118 18-170 90-190h116c72 20 96 72 90 190z" fill="${JACKET}"/>
<path d="M62 420q0-80 40-132l4 132zM358 420q0-80-40-132l-4 132z" fill="${JACKET_SHADE}"/>
<path d="M168 196h84v52l-42 34-42-34z" fill="${SKIN_SHADE}"/>
${morryHead()}
<path d="M150 232l-34 14 24 62 66-28zM270 232l34 14-24 62-66-28z" fill="${JACKET}" stroke="${JACKET_SHADE}" stroke-width="5" stroke-linejoin="round"/>
${line('M210 284v130', '#77789a', 4)}<rect x="205" y="290" width="10" height="28" rx="4" fill="#c9cbe0"/>

<rect x="30" y="410" width="400" height="38" fill="#b97a45"/><path d="M42 448h376v126H42z" fill="#6b4229"/>
${line('M64 466v80M396 466v80', '#8a5a35', 9)}
<path d="M120 414l14-36h150l14 36z" fill="#d8c9a3"/>${line('M142 390h132M138 402h142', '#6b6090', 7)}
<ellipse cx="128" cy="402" rx="25" ry="15" fill="${SKIN}"/><ellipse cx="292" cy="402" rx="25" ry="15" fill="${SKIN}"/>

<path d="M326 392h62l10 20h-82z" fill="#a89a70"/>
<rect x="292" y="262" width="156" height="134" rx="16" fill="#d8c9a3" stroke="${INK}" stroke-width="6"/>
<rect x="305" y="274" width="130" height="96" rx="12" fill="#143326" stroke="${INK}" stroke-width="5"/>
${line('M320 296l9 8-9 8M338 312h44M320 330h82M320 348h34', PHOSPHOR, 6)}
<path class="morry-cursor" d="M364 340h13v16h-13z" fill="${PHOSPHOR}"/>
<circle cx="424" cy="383" r="5" fill="${TOMATO}"/>

${morryCat}

<g transform="rotate(-5 374 190)">
<rect x="300" y="156" width="148" height="68" rx="4" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>
<text x="374" y="208" text-anchor="middle" font-family="'Familjen Grotesk', sans-serif" font-weight="700" font-size="48" fill="${INK}">ROT 7</text>
<path d="M352 148h44v16h-44z" fill="${SUN}"/>
</g>
</svg>`;
