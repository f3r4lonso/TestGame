# Implementación de Arte Vectorial para Corta Frutas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Actualizar el juego de Corta Frutas (tanto en el portal principal como en la versión independiente `../fruit-ninja-game`) para soportar la nueva dirección de arte vectorial en alta calidad basada en el diseño de fichas / sprites (hojas de sprites con contorno grueso tinta `#201744` y paleta de cartel serigráfico), manteniendo un fallback robusto o preparando la estructura para recibir los sprites cortados.

**Architecture:** Modificar `game.js` para que admita renderizado de imágenes de sprites (fruta entera, mitades izquierda/derecha, jugos y bombas) en lugar de depender únicamente de emojis, manteniendo la rotación y física existentes.

**Tech Stack:** JavaScript, HTML5 Canvas.

**Spec:** `docs/art/corta-frutas-nano-banana.md`

## Global Constraints
- Mantener la jugabilidad fluida y responsiva.
- Compatibilidad absoluta con la estructura actual de física y corte.

## Review Focus
- Verificar que la transición de emojis a sprites/formas vectoriales o diseño gráfico mejorado sea limpia y limpia de errores.

---

### Task 1: Preparar la estructura de soporte de sprites en `game.js`

**Files:**
- Modify: `games/fruitninja/game.js`
- Modify: `../fruit-ninja-game/game.js`

- [ ] **Step 1: Añadir la estructura de propiedades de sprites a las definiciones de frutas en `game.js`**
- [ ] **Step 2: Actualizar el método de dibujado `draw()` para soportar sprites con carga de imágenes y fallback elegante a formas/emojis estilizados**
- [ ] **Step 3: Verificar funcionamiento ejecutando el servidor local**
