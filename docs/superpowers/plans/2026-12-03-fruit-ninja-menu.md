# Pantalla de Inicio y Menú de Puntuaciones para Corta Frutas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir una pantalla de inicio con botones de "Jugar" y "Ver Puntuaciones", además de una vista o modal de puntuaciones altas guardadas en `localStorage`, manteniendo la nueva dirección de arte y estilo arcade.

**Architecture:** Modificar `index.html` y `game.js` para introducir estados del juego (`MENU`, `PLAYING`, `SCORES`, `GAMEOVER`), overlays estilizados con la paleta arcade (`#33246b`, `#1b8487`, `#f7c23c`) y lógica limpia en `localStorage`.

**Tech Stack:** HTML5, CSS3, JavaScript.

---

### Task 1: Añadir marcado y estilos de menú en `index.html`

**Files:**
- Modify: `../fruit-ninja-game/index.html`
- Modify: `games/fruitninja/index.html`

- [ ] **Step 1: Actualizar el HTML para incluir la pantalla de menú de inicio con botones "Jugar" y "Puntuaciones"**
- [ ] **Step 2: Actualizar estilos en el propio HTML para que coincidan con la estética de cartel de salón recreativo arcade**

### Task 2: Actualizar la máquina de estados y lógica en `game.js`

**Files:**
- Modify: `../fruit-ninja-game/game.js`
- Modify: `games/fruitninja/game.js`

- [ ] **Step 1: Implementar la gestión de estados (`state = 'MENU' | 'PLAYING' | 'SCORES' | 'GAMEOVER'`)**
- [ ] **Step 2: Conectar los botones de la interfaz a las transiciones de estado y renderizado de récords**
- [ ] **Step 3: Actualizar repositorio y subir a GitHub Pages**
