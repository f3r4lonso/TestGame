# Arte de ajedrez: plan de integración

**Objetivo:** usar los 36 PNG nuevos en los tableros local y online sin cambiar las reglas de juego.

**Diseño acordado:** selector «Estilo de piezas» con Clásico, Cielo e infierno y Elfos y orcos, disponible antes y durante la partida. Preferencia por navegador; no se envía al rival. No se toca el servidor ni el despliegue.

**Arquitectura:** `games/chess/piece-art.js` compartirá la preferencia y la carga de PNG. El tablero local dibujará en su canvas y el online conservará las etiquetas accesibles de las casillas. Ambos conservarán símbolos de respaldo si no hay imágenes disponibles.

## Integración

- [x] Añadir pruebas Playwright: cambio tras `e4` sin perder el turno local, y partida online real con una preferencia distinta para cada jugador.
- [x] Ejecutar las pruebas nuevas y comprobar que fallan por la ausencia del selector.
- [x] Implementar `mountPieceArt(select, onChange?) → (color, type) → HTMLImageElement | undefined` y conectar ambos tableros.
- [x] Verificar en escritorio y móvil; ejecutar `npm test` y `npm run lint`. Abrir la partida local actualizada en el panel de revisión.

Playwright: 6 pruebas de ajedrez pasaron con `E2E_PORT=4175`, porque el
puerto habitual (4173) tenía un servidor estático sin API. Las pruebas del
servidor de ajedrez y lint pasaron. `npm test` tuvo un fallo ajeno a este
cambio: `tests/portal/sound.test.mjs` importa `games/portal/sound.js`, que no existe.

La revisión detectó que el selector tapaba casillas en pantallas pequeñas.
Las pruebas nuevas reprodujeron el fallo en 360 × 640 y 667 × 375. La
cabecera ahora reserva su propio espacio y el tablero usa el área restante.
