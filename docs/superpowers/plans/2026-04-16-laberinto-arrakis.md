# Laberinto de Arrakis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar el Laberinto de Arrakis jugable de principio a fin con fichas, pasillos y cartas de texto.

**Architecture:** Un motor puro de turnos controla los movimientos y calcula la misma inserción para previsualizarla y confirmarla. Una página independiente presenta el tablero mediante botones y CSS, y el catálogo enlaza a ella.

**Tech Stack:** JavaScript vanilla, HTML, CSS, Node test runner y Playwright.

**Spec:** `docs/superpowers/specs/2026-04-16-laberinto-arrakis-design.md`

## Global Constraints

- 2–4 jugadores locales; interfaz en español, ratón, teclado y toque.
- Arte provisional con CSS y texto; sin dependencias, red ni carga inicial desde el portal.
- El gusano recorre como máximo tres casillas por inserción. Cada jugador empieza con tres vidas.

## Review Focus

- Una ficha expulsada reaparece en la inserción y el turno siguiente no puede invertirla (tarea 1).
- Previsualizar una captura no cambia las vidas ni las posiciones (tarea 1).
- Si el gusano se come al jugador activo, no se puede aprovechar ese turno para completar una carta (tarea 1).
- El pase del dispositivo oculta la carta anterior y exige revelar la siguiente (tarea 2).
- Las flechas, el tablero y la confirmación funcionan en la vista móvil (tarea 2).

### Tarea 1: Motor de tablero y turnos

**Archivos:** `games/laberinto-arrakis/engine.js`, `tests/portal/arrakis.test.mjs`.

**Interfaz:** `createGame(count, random = Math.random)`, `rotateSpare(game)`, `previewInsertion(game, side, line)`, `insertTile(game, side, line)`, `reachableCells(game)`, `movePlayer(game, cell)`. Celdas indexadas de 0 a 48 por filas, lados `top/right/bottom/left`, líneas de 1 a 5 impares. Estado con `board`, `spare`, `players`, `worm`, `active`, `phase`, `lastInsertion`, `result`.

- [x] Escribir y ejecutar pruebas de inventario y cartas, envoltura e inserción inversa, previsualización, ataques (base, ruta bloqueada y eliminación), movimiento y victoria por regreso. Esperar que fallen antes de crear el motor.
- [x] Implementar el tablero 7 × 7, rutas BFS en orden arriba/derecha/abajo/izquierda, simulación de captura y resolución del turno. Aplicar las reglas de desempate y eliminación del diseño.
- [x] Ejecutar `node --test tests/portal/arrakis.test.mjs` y revisar el cambio.

### Tarea 2: Página jugable y catálogo

**Archivos:** `games/laberinto-arrakis/index.html`, `games/laberinto-arrakis/style.css`, `games/laberinto-arrakis/game.js`, `games/portal/catalog.js`, `games/portal/assets/cabinet-art.js`, `index.html`, `style.css`, `eslint.config.mjs`, `tests/arrakis.spec.mjs` y las pruebas existentes del catálogo y del salón.

**Interfaz:** Usa las funciones y el estado del motor de la tarea 1. Entrada `/games/laberinto-arrakis/index.html`, ficha `laberinto-arrakis` en la sección Mesa.

- [x] Escribir y ejecutar un recorrido Playwright: iniciar partida de dos, revelar carta, elegir y confirmar inserción, quedarse en la casilla de partida, comprobar el pase y revelar la carta siguiente. Ejecutar en los proyectos de escritorio y móvil; se espera que falle hasta que la página exista.
- [x] Implementar selección de jugadores, pase privado, carta, estado del gusano, flechas, previsualización, selección de destino, final y nueva partida. Representar pasillos con CSS, usar fichas numeradas y texto para objetivos y registrar la entrada en el catálogo.
- [x] Ejecutar `npm run lint`, `npm test` y las pruebas Playwright del juego y del catálogo afectado en escritorio y móvil.
