# Créditos del arte

Origen y licencia de las imágenes del portal. Cada juego adaptado detalla además los suyos en su propio
`CREDITS.md`.

## Baker Woman (`games/baker-woman/img/`)

| Recurso                                              | Origen                                  | Licencia      |
| ---------------------------------------------------- | --------------------------------------- | ------------- |
| `betty.png`, `betty2.png` (las dos pasteleras)       | Propio, generado con el script de abajo | La del portal |
| `george.png` (galletas de jengibre)                  | Propio, generado con el script de abajo | La del portal |
| `bomb.png`, `fire.png` (cupcake y explosión de nata) | Propio, generado con el script de abajo | La del portal |
| `bonuses.png`, `tile_grass/wall/wood.png`            | Propio, generado con el script de abajo | La del portal |

- Script: `docs/art/tools/baker-woman-sprites.mjs` (`node docs/art/tools/baker-woman-sprites.mjs`). Dibuja cada píxel
  en un canvas de Chromium con Playwright; no usa imágenes de terceros.
- Sustituye por completo al arte del original HTML5 Bombergirl (sprites LPC y casillas de Hyptosis), que ya no se
  incluye. Los nombres de archivo se conservan solo porque el código del juego los carga así.
- El sonido no es arte propio: su origen y licencia están en `games/baker-woman/CREDITS.md`.

## Máquina del salón

El dibujo de Baker Woman en `games/portal/assets/cabinet-art.js` es propio, como el resto de dibujos de las máquinas.
