# Desacoplamiento de Fruit Ninja y Creación de Repositorio Estático

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extraer el juego Fruit Ninja del portal principal a una nueva carpeta independiente con su propia estructura estática, diseño autónomo y lista para desplegar en GitHub Pages.

**Architecture:** Se creará una carpeta independiente `fruit-ninja-game/` fuera del portal principal. Contendrá un único punto de entrada autónomo (`index.html`), su lógica de juego (`game.js`), estilos embebidos/locales para evitar dependencias de rutas del portal, sistema de puntuaciones local (`localStorage`), y un archivo `README.md` con instrucciones para GitHub Pages.

**Tech Stack:** JavaScript vainilla (HTML5 Canvas), CSS3, localStorage.

**Spec:** Desacoplar Fruit Ninja y crear un repositorio independiente estático para GitHub Pages.

## Global Constraints

- Cero dependencias de servidor Node.js o archivos raíz del portal principal.
- Funcionalidad completa y autocontenida (juego táctil/ratón, temporizador, bombas, partículas, tabla de récords local).
- Diseño responsivo adaptado para móvil y escritorio.

## Review Focus

1. **Gestión de assets y dependencias relativas:** Que no exista ninguna ruta `../ui.css` u otras referencias al directorio superior.
2. **Persistencia local de récords:** Que las puntuaciones altas se guarden correctamente en `localStorage` sin depender del objeto global `Scores` del portal principal.
3. **Control de eventos táctiles/pointer:** Que la reorientación y corte táctil respondan perfectamente en dispositivos móviles.

---

### Task 1: Crear estructura de la carpeta independiente y assets básicos

**Files:**
- Create: `../fruit-ninja-game/index.html`
- Create: `../fruit-ninja-game/style.css`
- Create: `../fruit-ninja-game/game.js`
- Create: `../fruit-ninja-game/README.md`

- [ ] **Step 1: Crear la carpeta y el archivo de estilos independiente `style.css` adaptando los estilos de UI del portal**
- [ ] **Step 2: Crear `index.html` autónomo que cargue directamente el juego y sus estilos locales**
- [ ] **Step 3: Adaptar `game.js` para integrar el manejo de récords con `localStorage` directamente (sin requerir `window.Scores` externo)**
- [ ] **Step 4: Crear el `README.md` con instrucciones de despliegue en GitHub Pages**
- [ ] **Step 5: Verificar que la aplicación abre correctamente y funciona sin errores de consola**
