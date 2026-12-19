# La tele del jefe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Abrir Mundial 2026 desde un televisor de tubo al lado del sillón.

**Architecture:** Reutilizar el botón, la geometría de apertura y el iframe actuales. Cambiar solo el dibujo del mueble y su posición física.

**Tech Stack:** JavaScript, SVG, CSS y Playwright.

**Spec:** [La tele del jefe](../specs/2026-12-19-tele-mundial-design.md).

## Global Constraints

- Español, móvil y escritorio; primera carga inferior a 300 KB.
- Mantener una sola entrada y no publicar sin autorización.

## Review Focus

- Mantener la búsqueda en el plano, la devolución de foco y el orden de los carteles.

### Task 1: Trasladar y vestir el mueble

- [ ] Cambiar la prueba de pasillo para esperar `boss` seguido inmediatamente de `mundial-2026`; comprobar que hay una sola copia.
- [ ] Ejecutar `node --test tests/portal/layout.test.mjs` y observar el fallo de ubicación.
- [ ] Reubicar la entrada y conservar la categoría en el plano; no repetir el cartel Arcade ante la tele.
- [ ] Dibujar la tele en SVG con los puntos `.screen` y `.slot` que usa el reproductor.
- [ ] Ejecutar lint, unitarias y Playwright para Mundial 2026, recorrido, plano y geometría.
