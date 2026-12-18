# Mesa de Truco Implementation Plan

**Goal:** Jugar frente al jefe con cartas enfrentadas y chat local.

**Architecture:** Conservar el motor y sus vistas. Dibujar solo las cartas públicas de cada pareja y registrar los eventos en el chat.

**Tech Stack:** HTML, CSS, JS, SVG, Playwright.

**Spec:** [Mesa](../specs/2026-12-18-mesa-truco-design.md)

- [x] Probar mesa, visibilidad del jefe y chat en `tests/truco.spec.mjs`.
- [x] Integrar `salon.svg`, `mesa.svg` y `bossArt` en la mesa y el selector.
- [x] Mostrar `round.tricks` como cartas enfrentadas, incluidas las manos terminadas.
- [x] Registrar eventos públicos y responder mensajes como texto en `chat.js`.
- [x] Verificar en móvil, escritorio, teclado y revancha; ejecutar lint y pruebas.
- [x] Corregir el 3 de copas y comprobar los 40 PNG del ZIP servido.
