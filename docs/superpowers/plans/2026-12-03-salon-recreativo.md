# Salón recreativo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir el portal por un salón recreativo con entrada, jefe, pasillo de 15 máquinas, juguetes, plano y Pokédex.

**Architecture:** `main.js` pasa a ser un módulo ES que monta piezas pequeñas de `games/portal/`. El pasillo es un contenedor con desplazamiento horizontal nativo (inercia táctil y foco gratis); la profundidad usa `transform`. La lógica pura (catálogo, almacenamiento, humor del jefe, búsqueda de Pokémon) no toca el DOM y se prueba con `node --test`; el resto, con Playwright.

**Tech Stack:** HTML, CSS, SVG y JavaScript vanilla sin build; `<dialog>` nativo; Web Audio; Node 24; Playwright.

**Spec:** `docs/superpowers/specs/2026-12-03-salon-recreativo-design.md`. Léela entera antes de cada tarea.

## Global Constraints

- Interfaz en español. Sin dependencias nuevas. `server/`, `games/vendor/`, `pokedex/` y el interior de los juegos no cambian.
- Colores: tinta `#201744`, moqueta `#33246b`, pared `#1b8487`, mostaza `#f7c23c`, tomate `#e9472f`, crema `#fff1d2`.
- Bungee para carteles, Familjen Grotesk para texto, WOFF2 locales. Sin neón, degradados decorativos ni emojis de portada.
- Sonido apagado al entrar. `prefers-reduced-motion`: sin inercia, inclinación, bucles ni acercamiento.
- Contraste 4,5:1, zonas táctiles de 44 px, foco visible, contenido tapado con `inert`.
- Primera carga menor de 300 KB (gzip; WOFF2 a tamaño real), sin juegos ni Pokédex.
- Desde 360 px de ancho y en móvil apaisado, sin desbordar. Sin errores de consola.
- Texto de usuario o de datos: siempre `textContent`. `games/portal/` nunca contiene `index.html`.
- Se conservan `data-game`, `#game-overlay`, `#game-container` y `#btn-back`.
- Claves: `sma_player_name` (local), `sma_portal_sound` (local, `'1'`/`'0'`), `sma_portal_inside` (sesión, `'1'`), `sma_portal_spot` (sesión, id de juego), `sma_portal_pokedex` (sesión, `'taken'`).
- Cada agente edita solo su zona de `AGENTS.md`. Nadie hace `git push`.

## Review Focus

1. Botón Atrás del móvil con un juego abierto: cierra el juego, no abandona el portal (tarea 4).
2. Doble toque o Escape durante el acercamiento: un solo juego abierto, o ninguno si se canceló (tarea 4).
3. Nombre con emoji al límite de 14: no se parte ni se guarda un carácter roto (tarea 1).
4. Girar el móvil o cambiar el tamaño: la máquina que se miraba sigue a la vista (tarea 3).
5. Cambiar deprisa de ficha de Pokémon: una respuesta lenta no pisa la ficha actual (tarea 10).

## Archivos

| Archivo en `games/portal/`                                     | Responsabilidad                                      | Zona         |
| -------------------------------------------------------------- | ---------------------------------------------------- | ------------ |
| `config.js`                                                    | `POKEDEX_ENABLED`, límites y tiempos con nombre      | gameplay-dev |
| `catalog.js`                                                   | Los 15 juegos, búsqueda y orden                      | gameplay-dev |
| `storage.js`                                                   | Nombre, sesión, sonido y récords, a prueba de fallos | gameplay-dev |
| `layout.js`                                                    | Orden de estaciones del pasillo                      | gameplay-dev |
| `hallway.js`, `cabinet.js`                                     | Desplazamiento; construcción de máquinas             | gameplay-dev |
| `player.js`                                                    | Abrir y cerrar juegos                                | gameplay-dev |
| `entrance.js`, `boss.js`, `boss-brain.js`, `boss-lines.js`     | Mostrador y jefe                                     | gameplay-dev |
| `toys.js`, `sound.js`, `floor-plan.js`                         | Juguetes, sonido, plano y "Nosotros"                 | gameplay-dev |
| `pokedex/index.js`, `search.js`, `data/*.json`                 | Pokédex                                              | gameplay-dev |
| `tools/build-pokedex.mjs`                                      | Generador de datos (el servidor no sirve `.mjs`)     | gameplay-dev |
| `assets/cabinet-art.js`, `assets/boss-art.js`, `assets/fonts/` | Dibujos SVG y fuentes                                | art-director |
| `pokedex/pokedex.css` y `/style.css`                           | Estilos                                              | art-director |

Pruebas en `tests/portal/*.test.mjs` (unitarias) y `tests/portal.spec.mjs` (e2e): `qa-tester`.

---

### Task 1: Base, catálogo y almacenamiento

**Files:**

- Create: `games/portal/{config,catalog,storage}.js`, `tests/portal/{catalog,storage}.test.mjs`
- Modify: `eslint.config.mjs`, `package.json`, `.prettierignore`

**Interfaces:**

- Produces `config.js`: `POKEDEX_ENABLED: boolean = true`, `NAME_MAX = 14`, `ENTER_MS = 900`, `BUBBLE_GAP_MS = 4000`.
- Produces `catalog.js`: `games: Game[]` (objetos actuales de `main.js`, sin `icon`), `CATEGORY_LABELS`, `CATEGORY_ORDER = ['arcade','puzzle','mesa','cartas']`, `hallGames(): Game[]` (ordenados por zona), `playersLabel(players): string`, `normalize(text): string`, `searchGames({ query = '', filter = 'all' }): Game[]`.
- Produces `storage.js`: `cleanName(raw): string`, `getName(): string`, `setName(raw): string`, `getSession(key): string|null`, `setSession(key, value|null): void`, `getSound(): boolean`, `setSound(on): void`, `bestScore(gameId): number|null|undefined`. En `bestScore`, `undefined` = no guarda récord, `null` = sin récord.

- [ ] **Step 1:** Con permiso de la persona usuaria, crear la rama `salon-recreativo` sobre el árbol actual y confirmar su trabajo pendiente como commit base. Excluir `.superpowers/` y `.playwright-mcp/` (añadirlos a `.gitignore`, `.prettierignore` y `ignores` de ESLint). Revisar `git diff --cached --stat` antes de confirmar. Nunca descartar cambios.
- [ ] **Step 2:** Ejecutar `npm run lint`, `npm test`, `npm run test:e2e` y `npm run format`; anotar los fallos previos en el informe.
- [ ] **Step 3: Pruebas que fallan**

```js
// catalog.test.mjs
assert.equal(games.length, 15);
assert.deepEqual([...new Set(hallGames().map((g) => g.category))], CATEGORY_ORDER);
assert.deepEqual(
  searchGames({ query: 'logica' }).map((g) => g.id),
  ['minesweeper'],
);
assert.equal(searchGames({ filter: 'arcade' }).length, 4);
assert.equal(searchGames({ query: 'zzzz' }).length, 0);

// storage.test.mjs (localStorage y sessionStorage simulados en globalThis)
assert.equal(cleanName('  Lola  '), 'Lola');
assert.equal(cleanName('   '), '');
assert.equal(cleanName('abcdefghijklm😀'), 'abcdefghijklm'); // 13 + 2 unidades: no se parte
assert.equal(cleanName('abcdefghijkl😀'), 'abcdefghijkl😀');
assert.equal(bestScore('solitaire'), undefined);
assert.equal(bestScore('snake'), null);
localStorage.setItem('sma_extra_best_snake', 'roto');
assert.equal(bestScore('snake'), null);
localStorage.setItem('sma_extra_best_snake', '120');
assert.equal(bestScore('snake'), 120);
globalThis.Scores = { best: () => 1240 };
assert.equal(bestScore('tetris'), 1240);
// con un localStorage cuyos métodos lanzan:
assert.equal(setName('Lola'), 'Lola');
assert.equal(getName(), 'Lola'); // copia en memoria
```

- [ ] **Step 4:** Añadir `tests/portal/*.test.mjs` al script `test`. Ejecutar `npm test`; esperado: FAIL por módulos inexistentes.
- [ ] **Step 5:** Implementar. `Scores` para `tetris, arcanoel, fruitninja, chess, go, checkers`; `sma_extra_best_` para `2048, snake`. Un 0 equivale a `null`.
- [ ] **Step 6:** ESLint: `main.js` y `games/portal/**/*.js` como `module`; `games/portal/tools/*.mjs` con globales de Node. Los dos deben ganar al bloque `script` actual. Añadir `games/portal/pokedex/data` a `.prettierignore`.
- [ ] **Step 7:** `npm test` PASS. Commit `feat(portal): catálogo y almacenamiento`. Hasta la tarea 3, `main.js` sigue siendo un script clásico válido.

### Task 2: Arte, fuentes y guía

**Files:** Create `games/portal/assets/{cabinet-art,boss-art}.js`, `games/portal/assets/fonts/` (dos WOFF2 y `OFL.txt` de cada una), `docs/art/style-guide.md`, `tests/portal/art.test.mjs`.

**Interfaces:**

- Produces `cabinetArt(gameId): string`: contenido SVG para un lienzo `0 0 140 110`; las partes móviles llevan clase `loop-*`.
- Produces `cabinetColors: Record<string, string>` con un hex por juego.
- Produces `bossArt({ body: 'counter'|'chair' }): string`: SVG completo con `[data-part="nose"]`, `[data-part="lid"]`, `[data-part="sleep"]` y un `<g data-pocket>` vacío.

- [ ] **Step 1: Prueba:** para cada juego del catálogo, `cabinetArt(id)` no está vacío, es distinto de los demás, contiene `loop-` y no contiene emojis (`/\p{Extended_Pictographic}/u`); los ids internos no se repiten entre juegos. Ambos cuerpos del jefe contienen las cuatro partes.
- [ ] **Step 2:** `node --test tests/portal/art.test.mjs`; esperado: FAIL.
- [ ] **Step 3:** Dibujar partiendo del aspecto de la maqueta, con más detalle. Descargar las fuentes de su repositorio oficial o Google Fonts, solo subconjunto latino. Escribir la guía con colores, escala tipográfica, botones y tono.
- [ ] **Step 4:** Prueba en PASS y captura de los 15 dibujos y los dos cuerpos revisada a ojo. Commit `feat(portal): arte del salón`.

### Task 3: Pasillo, máquinas y récords

**Files:** Create `games/portal/{layout,hallway,cabinet,player}.js`, `tests/portal.spec.mjs`. Modify `index.html`, `main.js`, `style.css` (se reescribe entera; ningún juego la carga), `tests/playtest.spec.mjs:27-46`.

**Interfaces:**

- Consumes tareas 1 y 2.
- Produces `layout.js`: `stations: { type: 'cabinet'|'toy'|'boss'|'about', id: string }[]`. Jefe entre el último Puzzle y el primer Mesa; `about` al final; juguetes `bubbles`, `forbidden` y `cans` entre máquinas de Arcade, Puzzle y Mesa.
- Produces `createHallway(root, { stations, build, onSpot }): Hallway`, con `goTo(id, { focus = true, instant = false }): void`, `element(id): HTMLElement`, `spot(): string` (máquina más centrada), `isVisible(id): boolean`, `setActive(on): void`. `build(station)` devuelve el elemento.
- Produces `createCabinet(game, { onOpen }): HTMLButtonElement` (`.cabinet[data-game]`, nombre accesible `Jugar a <título>…`) y `refreshRecord(cabinet, gameId): void`.
- Produces `createPlayer({ onClose }): { open(game, trigger): void, close(): void, isOpen(): boolean }`. Aquí traslada sin cambios el comportamiento actual de abrir y cerrar.

- [ ] **Step 1: Pruebas e2e que fallan** (`tests/portal.spec.mjs`)

```js
test('el pasillo muestra las 15 máquinas en orden', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cabinet')).toHaveCount(15);
  await expect(page.locator('.zone-sign')).toHaveText(['Arcade', 'Puzzle', 'Mesa', 'Cartas']);
  await expect(page.locator('.cabinet .star')).toHaveCount(3);
  await expect(page.locator('.cabinet').getByText('Web externa')).toHaveCount(2);
  await expect(page.locator('.record')).toHaveCount(8);
});
```

Y además, con estos nombres y comprobaciones:

- `arrastrar no abre`: arrastrar 200 px desde una máquina cambia `scrollLeft` de `#hallway` y `#game-overlay` no tiene `open`.
- `rueda y flechas desplazan`: ambas aumentan `scrollLeft`.
- `tabular trae la máquina a la vista`: enfocar la última deja su caja dentro de la ventana y Enter la abre.
- `girar conserva la máquina`: con `goTo` por foco en `go`, pasar de 360x740 a 740x360 la mantiene visible.
- `récords`: `sma_extra_best_snake='1240'` muestra `Tu récord: 1.240`; `sma_scores_v1_tetris='{roto'` muestra `Sin récord`.
- `sin JavaScript hay 15 enlaces`: con `javaScriptEnabled: false`, `noscript` ofrece 15 enlaces.
- `sin desbordamiento` en 360x740, 740x360, 1366x768 y 1920x1080, usando `expectNoHorizontalOverflow`.

- [ ] **Step 2:** `npx playwright test tests/portal.spec.mjs`; esperado: FAIL.
- [ ] **Step 3:** Implementar. `index.html` carga `games/scores.js` y `main.js` con `type="module"`. Ratón: arrastre con umbral de 7 px. Rueda vertical se convierte en horizontal. Movimiento amortiguado según el tiempo transcurrido; `requestAnimationFrame` se detiene al llegar. Pared y suelo con `transform`. Las flechas se ignoran en campos, diálogos o con un juego abierto. Formato de número `es-ES` con `useGrouping: 'always'`.
- [ ] **Step 4:** Controles fijos: pantalla completa ya funcional. El resto los añade la tarea que los implementa.
- [ ] **Step 5:** Adaptar la prueba del portal en `playtest.spec.mjs`: 15 `.cabinet`, abrir `2048`, iframe visible, cerrar con Escape, sin errores. La búsqueda y los filtros vuelven en la tarea 6.
- [ ] **Step 6:** `npm run lint`, `npm test` y `npm run test:e2e` PASS. Commit `feat(portal): pasillo de máquinas`.

### Task 4: Entrar en la máquina

**Files:** Modify `games/portal/player.js`, `index.html`, `style.css`, `tests/portal.spec.mjs`.

**Interfaces:** Consumes `createPlayer`, `Hallway`, `refreshRecord`, `ENTER_MS`. Misma firma de `createPlayer`.

- [ ] **Step 1: Pruebas que fallan**
  - `entra en menos de 900 ms`: medido en la página, de `click` a `#game-overlay.open`, no supera 900 ms más 250 ms de margen de prueba; con movimiento reducido es inmediato.
  - `doble toque abre uno`: dos clics seguidos dejan un solo iframe.
  - `Escape durante el acercamiento cancela`: tras 1.200 ms no hay iframe ni `open`.
  - `Atrás cierra el juego`: `page.goBack()` quita `open` y la URL sigue siendo `/`.
  - `volver conserva el sitio`: `scrollLeft` igual (±2), foco en la máquina y récord actualizado si cambió mientras tanto.
  - `los 15 juegos se abren`: cada iframe recibe su `path`; las rutas externas se simulan con `page.route`.
  - `pasillo inerte con juego abierto`: `#hallway` tiene `inert`.
- [ ] **Step 2:** Ejecutar; esperado: FAIL en acercamiento, Atrás e inercia.
- [ ] **Step 3:** Implementar: ficha, acercamiento con `transform`, marco con cartel, barra fina en móvil. Una entrada de `history` al abrir; el cierre normal la consume. Conservar pestaña nueva, pantalla completa y aviso de carga.
- [ ] **Step 4:** Suite e2e PASS. Commit `feat(portal): entrar en las máquinas`.

### Task 5: Entrada y nombre

**Files:** Create `games/portal/{entrance,sound}.js`. Modify `index.html`, `main.js`, `style.css`, `tests/helpers.mjs`, `tests/portal.spec.mjs`, `tests/playtest.spec.mjs`.

**Interfaces:**

- Produces `createEntrance(root, { onEnter, sound }): { show({ editing = false }): void, hide(): void }`.
- Produces `createSound(): { isOn(): boolean, toggle(): boolean, play(name): void }`, con nombres `bell, pop, squish, can, coin, enter, grumble`. `AudioContext` solo se crea al activar o en el primer gesto con la preferencia ya activa.
- Produces en `tests/helpers.mjs`: `enterHall(page, name = 'Lola')`, que fija `sma_player_name` y `sma_portal_inside` con `addInitScript` y abre `/`. Las pruebas de las tareas 3 y 4 pasan a usarlo.

- [ ] **Step 1: Pruebas que fallan**

```js
test('primera visita', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hallway')).toHaveAttribute('inert', '');
  const bell = page.getByRole('button', { name: 'Tocar el timbre' });
  await bell.click();
  await expect(page.getByLabel('Tu nombre')).toBeHidden();
  await bell.click();
  await page.getByRole('button', { name: 'Dar nombre' }).click();
  await expect(page.getByLabel('Tu nombre')).toBeFocused();
  await page.getByLabel('Tu nombre').fill('<b>Lola</b>');
  await page.keyboard.press('Enter');
  await expect(page.locator('#boss-says')).toContainText('<b>Lola</b>');
  await page.getByRole('button', { name: 'Entrar al salón' }).click();
  await expect(page.locator('#hallway')).not.toHaveAttribute('inert', '');
});
```

- `quien vuelve entra con un toque`; `recargar va directo al pasillo y al mismo punto`; `cambiar nombre sale relleno`.
- `almacenamiento bloqueado`: con `Storage.prototype.setItem` y `getItem` lanzando, se puede entrar.
- `el nombre llega a los récords`: tras entrar, en `/games/tetris/` `Scores.showResult('tetris', 10, '')` deja `Lola` en el campo.
- `enlace directo`: `/games/chess/` abre sin entrada.
- `sonido apagado`: el botón tiene `aria-pressed="false"` y no se ha construido ningún `AudioContext`; la preferencia activada sobrevive a recargar.
- [ ] **Step 2:** Ejecutar; esperado: FAIL.
- [ ] **Step 3:** Implementar según la sección 1. Invertir el nombre con `Intl.Segmenter`. Añadir los botones fijos "Sonido" y "Volver a la entrada".
- [ ] **Step 4:** Suite e2e PASS. Commit `feat(portal): entrada con el jefe`.

### Task 6: Plano del salón y "Nosotros"

**Files:** Create `games/portal/floor-plan.js`. Modify `index.html`, `main.js`, `style.css`, `tests/portal.spec.mjs`, `tests/playtest.spec.mjs`.

**Interfaces:** Produces `createFloorPlan({ hallway, openGame, random = Math.random }): { open(): void }`. Consumes `searchGames`, `Hallway.goTo`.

- [ ] **Step 1: Pruebas que fallan.** Filas `.plan-game[data-game]` y campo `.search-input`.
  - Abrir "Plano": 15 filas; `ajedrez` deja 1; limpiar y filtrar Arcade deja 4; Todos, 15. Restaurar esto también en `playtest.spec.mjs`.
  - `logica` encuentra Buscaminas. `zzzz` muestra "Quitar filtros", que devuelve 15.
  - Elegir Solitario cierra el plano, deja su máquina visible y con foco, sin abrirla. "Jugar" abre `#game-overlay`.
  - "Elige por mí" con filtro Cartas va a Solitario, le pone `.picked` y no lo abre. Sin resultados está desactivado.
  - Escape cierra y devuelve el foco a "Plano".
  - "Nosotros" se lee desde el plano y desde el cartel final.
- [ ] **Step 2:** Ejecutar; esperado: FAIL. **Step 3:** Implementar con `<dialog>.showModal()`; texto de "Nosotros" adaptado del actual. **Step 4:** Suite e2e PASS. Commit `feat(portal): plano del salón`.

### Task 7: Pantallas encendidas

**Files:** Modify `games/portal/{hallway,cabinet}.js`, `main.js`, `style.css`, `games/portal/assets/cabinet-art.js`, `tests/portal.spec.mjs`.

**Interfaces:** Produces clase `.screen-on` en `.cabinet` visibles; los bucles CSS `loop-*` solo corren dentro de ella.

- [ ] **Step 1: Pruebas que fallan:** las máquinas con animaciones `running` (vía `document.getAnimations()`) coinciden con las visibles; al abrir un juego son 0; con `visibilitychange` a oculto, 0; con movimiento reducido, 0; al desplazarse cambia el conjunto.
- [ ] **Step 2:** Ejecutar; esperado: FAIL. **Step 3:** `IntersectionObserver` con raíz `#hallway`; solo se anima `transform` u `opacity`, en bucles de 2 a 5 s. **Step 4:** Suite e2e PASS. Commit `feat(portal): pantallas encendidas`.

### Task 8: El jefe en el salón y los juguetes

**Files:** Create `docs/design/jefe.md`, `games/portal/{boss,boss-brain,boss-lines,toys}.js`, `tests/portal/boss-brain.test.mjs`. Modify `main.js`, `style.css`, `tests/portal.spec.mjs`.

**Interfaces:**

- Produces `bossLines: { poke: string[], forbidden: string[], cans: string[] }`.
- Produces `createBossBrain({ lines, now = Date.now, random = Math.random }): { react(source: 'poke'|'forbidden'|'cans'): string|null }`.
- Produces `createBoss({ brain, hallway, sound }): { element, disturb(source): void }` y `createToy(id, { onDisturb, sound }): HTMLElement`.

- [ ] **Step 1:** `game-designer` escribe en `docs/design/jefe.md` al menos 20 frases, 6 o más por fuente, según el tono de la sección 6.
- [ ] **Step 2: Prueba unitaria que falla**

```js
let t = 0;
const brain = createBossBrain({ lines: bossLines, now: () => t, random: () => 0 });
const first = brain.react('cans');
assert.ok(first);
t = 3999;
assert.equal(brain.react('forbidden'), null);
const poked = brain.react('poke'); // tocarlo no espera
assert.ok(poked);
assert.notEqual(brain.react('poke'), poked); // nunca dos seguidas iguales
t = 3999 + 4000;
assert.ok(brain.react('cans'));
assert.ok(new Set(Object.values(bossLines).flat()).size >= 20);
```

- [ ] **Step 3: Pruebas e2e que fallan:** 25 burbujas, reventar todas las rellena; el botón prohibido cambia su frase; cada golpe tira una de 6 latas y el séptimo las rellena; con el jefe visible el bocadillo sale junto a él y, si no, en `.edge-bubble` sin solaparse con `#controls`; desaparece solo y el jefe vuelve a dormir; arrastrar sobre un juguete no lo activa.
- [ ] **Step 4:** Ejecutar ambas; esperado: FAIL. **Step 5:** Implementar; bocadillo de 3 s, sueño a los 6 s, `aria-live="polite"`. **Step 6:** `npm test` y e2e PASS. Commit `feat(portal): jefe y juguetes`.

### Task 9: Datos de la Pokédex

**Files:** Create `games/portal/tools/build-pokedex.mjs`, `games/portal/pokedex/{search.js,data/index.json,data/gen-1.json … gen-9.json}`, `tests/portal/pokedex.test.mjs`.

**Interfaces:**

- `index.json`: `{ total: 1025, types: { electric: 'Eléctrico', … }, species: [{ n, name, types: string[], gen }] }`.
- `gen-N.json`: `{ "25": { genus, h, w, text, abilities: string[], evo: number[][] } }`; `h` en metros, `w` en kilos, `evo` por etapas (`[[172],[25],[26]]`). Las claves sin texto español no existen.
- Produces `searchSpecies(species, { query = '', type = 'all', gen = 'all' }): Species[]`.

- [ ] **Step 1: Pruebas que fallan**

```js
assert.equal(index.total, 1025);
assert.deepEqual(
  index.species.map((s) => s.n),
  Array.from({ length: 1025 }, (_, i) => i + 1),
);
assert.equal(Object.keys(index.types).length, 18);
assert.deepEqual(index.species[24], { n: 25, name: 'Pikachu', types: ['electric'], gen: 1 });
assert.deepEqual(gens[1]['25'].evo, [[172], [25], [26]]);
assert.equal(gens[1]['25'].h, 0.4);
assert.equal(searchSpecies(index.species, { query: 'flabebe' })[0].n, 669);
assert.equal(searchSpecies(index.species, { query: '025' })[0].n, 25);
assert.equal(searchSpecies(index.species, { gen: 1 }).length, 151);
// cada especie tiene ficha en su generación y cada número de evo existe
```

- [ ] **Step 2:** `node --test tests/portal/pokedex.test.mjs`; esperado: FAIL.
- [ ] **Step 3:** Implementar el generador: especie, variedad por defecto, cadena evolutiva, tipos y habilidades de `https://pokeapi.co/api/v2`. Máximo 8 peticiones a la vez, 3 reintentos, caché en el directorio temporal del sistema y sin datos personales en las cabeceras. Idioma `es`, último texto disponible, sin saltos ni guiones blandos. Si falta el nombre español se usa el oficial inglés, por ser nombre propio. Escribe todo al final: un fallo no deja datos a medias y sale con código 1.
- [ ] **Step 4:** Ejecutarlo una vez, prueba en PASS y anotar el tamaño de los JSON. Commit `feat(portal): datos de la Pokédex`.

### Task 10: La Pokédex del jefe

**Files:** Create `games/portal/pokedex/{index.js,pokedex.css}`. Modify `main.js`, `games/portal/{entrance,boss}.js`, `tests/portal.spec.mjs`.

**Interfaces:** Produces `mountPokedex({ pockets: SVGGElement[], controls: HTMLElement, onTake(): void, sound }): void`. `main.js` la importa con `import()` solo si `POKEDEX_ENABLED`; el módulo añade su CSS y sus botones. Los datos se piden al abrir.

- [ ] **Step 1: Pruebas que fallan.** `raw.githubusercontent.com` simulado con `page.route`.
  - Sacarla con clic, arrastre táctil o de ratón y Enter; abre el diálogo. Antes no se pidió ningún JSON.
  - Al cerrar: botón "Pokédex" en `#controls`, los dos bolsillos vacíos, también tras recargar. "Devolver al jefe" lo revierte.
  - En el mostrador, sin nombre, se abre y `#hallway` sigue `inert`.
  - Contador "1025 Pokémon" y como máximo 80 `.dex-row` en el DOM; desplazarse al final muestra Pecharunt.
  - Buscar `pikachu` deja 1; su ficha muestra "Pokémon Ratón", "Eléctrico", "0,4 m"; pulsar Raichu cambia la ficha; anterior y siguiente funcionan y se desactivan en 1 y 1025.
  - `respuesta lenta`: con `gen-1.json` retrasado, abrir 25 y luego 1025 deja Pecharunt.
  - Imágenes con 404 muestran `.dex-silhouette`. JSON con 500 muestra "Reintentar", que funciona.
  - El pie contiene "Datos de PokéAPI. Pokémon es marca de Nintendo, Creatures y GAME FREAK. Web no oficial".
  - `desactivada`: interceptando `config.js` con `POKEDEX_ENABLED = false` no hay texto "Pokédex" ni peticiones a `/pokedex/`.
- [ ] **Step 2:** Ejecutar; esperado: FAIL.
- [ ] **Step 3:** Implementar. Filas de altura fija con ventana de desplazamiento, `aria-setsize` y `aria-posinset`. Imágenes de `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/<n>.png` en la lista y `…/pokemon/other/official-artwork/<n>.png` en la ficha, con `loading="lazy"` y `referrerpolicy="no-referrer"`.
- [ ] **Step 4:** Suite e2e PASS. Commit `feat(portal): Pokédex del jefe`.

### Task 11: Aceptación

**Files:** Create `tests/portal/budget.test.mjs`. Modify `tests/portal.spec.mjs`, `AGENTS.md` (estructura y comando del generador).

- [ ] **Step 1:** Prueba de peso: sumar `index.html`, `style.css`, `main.js`, `games/scores.js`, los módulos de `games/portal/` y `assets/` tras `gzipSync`, y las WOFF2 en bruto, sin `pokedex/` ni `tools/`; menor de `300 * 1024`.
- [ ] **Step 2:** Prueba e2e de teclado de principio a fin: timbre, nombre, entrar, plano, jugar, cerrar, juguete y Pokédex, sin ratón.
- [ ] **Step 3:** `qa-tester` recorre el portal en 360x740, 740x360, 1366x768 y 1920x1080, guarda capturas en `reports/screenshots/`, revisa contraste y zonas táctiles, y mide una traza de desplazamiento en móvil simulado sin tareas largas de más de 50 ms.
- [ ] **Step 4:** `code-reviewer` revisa la rama contra la spec. Corregir los hallazgos, cada uno con su prueba.
- [ ] **Step 5:** `npm run lint`, `npm test` y `npm run test:e2e` PASS; `npx prettier --check` PASS en los archivos tocados. Commit `test(portal): aceptación del salón`. Sin `push`.
