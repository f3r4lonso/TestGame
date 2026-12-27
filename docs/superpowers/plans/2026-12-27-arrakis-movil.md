# Arrakis móvil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jugar desde la máquina y reconocer el objetivo y el trayecto del gusano.

**Architecture:** Vista DOM sobre el motor actual. Zoom limitado al tablero y animación basada en `preview.path`.

**Tech Stack:** JS, CSS, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-arrakis-movil-design.md`

## Global Constraints
Español, sin dependencias, sin cambios de reglas.

## Review Focus
Cuadrícula sin board.css, zoom reversible, privacidad al pasar turno, salida durante el ataque y movimiento reducido.

### 1. Máquina y cartas
- [x] Reproducir en `tests/arrakis.spec.mjs` el fallo de 49 filas con `board.css` bloqueado.
- [x] Probar coincidencia de ilustraciones, zoom y pase privado.
- [x] En `games/laberinto-arrakis/` unir estilos en `style.css`, actualizar `index.html`, `board.js` y `game.js` y añadir controles táctiles.
- [x] Ejecutar Playwright en ambos perfiles y revisar capturas antes del commit.

### 2. Gusano
- [x] Probar animación, cancelación y movimiento reducido en `tests/arrakis.spec.mjs`.
- [x] Animar en `game.js` y `worm.js` desde el origen hasta cada casilla de la ruta.
- [x] Ejecutar `npm run lint`, `npm test` y Playwright de Arrakis y salón. Revisión de código y pruebas: 197 unitarias y 28 de navegador.
