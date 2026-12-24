# Integración de arte de Arrakis

**Objetivo:** llevar la [maqueta](../../art/laberinto-arrakis-partida.webp) a la partida sin tocar las reglas. [Guía](../../art/laberinto-arrakis-nano-banana.md).

**Arquitectura:** módulos ES, HTML y CSS en `games/laberinto-arrakis/`. El motor conserva las posiciones; `art.js` asocia imágenes por nombre, `board.js` orienta los pasillos y `game.js` gestiona los turnos.

**Diseño:** índigo #101929, piedra #203047, arena #daab70, hueso #fff1d2, agua #70f5e1 y peligro #ff984c. Georgia para el título y system-ui para jugar. Escritorio: misión a la izquierda y mapa a la derecha. Móvil: carta compacta, tablero y controles. Mantener el foco visible, movimiento reducido y las señales del gusano.

- [x] Probar en `tests/arrakis.spec.mjs` que la carta 23 coincide con el objetivo, hay 49 losetas y el gusano carga.
- [x] Integrar portada, ayuda y cierre en `index.html`, `style.css` y `game.js`. Verificar entrada y vuelta al menú.
- [x] Integrar fichas, cartas, señales y recorrido; verificar giro, objetivo expulsado, captura, privacidad al pasar el turno y bots.
- [x] Verificar miniatura del salón y peso. Ejecutar `npm run lint`, `npm test` y Playwright en ambos tamaños. Se usó el servidor local de juego en 8082 para evitar el puerto ocupado del dashboard.
