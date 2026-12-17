# Element TD en el portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Abrir Element TD, incluido su multijugador, desde el salón Arcade publicado.

**Architecture:** Un segundo servicio Node en el proyecto Railway actual aloja `public/` y `/ws` de Element TD. El catálogo del portal apunta a su URL HTTPS y reutiliza el iframe existente.

**Tech Stack:** Node.js, Railway, WebSocket, JavaScript vanilla y Playwright.

**Spec:** [Element TD en el portal](../specs/2026-12-03-element-td-portal-design.md)

## Global Constraints

- No añadir tarjeta ni activar un plan de pago.
- No modificar las reglas de Element TD, el backend de Ajedrez ni el dominio del portal.
- No subir bases locales, secretos, dependencias instaladas ni otros proyectos.

## Review Focus

- Servicio de juego accesible: verificar HTTPS y `/healthz`.
- WebSocket público y sala real: comprobar creación y entrada con dos clientes.
- Entrada visible y categorizada: comprobar Arcade, nombre y etiqueta externa.
- Compatibilidad del iframe: comprobar carga del juego real desde el portal.
- Servicio de Ajedrez y su volumen: comprobar que su API responde tras volver a publicar el portal.

### Task 1: Servicio de Element TD

**Files:** `element-td/server.js`, `element-td/public/`, `element-td/package.json`, `element-td/package-lock.json` (sin modificaciones).

**Interfaces:** Produce una URL pública HTTPS con `/healthz`, `/` y WebSocket `/ws`.

- [ ] Preparar una copia temporal que solo contenga el servidor y los archivos necesarios.
- [ ] Comprobar el crédito y crear un servicio `element-td` en el proyecto Railway del portal sin activar pago.
- [ ] Desplegar la copia y generar el dominio de Railway.
- [ ] Comprobar `GET /healthz` → `200` y `ok`, y crear y unir dos clientes a una sola sala de prueba con el protocolo existente.

### Task 2: Máquina Arcade y despliegue del portal

**Files:** `games/portal/catalog.js`, `tests/portal.spec.mjs`.

**Interfaces:** Consume la URL de Task 1 mediante `game.path`; conserva el contrato de `hallGames()` y `createPlayer()`.

- [ ] Añadir una prueba que busque una máquina `element-td`, compruebe su zona y abra un iframe con el dominio aprobado; interceptar ese dominio para que la prueba local no dependa de la red. Actualizar a 16 el total de máquinas y a 3 el de webs externas.
- [ ] Ejecutar la prueba y confirmar que falla porque falta `element-td`.
- [ ] Añadir la entrada `element-td`: título `Element TD`, categoría `arcade`, jugadores `1-4`, `featured: false`, `external: true`, URL de Task 1 y descripción en español. Reutilizar el reproductor sin modificarlo.
- [ ] Ejecutar `npm run lint`, `npm test` y la prueba relevante de Playwright en escritorio y móvil. Incorporar revisión y QA según `AGENTS.md`.
- [ ] Publicar solo los archivos del portal en su servicio original, conservando el dominio y el volumen.
- [ ] Abrir la máquina en producción, comprobar la carga del juego real y verificar una respuesta JSON de la API de Ajedrez.
