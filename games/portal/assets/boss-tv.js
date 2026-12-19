// Arte del mueble, en un lienzo de 200 × 360. Los dos rótulos son los del botón.
export function bossTv(screenArt) {
  const glass =
    'M35 145Q86 141 137 145Q145 146 147 155Q151 192 147 229Q146 238 137 240' +
    'Q86 244 35 240Q26 239 25 230Q21 192 25 155Q26 146 35 145Z';
  return `
    <defs>
      <clipPath id="boss-tv-glass"><path d="${glass}"/></clipPath>
    </defs>
    <ellipse cx="100" cy="320" rx="88" ry="7" fill="#150e30"/>

    <!-- Mueble bajo con ruedas y la ranura del salón. -->
    <g fill="#201744">
      <path d="M37 298h24v13H37zM139 298h24v13h-24z"/>
      <circle cx="49" cy="313" r="9"/><circle cx="151" cy="313" r="9"/>
    </g>
    <path d="M45 313h8m94 0h8" stroke="#ad8b6c" stroke-width="3" stroke-linecap="round"/>
    <rect x="28" y="270" width="144" height="37" rx="4" fill="#895033" stroke="#201744" stroke-width="4"/>
    <rect x="24" y="268" width="152" height="10" rx="4" fill="#c38754" stroke="#201744" stroke-width="4"/>
    <rect x="41" y="279" width="17" height="23" rx="4" fill="#d8b27d" stroke="#201744" stroke-width="2"/>
    <path class="slot" d="M47 283h5v15h-5z" fill="#201744"/>
    <rect x="72" y="281" width="97" height="24" rx="4" fill="#fff1d2" stroke="#201744" stroke-width="2"/>

    <!-- Antena de varillas y carcasa de madera con el canto a la vista. -->
    <path d="M102 129 75 104m27 25 29-19" fill="none" stroke="#201744" stroke-width="7" stroke-linecap="round"/>
    <path d="M102 129 75 104m27 25 29-19" fill="none" stroke="#d8b27d" stroke-width="3" stroke-linecap="round"/>
    <path d="M90 128q1-9 12-9t12 9" fill="#895033" stroke="#201744" stroke-width="3"/>
    <rect x="10" y="126" width="182" height="146" rx="14" fill="#895033" stroke="#201744" stroke-width="4"/>
    <rect x="10" y="126" width="174" height="146" rx="14" fill="#c38754" stroke="#201744" stroke-width="4"/>
    <path d="M23 136q20-5 48-3m50 0q25 4 48 1M19 249q4-3 10-3m144 16 6-4" fill="none"
      stroke="#895033" stroke-width="2" stroke-linecap="round"/>

    <!-- Cristal curvo. El marcador rectangular se mide para la visibilidad y el zoom. -->
    <path d="${glass}" fill="#201744" stroke="#201744" stroke-width="9"/>
    <g clip-path="url(#boss-tv-glass)">
      <g transform="translate(23 143) scale(.9)">${screenArt}</g>
      <path d="M23 143h44q-16 7-25 16t-16 28Z" fill="#fff1d2" opacity=".23"/>
    </g>
    <path d="${glass}" fill="none" stroke="#201744" stroke-width="2"/>
    <rect class="screen" x="23" y="143" width="126" height="99" fill="none"/>

    <!-- Perillas con muescas, rejilla de altavoz y placa de nombre. -->
    <rect x="154" y="142" width="25" height="100" rx="5" fill="#895033" stroke="#201744" stroke-width="2"/>
    <g fill="#d8b27d" stroke="#201744" stroke-width="3">
      <circle cx="166.5" cy="158" r="9"/><circle cx="166.5" cy="181" r="7"/>
    </g>
    <path d="m166 158 3-4m-3 27-2-2m-5 17h15m-15 6h15m-15 6h15m-15 6h15m-15 6h15m-15 6h15m-15 6h15"
      fill="none" stroke="#201744" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="28" y="245" width="144" height="24" rx="4" fill="#fff1d2" stroke="#201744" stroke-width="2"/>
    <path d="M31.5 257h.5m136 0h.5" stroke="#895033" stroke-width="2" stroke-linecap="round"/>`;
}
