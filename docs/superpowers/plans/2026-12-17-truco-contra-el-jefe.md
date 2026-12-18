# Truco contra el jefe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Jugar contra el jefe con la baraja del salón y elegir una partida a 15 o 30.

**Architecture:** Importar el motor y bot medio MIT de Truquito como ESM estático. La mesa consume acciones, eventos y vistas del motor, y el catálogo abre la página local.

**Tech Stack:** JavaScript ESM, HTML/CSS, Node 24, Playwright.

**Spec:** [Truco contra el jefe](../specs/2026-12-17-truco-contra-el-jefe-design.md)

## Global Constraints

- Sin flor, con el bot medio y las 40 cartas existentes. Sin build del portal ni dependencias runtime nuevas.
- Fijar `c0dd2c87ae2bdd2bbf64b42c13a06bf48309cde1` y mantener su aviso MIT.
- Cargar el juego al abrirlo, conservando el presupuesto de peso del salón.

## Review Focus

- Puntajes de 14, 15 y 16 en partidas a 30.
- El jefe recibe solo su mano y cartas públicas.
- Si una mano termina, las cartas jugadas siguen visibles hasta continuar.
- Revancha conserva la meta; cambiar formato vuelve a la selección.
- Las cartas y cantos no aceptan acciones durante el turno automático.

## Tareas

### 1. Motor y cartas

- [x] En `tests/portal/truco.test.mjs`, comprobar ambas metas, que el bot medio elige una acción válida a partir de `viewFor`, que los 40 pares de palo y rango coinciden en fuerza y que una tercera parda tras dividir las primeras bazas gana a favor de quien ganó la primera. Ejecutar `node --test tests/portal/truco.test.mjs` para ver el fallo inicial.
- [x] Importar en `games/truco/truquito/` el núcleo upstream y la clausura de imports del bot medio, con licencia e instrucciones de procedencia. La API permanece `createGame({ target, flor: false }, seed)`, `viewFor`, `legalActions`, `applyAction` y `mediumBot`.
- [x] Crear `games/truco/cards.js` para resolver cartas `{ suit, rank }` hacia `deck.json`, y formatear el marcador por jugador para 15 y 30. Cubrir 14, 15 y 16 con pruebas de marcador. Ejecutar nuevamente el test de Truco.

### 2. Mesa

- [x] En `tests/truco.spec.mjs`, probar selección de 15/30, una carta jugada, el dorso del jefe, «Siguiente mano», fin de partida, revancha y cambio de formato.
- [x] Implementar `games/truco/index.html`, `game.js` y `style.css` con selector de formato, representación de cartas, acciones legales, avisos del jefe, marcador, siguiente mano y revancha. Resolver la interacción con `actorOf`, `legalActions`, `applyAction` y las vistas por asiento.
- [x] Ejecutar el spec en escritorio y móvil; confirmar ausencia de errores en página.

### 3. Entrada al salón

- [x] Añadir Truco a `games/portal/catalog.js` en `cartas`, como juego local, con entrada a `games/truco/index.html`. Probar su apertura desde el catálogo, además de la URL directa.
- [x] Ejecutar `npm run lint`, `npm test` y Playwright para Truco y los casos del catálogo afectados. Playwright usó una configuración temporal con el servidor de juegos, porque el puerto 4201 del dashboard estaba ocupado.
