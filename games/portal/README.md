# Salón recreativo (`games/portal/`)

El portal es un salón recreativo: quien entra pasa por un mostrador, da su nombre al jefe y recorre un pasillo de
máquinas. Cada máquina es un juego (16, cuatro de ellos webs externas) y entre ellas hay tres juguetes y el jefe
dormido en su silla. Desde los controles se abre el plano, con buscador y filtros. Este directorio **no lleva
`index.html`** y el servidor no sirve este archivo: la página es `index.html` en la raíz, con `main.js` y `style.css`.

Cada módulo hace una cosa: `entrance` (mostrador y nombre), `hallway` (desplazamiento, arrastre y pantallas encendidas),
`cabinet` y `assets/` (muebles y dibujos SVG), `player` (entrar en una máquina y la capa del juego), `floor-plan`,
`boss` y `boss-brain` (el jefe y sus frases), `toys`, `sound`, `storage` y `catalog` (la lista de juegos).
`pokedex/` y `tools/` se explican abajo. Se prueba con `tests/portal/` (unitarias, incluido el presupuesto de 300 KB de la
primera carga) y `tests/portal.spec.mjs` (e2e). Las guías están en `docs/art/style-guide.md` y `docs/design/jefe.md`.

## Navegadores

Mínimo: Safari 16.4, Firefox 121 y Chromium reciente. El diseño usa consultas de contenedor (`@container`), `:has()`,
`color-mix()` y `dvh` dentro de una propiedad personalizada. En navegadores más antiguos la maqueta se descuadra; no hay
alternativa de repuesto.

## La Pokédex del jefe

`pokedex/` es un módulo aparte que se carga con la página ya libre y se apaga con `POKEDEX_ENABLED` en `config.js`. Con
`false` no se descarga nada de la Pokédex y no queda rastro en el salón: ni bolsillos ni botón.

Derechos: Pokémon es marca de Nintendo, Creatures y GAME FREAK. Es una función de aficionado, no oficial, y el aviso del
pie no concede permiso. Publicarla o no es decisión de quien administra el portal; es la única razón del interruptor.
Los datos se generan con `npm run pokedex:build` (ver `tools/README.md`).

## Juegos externos

Los juegos de otros dominios (Mago Infinito, Element TD, Monstruomemo y Corta Frutas) van en un iframe con `sandbox`:
`allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-pointer-lock`,
sin `allow-top-navigation*`, por lo que no pueden mover la pestaña del salón. Los juegos locales no llevan `sandbox`
(Ajedrez abre su modo en línea con `target="_top"`). El enlace «Abrir en pestaña nueva» lleva `noopener noreferrer`.
**Quien administra el portal debe abrir cada juego externo una vez tras este cambio** y comprobar que arranca, guarda y
suena: si alguno necesita otro permiso (descargas, orientación o similar) hay que añadirlo a la lista de `player.js`.

## Límites conocidos

- Atrás (el del navegador o el botón de Android) con el plano, «Nosotros» o la Pokédex abiertos puede salir de la página
  en vez de cerrar el diálogo. Falta comprobarlo en un Chrome de Android real. Con un juego abierto, Atrás cierra el juego.
- Firefox y WebKit no se han probado: solo Chromium.
- El rendimiento en un teléfono real no está medido (solo Chromium sin GPU y con la CPU frenada).
- El sonido real no se ha escuchado en dispositivos, y el primer sonido tras un gesto en iOS tampoco está comprobado.
