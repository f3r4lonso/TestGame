# Caja de objetos perdidos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un botón «Objetos perdidos» abre una caja con 7 objetos (3 juegos y 4 juguetes); Truco y Solitario salen del
pasillo, la Pokédex sale del bolsillo del jefe y el walkman pone música que sigue por el salón.

**Architecture:** `games/portal/lost/box.js` es un diálogo modal que se importa de forma dinámica al pulsar el botón;
los juegos se abren con el `openGame` de `main.js` y cada juguete es un módulo que la caja importa al sacarlo. La lógica
sin DOM (datos, física del laberinto, cinta del walkman, respuestas de la bola 8) va en módulos propios con tests
`node --test`.

**Tech Stack:** JS vanilla en módulos ES, SVG en módulos JS, Web Audio, canvas, `<dialog>`, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-objetos-perdidos-design.md`

## Global Constraints

- Sin dependencias nuevas ni build. Textos en español; todo texto variable con `textContent`.
- Primera carga < 300 KB (gzip): nada de `games/portal/lost/` entra por importación estática desde `main.js`.
- Sin errores de consola; jugable en escritorio y móvil, con teclado y lector de pantalla.
- Frases del jefe: tono de `docs/design/jefe.md`, ≤ 80 caracteres, sin emojis ni onomatopeyas deletreables.
- Arte genérico y original: ni walkman, ni bola 8, ni laberinto de una marca concreta.
- Zonas: `game-designer` → `docs/**`; `art-director` → `games/**/assets/**`, `style.css`; `gameplay-dev` → `games/**`,
  `main.js`, `index.html`; `qa-tester` → `tests/**`. Nadie edita fuera de su zona.
- `npm run lint` sin errores y `npm test` en verde antes de dar una tarea por hecha.

## Review Focus

1. Pulsar play con el sonido apagado de serie: el sonido se enciende, `#btn-sound` pasa a `aria-pressed="true"` y suena
   (tests en Tarea 3 y en el e2e de la Tarea 7).
2. Abrir un juego con el walkman sonando y volver: se pausa al entrar y se reanuda al salir; si se pausó a mano, no se
   reanuda (Tarea 3, `deck` y e2e Tarea 7).
3. Pokédex apagada (`POKEDEX_ENABLED = false`): la caja tiene 6 objetos y no hay rastro (Tarea 2 `availableObjects`,
   e2e Tarea 7).
4. Bola del laberinto a mucha velocidad contra una pared fina: no la atraviesa (Tarea 4).
5. Escape o Atrás con la Pokédex abierta encima de la caja: vuelve a la caja, no cierra las dos (e2e Tarea 7).

---

## Fase 1 (en paralelo): copia, arte y tests unitarios en rojo

### Task 1: Copia del jefe, de la bola 8 y de las etiquetas (`game-designer`)

**Files:**
- Modify: `docs/design/jefe.md`

**Interfaces:**
- Produces: secciones nuevas en `jefe.md` que la Tarea 6 copia tal cual a `boss-lines.js` y la Tarea 5 a
  `eight-ball.js`.

- [ ] **Step 1:** Reescribir `pokedex` (7 frases) y `pokedexBack` (5): ahora la Pokédex es de Pablo, que se la dejó; el
  jefe la custodia en la caja, no en su bolsillo. Quitar las referencias al bolsillo de la tabla de tiempos.
- [ ] **Step 2:** Añadir una sección por fuente nueva, 5 frases cada una, que pueden aludir al dueño sin burlarse:
  `lost-truco` (mazo del Tato), `lost-solitaire` (baraja de la abuela Beba), `lost-cubo` (el gaspacho se lo olvidó una
  vez), `lost-eight` (bola 8 de Madame Zulema, vidente que no lo vio venir), `lost-maze` (laberinto del Minotauro),
  `lost-walkman` (walkman del Morry). Más `lost-open` (5 frases al abrir la caja). Todas contestan siempre, como `poke`.
- [ ] **Step 3:** Añadir «Respuestas de la bola 8»: exactamente 20, voz del jefe (vagas, gruñonas, absurdas), ≤ 60
  caracteres para que quepan en el triángulo, mezcla de síes, noes y evasivas.
- [ ] **Step 4:** Commit `docs(jefe): frases de la caja de objetos perdidos`.

### Task 2: Arte de la caja y de los objetos (`art-director`)

**Files:**
- Create: `games/portal/lost/assets/lost-art.js`

**Interfaces:**
- Produces (todas son cadenas SVG completas, `aria-hidden` lo pone quien las inserta):
  - `lostIcon` — icono 24×24 para la barra (trazo como los de `index.html`, sin relleno de color propio).
  - `boxArt` — interior de caja de cartón, `viewBox="0 0 400 300"`, fondo para los objetos revueltos.
  - `objectArt` — `{ truco, solitaire, cubo, pokedex, eight, maze, walkman }`, cada uno con su propio `viewBox`
    cuadrado `0 0 120 120`, ligeramente girado/revuelto queda a cargo de CSS.
  - `tagArt` — etiqueta de cartón con cordel, `viewBox="0 0 120 40"` (el texto lo pone el DOM encima).
  - `walkmanArt` — walkman grande `viewBox="0 0 320 200"` con `<g data-reel="left">` y `<g data-reel="right">`
    centrados en su eje (para girarlos con CSS) y `<g data-tape-side>` vacío para la letra A/B.
  - `eightBallArt` — bola grande `viewBox="0 0 240 240"` con `<g data-window>` vacío en el centro (ventana del
    triángulo).
  - `MAZE_COLORS` — `{ board, wall, hole, ball, shine }` en hex, para el canvas del laberinto.
- Paleta y trazos según `docs/art/style-guide.md`. Genérico y original.

- [ ] **Step 1:** Dibujar y exportar lo anterior.
- [ ] **Step 2:** `npm run lint` sin errores.
- [ ] **Step 3:** Commit `feat(art): arte de la caja de objetos perdidos`.

### Task 3T: Tests unitarios en rojo (`qa-tester`)

Escribe los tests de las Tareas 3–6 contra las interfaces de abajo; deben fallar (módulo inexistente o aserción) hasta
que se implementen. Cada archivo nuevo, o ampliación del existente:

- `tests/portal/sound.test.mjs` (ampliar): ver Tarea 3, Step «tests».
- `tests/portal/walkman.test.mjs`: ver Tarea 3.
- `tests/portal/maze.test.mjs`: ver Tarea 4.
- `tests/portal/eight-ball.test.mjs`: ver Tarea 5.
- `tests/portal/lost-objects.test.mjs`, `catalog.test.mjs`, `layout.test.mjs`, `boss-brain.test.mjs`,
  `budget.test.mjs` (ampliar): ver Tarea 6.

- [ ] **Step 1:** Escribir todos.
- [ ] **Step 2:** `npm test` → los nuevos fallan por la razón esperada; los antiguos que no se tocan siguen en verde.
- [ ] **Step 3:** Commit `test(portal): tests de la caja de objetos perdidos (en rojo)`.

---

## Fase 2 (en paralelo, tras la Fase 1): implementación

### Task 3: Sonido compartido y walkman (`gameplay-dev` A)

**Files:**
- Modify: `games/portal/sound.js`
- Create: `games/portal/lost/walkman-music.js` (temas y secuenciador, sin DOM)
- Create: `games/portal/lost/walkman.js` (juguete y minirreproductor)
- Test: `tests/portal/sound.test.mjs`, `tests/portal/walkman.test.mjs` (de la Tarea 3T)

**Interfaces:**
- Produces en `sound.js` (además de lo actual, `toggle` también avisa):
  - `setOn(on: boolean): boolean` — guarda con `setSound`, crea/reanuda el contexto si `on` (lo llama un gesto),
    avisa a los oyentes; devuelve el estado.
  - `onChange(fn: (on: boolean) => void): () => void` — se suscribe; devuelve la baja.
  - `context(): AudioContext | null` — el contexto compartido (lo crea si está encendido y ya hubo gesto).
- Produces en `walkman-music.js`:
  - `TAPE: { A: Track[], B: Track[] }`, 2 temas por cara, `Track = { title: string, bpm: number, voices: ... }`
    (formato libre). Temas originales.
  - `createDeck({ getContext: () => AudioContext | null, now? })` →
    `{ play(), pause(), flip(), skip(dir: 1 | -1), suspend(), restore(), state(): { side: 'A'|'B', track: 0|1, playing: boolean, suspended: boolean } , onChange(fn) }`.
    `suspend()` pausa y recuerda que sonaba; `restore()` solo reanuda si la pausa vino de `suspend`. `flip()` pasa
    a la otra cara en el tema 0 y sigue en el mismo estado de reproducción. Sin contexto, `play()` no lanza.
- Produces en `walkman.js`:
  - `createWalkman({ sound, controls: HTMLElement, onOpen: (trigger) => void })` →
    `{ mount(container: HTMLElement): void, unmount(): void, suspend(): void, restore(): void }`.
  - `play` desde la UI: si `!sound.isOn()` llama `sound.setOn(true)` antes de sonar.
  - Si `sound.onChange(false)` llega sonando: `deck.pause()` (no `suspend`).
  - `unmount()` con la cinta sonando deja en `controls` un botón `#btn-walkman` (`data-at-desk`, `push push-icon`,
    `aria-label="Walkman: pausar"` / `"Walkman: reanudar"`) y un segundo clic largo no hace falta: un botón pausa/reanuda
    y otro `#btn-walkman-open` llama `onOpen`. Al pausar con el walkman guardado, los dos botones desaparecen.
  - UI: botones reales `Reproducir/Pausa`, `Rebobinar`, `Avanzar`, `Dar la vuelta`; título del tema en una región
    `aria-live="polite"`; carretes de `walkmanArt` giran con la clase `.playing` (sin giro con reduced motion).
  - Su CSS va en `games/portal/lost/lost.css` (lo crea la Tarea 6); añade un bloque `/* walkman */` al final.

- [ ] **Step 1 (tests, ya escritos en 3T):** `sound.test.mjs`: `setOn(true)` con sonido apagado guarda `'1'`, crea
  un solo contexto y avisa `true` a `onChange`; `toggle()` avisa; la baja de `onChange` deja de avisar; `context()`
  devuelve el mismo objeto que usa `play`. `walkman.test.mjs` con contexto falso: `TAPE.A.length === 2 && TAPE.B.length === 2`
  y los 4 títulos distintos; `play()` programa osciladores; `pause()` deja de programar; `suspend()`+`restore()`
  reanuda; `pause()`+`suspend()`+`restore()` sigue pausado; `flip()` cambia `side` y pone `track` a 0; `skip(1)` en el
  último tema de la cara vuelve al 0.
- [ ] **Step 2:** `npm test` → fallan.
- [ ] **Step 3:** Implementar `sound.js`, luego `walkman-music.js` (secuenciador con lookahead programando notas en
  `context.currentTime`, sin `setInterval` de alta frecuencia: un temporizador de ~100 ms programa 200 ms por delante).
- [ ] **Step 4:** Implementar `walkman.js`.
- [ ] **Step 5:** `npm test` y `npm run lint` en verde.
- [ ] **Step 6:** Commit `feat(portal): walkman y sonido compartido`.

### Task 4: Laberinto de bolita (`gameplay-dev` B)

**Files:**
- Create: `games/portal/lost/maze-physics.js` (sin DOM)
- Create: `games/portal/lost/maze.js` (juguete: canvas, entrada, niveles)
- Modify: `games/portal/storage.js`
- Test: `tests/portal/maze.test.mjs`, `tests/portal/storage.test.mjs`

**Interfaces:**
- Produces en `maze-physics.js`:
  - `LEVELS: string[][]` — al menos 5 niveles en ASCII: `#` pared, `.` suelo, `S` salida de la bola, `O` agujero.
  - `createMaze(level: string[]) → { cols, rows, walls: Set<string>, start: {x,y}, hole: {x,y} }` (coordenadas en
    celdas, centro de celda = `i + 0.5`).
  - `createBall(maze) → { x, y, vx, vy, won: false }`.
  - `step(maze, ball, tilt: { x: number, y: number }, dt: number) → ball` — `tilt` en [-1, 1]; aceleración
    proporcional, rozamiento, rebote amortiguado en paredes, radio 0.3 celdas, subpasos para que nunca atraviese una
    pared (velocidad máxima limitada a < 1 celda por subpaso); `won` cuando el centro está a < 0.35 del agujero.
- Produces en `maze.js`: `mount(container, { sound }) → { destroy() }`.
  - Entrada: arrastre con puntero (inclinación = desplazamiento desde el punto de agarre), flechas/WASD, y giroscopio
    (`deviceorientation`) tras un botón «Usar inclinación del móvil» que, en iOS, llama a
    `DeviceOrientationEvent.requestPermission()` en el gesto. Botón visible solo si existe `DeviceOrientationEvent`.
  - Al ganar un nivel pasa al siguiente; al acabar el último muestra el tiempo total y el mejor.
  - `requestAnimationFrame` se para en `destroy()` y con la pestaña oculta.
  - Colores de `MAZE_COLORS` (Tarea 2). Sin sacudidas con reduced motion.
- Produces en `storage.js`: `getMazeBest(): number | null` y `setMazeBest(ms: number): void` (clave local
  `sma_portal_maze_best`; valores no finitos o ≤ 0 → `null`).

- [ ] **Step 1 (tests de 3T):** `maze.test.mjs`: todos los `LEVELS` tienen exactamente un `S` y un `O`, están cerrados
  por paredes y el agujero es alcanzable (BFS); con `tilt {x:1,y:0}` la bola gana `vx > 0`; tras 5 s de `step` contra
  una pared a máxima inclinación la bola sigue en una celda de suelo; con `dt` grande (0.5 s) no atraviesa una pared de
  una celda; colocada en el agujero, `won === true`. `storage.test.mjs`: `setMazeBest(12345)` → `getMazeBest() === 12345`;
  basura guardada → `null`.
- [ ] **Step 2:** `npm test` → fallan.
- [ ] **Step 3:** Implementar `maze-physics.js` y `storage.js`.
- [ ] **Step 4:** Implementar `maze.js` (CSS en bloque `/* laberinto */` de `lost.css`).
- [ ] **Step 5:** `npm test` y `npm run lint` en verde.
- [ ] **Step 6:** Commit `feat(portal): laberinto de bolita`.

### Task 5: Bola 8 mágica (`gameplay-dev` C)

**Files:**
- Create: `games/portal/lost/eight-ball.js`
- Test: `tests/portal/eight-ball.test.mjs`

**Interfaces:**
- Consumes: las 20 respuestas de `jefe.md` (Tarea 1), copiadas tal cual.
- Produces: `ANSWERS: string[]`; `pickAnswer(last: string | null, random = Math.random): string`;
  `mount(container, { sound }) → { destroy() }`.
  - UI: campo de pregunta opcional (`<input>` con etiqueta, nunca se envía ni se guarda), botón «Agitar», arrastrar la
    bola también agita; en móvil, agitar el teléfono (`devicemotion`, umbral de aceleración) si el permiso está
    concedido o no hace falta. Respuesta en `<g data-window>` de `eightBallArt` y en una región `aria-live`.
  - Animación de agitado y aparición lenta del triángulo; con reduced motion, aparece sin animación.

- [ ] **Step 1 (tests de 3T):** `ANSWERS.length === 20`, todas ≤ 60 caracteres y distintas; `pickAnswer(x)` nunca
  devuelve `x` (100 sorteos); `pickAnswer(null, () => 0) === ANSWERS[0]`.
- [ ] **Step 2:** `npm test` → fallan.
- [ ] **Step 3:** Implementar (CSS en bloque `/* bola 8 */` de `lost.css`).
- [ ] **Step 4:** `npm test` y `npm run lint` en verde.
- [ ] **Step 5:** Commit `feat(portal): bola 8 mágica`.

### Task 6: La caja, el pasillo, el plano y la Pokédex (`gameplay-dev` D, núcleo)

**Files:**
- Create: `games/portal/lost/objects.js`, `games/portal/lost/box.js`, `games/portal/lost/lost.css`
- Modify: `index.html` (botón), `main.js`, `games/portal/catalog.js`, `games/portal/layout.js`,
  `games/portal/floor-plan.js`, `games/portal/boss-brain.js`, `games/portal/boss-lines.js`,
  `games/portal/pokedex/index.js`, `games/portal/pokedex/panel.js`, `games/portal/README.md`
- Test: `lost-objects.test.mjs`, `catalog.test.mjs`, `layout.test.mjs`, `boss-brain.test.mjs`, `budget.test.mjs`

**Interfaces:**
- Consumes: `lost-art.js` (Tarea 2); frases (Tarea 1); `createWalkman` (Tarea 3), `mount` de `maze.js` y
  `eight-ball.js` (Tareas 4–5) por `import()` dinámico.
- Produces en `objects.js`:
  ```js
  export const lostObjects = [
    { id: 'truco', name: 'Mazo de truco', owner: 'el Tato', kind: 'game', gameId: 'truco' },
    { id: 'solitaire', name: 'Baraja francesa', owner: 'la abuela Beba', kind: 'game', gameId: 'solitaire' },
    { id: 'cubo', name: 'Cubo del gaspacho', owner: 'el gaspacho', kind: 'game', gameId: 'cubo' },
    { id: 'pokedex', name: 'Pokédex', owner: 'Pablo', kind: 'toy' },
    { id: 'eight', name: 'Bola 8 mágica', owner: 'Madame Zulema', kind: 'toy' },
    { id: 'maze', name: 'Laberinto de bolita', owner: 'el Minotauro', kind: 'toy' },
    { id: 'walkman', name: 'Walkman', owner: 'el Morry', kind: 'toy' },
  ];
  export function availableObjects({ pokedex }) // sin 'pokedex' si es false
  export function speechSource(id) // 'pokedex' para la Pokédex, `lost-${id}` para el resto
  ```
- Produces en `catalog.js`: truco y solitaire con `place: 'lost'`; `hallGames()` los excluye; `games` los conserva.
- `layout.js`: `about` pasa detrás de `battleship` (última de Mesa).
- `boss-brain.js`: `ALWAYS` incluye toda fuente que empiece por `lost-`.
- `boss-lines.js`: fuentes de la Tarea 1 copiadas tal cual.
- `floor-plan.js`: filas con `place === 'lost'` muestran «En objetos perdidos» en la meta, sin botón «Elegir»; «Jugar»
  cierra el plano y llama `openGame(game, document.getElementById('btn-lost'))` sin `hallway.goTo`; «Elige por mí»
  solo sortea juegos del pasillo (desactivado si no hay).
- `pokedex/index.js`: `export async function createPokedex({ sound }) → { open(trigger, onClose: () => void) }`. Sin
  bolsillos, sin `#btn-pokedex`, sin `sma_portal_pokedex`. `panel.js`: `createPanel({ onClose })`, botón único «Guardar
  en la caja» (`dex-give`), cerrar de cualquier forma llama `onClose`. Los `<g data-pocket>` de `boss-art.js` se quedan
  vacíos (no se tocan).
- `index.html`: `#btn-cubo` → `#btn-lost` (`data-at-desk`, `aria-haspopup="dialog"`, `title`/`aria-label`
  «Objetos perdidos», icono `lostIcon` en línea).
- `box.js`: `createLostBox({ brain, sound, controls, openGame, games, cube, pokedex: boolean })` →
  `{ open(trigger, focusId?: string), isOpen(), gameOpened(), gameClosed() }`.
  - `<dialog class="lost-box">` con `showModal`; título «Objetos perdidos»; `boxArt` de fondo; un `<button>` por objeto
    con `aria-label` «{name}. Lo perdió {owner}», su `objectArt` y su `tagArt` con «Perdido por {owner}».
  - Bocadillo del jefe asomado al borde con región `aria-live="polite"`: `brain.react('lost-open')` al abrir y
    `brain.react(speechSource(id))` al sacar un objeto; `pokedexBack` al guardar la Pokédex.
  - Juego: cierra la caja y llama `openGame(game, trigger)` (`cube` para el cubo, `games.find` para truco/solitaire).
  - Juguete: muestra la vista del objeto dentro del diálogo con botón «Guardar en la caja» que vuelve a la vista de
    caja y devuelve el foco al objeto. Pokédex: abre su panel encima (el diálogo de la caja sigue abierto) y al cerrarlo
    vuelve el foco al objeto.
  - Escape en la vista de un juguete vuelve a la caja; Escape en la caja la cierra.
  - Walkman: una sola instancia creada en el primer uso con `createWalkman({ sound, controls, onOpen: (t) => open(t, 'walkman') })`;
    `gameOpened()`/`gameClosed()` llaman `suspend()`/`restore()` si existe.
  - Carga `lost.css` con `<link>` (como `pokedex/index.js`) antes de mostrar nada.
- `main.js`: el botón importa `box.js` de forma dinámica en el primer clic y abre; `openGame` llama
  `box?.gameOpened()` y `onClose` del reproductor `box?.gameClosed()`; `#btn-sound` se sincroniza con
  `sound.onChange`; se quita el montaje de la Pokédex en bolsillos.

- [ ] **Step 1 (tests de 3T):** `lost-objects.test.mjs`: 7 objetos con ids y dueños exactos de arriba;
  `availableObjects({ pokedex: false })` no tiene `pokedex` (6); `speechSource('pokedex') === 'pokedex'`,
  `speechSource('maze') === 'lost-maze'`; toda fuente `lost-*` tiene ≥ 5 frases en `bossLines`, ≤ 80 caracteres,
  sin onomatopeyas (misma regla que `pokedex`). `catalog.test.mjs`: `hallGames()` no incluye truco ni solitaire;
  `games` sí, con `place: 'lost'`. `layout.test.mjs`: sin estaciones truco/solitaire; `about` sigue al final, detrás de
  `battleship`. `boss-brain.test.mjs`: `lost-maze` contesta dos veces seguidas sin esperar el hueco. `budget.test.mjs`:
  la expresión de «lo que carga después» incluye `games/portal/lost/`.
- [ ] **Step 2:** `npm test` → fallan.
- [ ] **Step 3:** `objects.js`, `catalog.js`, `layout.js`, `boss-brain.js`, `boss-lines.js`.
- [ ] **Step 4:** `pokedex/index.js` y `panel.js`.
- [ ] **Step 5:** `box.js`, `lost.css`, `index.html`, `main.js`, `floor-plan.js`; actualizar `games/portal/README.md`
  (caja, Pokédex sin bolsillo, Truco y Solitario fuera del pasillo).
- [ ] **Step 6:** `npm test` y `npm run lint` en verde; `npm start` y abrir la caja a mano sin errores de consola.
- [ ] **Step 7:** Commit `feat(portal): caja de objetos perdidos`.

---

## Fase 3: verificación y revisión

### Task 7: E2E y actualización de los existentes (`qa-tester`)

**Files:**
- Create: `tests/lost.spec.mjs`
- Modify: `tests/portal.spec.mjs`, `tests/cubo.spec.mjs`, auditorías de `tests/mobile-audit/` que buscan
  `.dex-pocket` o máquinas de truco/solitario.

- [ ] **Step 1:** `lost.spec.mjs` (escritorio y móvil): abrir desde mostrador y desde pasillo; 7 objetos con sus
  etiquetas; bocadillo del jefe al abrir y al sacar; truco, solitario y cubo abren la capa de juego y al cerrar vuelve
  al salón; bola 8 responde; laberinto se mueve con flechas; walkman: play con sonido apagado enciende `#btn-sound`,
  guardarlo sonando deja `#btn-walkman`, abrir un juego lo pausa y cerrarlo lo reanuda, apagar el sonido lo pausa;
  Pokédex se abre encima y Escape vuelve a la caja; con `POKEDEX_ENABLED` falso (como hacen los tests actuales) hay
  6 objetos; sin errores de consola. Navegación completa con teclado.
- [ ] **Step 2:** Adaptar los tests existentes: truco/solitaire ya no son máquinas (el plano los abre directo),
  `#btn-cubo` → `#btn-lost` + objeto «Cubo del gaspacho», bolsillos de la Pokédex → objeto de la caja.
- [ ] **Step 3:** `npm test` y `npm run test:e2e` en verde; jugar cada objeto a mano en navegador real y reportar.
- [ ] **Step 4:** Commit `test(portal): e2e de la caja de objetos perdidos`.

### Task 8: Revisión (`code-reviewer`) y arreglos

- [ ] **Step 1:** Revisión de toda la rama contra el spec: corrección, accesibilidad, presupuesto, seguridad
  (`textContent`), fugas (rAF, temporizadores, oyentes de `devicemotion`/`deviceorientation`, audio).
- [ ] **Step 2:** Los arreglos vuelven a la tarea dueña de cada archivo; se repiten `npm test`, `npm run lint` y e2e.
