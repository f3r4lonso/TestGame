# Salón recreativo (`games/portal/`)

El portal es un salón recreativo: quien entra pasa por un mostrador, da su nombre al jefe y recorre un pasillo de
máquinas. Cada máquina es un juego y entre ellas están DJ Gengis en su cabina y el jefe dormido en su silla. Desde los controles
se abren el plano, con buscador y filtros, y la caja de objetos perdidos (abajo). Este directorio **no lleva
`index.html`** y el servidor no sirve este archivo: la página es `index.html` en la raíz, con `main.js` y `style.css`.

Cada módulo hace una cosa: `entrance` (mostrador y nombre), `hallway` (desplazamiento, arrastre y pantallas encendidas),
`cabinet` y `assets/` (muebles y dibujos SVG), `player` (entrar en una máquina y la capa del juego), `floor-plan`,
`boss` y `boss-brain` (el jefe y sus frases), `dj` y `dj-music` (DJ Gengis y sus temas), `sound`, `storage` y `catalog` (la lista de juegos).
`lost/`, `pokedex/` y `tools/` se explican abajo. Se prueba con `tests/portal/` (unitarias, incluido el presupuesto de 300 KB de la
primera carga) y `tests/portal.spec.mjs` (e2e). Las guías están en `docs/art/style-guide.md` y `docs/design/jefe.md`.

## Navegadores

Mínimo: Safari 16.4, Firefox 121 y Chromium reciente. El diseño usa consultas de contenedor (`@container`), `:has()`,
`color-mix()` y `dvh` dentro de una propiedad personalizada. En navegadores más antiguos la maqueta se descuadra; no hay
alternativa de repuesto.

## La música de DJ Gengis

Un toque en su cabina pincha el siguiente tema y otro lo para. Los temas están en `TRACKS` (`dj-music.js`) y los MP3 en
`music/`, con sus créditos en `music/CREDITS.md`. Para añadir uno: el archivo `music/<id>.mp3`, su entrada en `TRACKS` y
su presentación en `intros` (`dj-lines.js`). Cada tema se descarga al ponerlo. Calla dentro de un juego y nunca suena a la
vez que el walkman (`sound.claimMusic`).

«Tocar la consola» abre `games/consola/`, con su propio README. Al abrirla callan DJ Gengis y el walkman.

## La caja de objetos perdidos

El botón «Objetos perdidos» (`#btn-lost`, también en el mostrador) descarga `lost/box.js` la primera vez que se pulsa:
nada de `lost/` entra en la primera carga. La caja es un `<dialog>` modal con los objetos de `lost/objects.js`, cada uno
con la etiqueta de quien lo perdió, y el jefe comentando desde el borde (fuentes `lost-*` de `boss-lines.js`, que siempre
contestan).

- Juegos: Truco y Solitario ya no tienen máquina en el pasillo (`place: 'lost'` en `catalog.js`); siguen en el plano,
  que los abre directamente, y en la caja, igual que el cubo del gaspacho. Al cerrar el juego se vuelve al salón.
- Juguetes: la bola 8, el laberinto y el walkman son módulos de `lost/` que se descargan al sacarlos y se usan dentro de
  la caja, con «Guardar en la caja» o Escape para volver. El walkman es uno solo para todo el salón: si se guarda sonando,
  sigue con su minirreproductor en los controles y se calla mientras hay un juego abierto.

## La Pokédex de Pablo

`pokedex/` es un módulo aparte que la caja descarga al sacar la Pokédex y se apaga con `POKEDEX_ENABLED` en `config.js`.
Con `false` la caja tiene un objeto menos y no queda rastro de ella. Ya no vive en el bolsillo del jefe: su panel se abre
encima de la caja y, se cierre como se cierre, vuelve a ella.

Derechos: Pokémon es marca de Nintendo, Creatures y GAME FREAK. Es una función de aficionado, no oficial, y el aviso del
pie no concede permiso. Publicarla o no es decisión de quien administra el portal; es la única razón del interruptor.
Los datos se generan con `npm run pokedex:build` (ver `tools/README.md`).

## Juegos externos

Los juegos de otros dominios (Mago Infinito, Bastión de los Seis, Monstruomemo y Corta Frutas) van en un iframe con `sandbox`:
`allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-pointer-lock`,
sin `allow-top-navigation*`, por lo que no pueden mover la pestaña del salón. Los juegos locales no llevan `sandbox`
(Ajedrez abre su modo en línea con `target="_top"`). El enlace «Abrir en pestaña nueva» lleva `noopener noreferrer`.
**Quien administra el portal debe abrir cada juego externo una vez tras este cambio** y comprobar que arranca, guarda y
suena: si alguno necesita otro permiso (descargas, orientación o similar) hay que añadirlo a la lista de `player.js`.

## Límites conocidos

- Atrás (el del navegador o el botón de Android) con el plano, «Nosotros», la caja o la Pokédex abiertos puede salir de la página
  en vez de cerrar el diálogo. Falta comprobarlo en un Chrome de Android real. Con un juego abierto, Atrás cierra el juego.
- Firefox y WebKit no se han probado: solo Chromium.
- El rendimiento en un teléfono real no está medido (solo Chromium sin GPU y con la CPU frenada).
- El sonido real no se ha escuchado en dispositivos, y el primer sonido tras un gesto en iOS tampoco está comprobado.
