# Senda Eterna MVP — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un roguelite de bucle propio, jugable en solitario dentro del salón, con expedición diaria y ranking arbitrado por el servidor.

**Architecture:** Toda la lógica vive en `games/senda/sim/`, módulos ES puros (sin DOM ni `Date`/`Math.random`) que avanzan en ticks fijos de 100 ms con un PRNG guardado en el estado. El navegador (`games/senda/game.js` + `render.js`) solo dibuja y traduce entradas en acciones; el servidor (`server/senda.mjs`) importa la misma simulación y vuelve a jugar el registro de acciones para puntuar.

**Tech Stack:** JS vanilla (módulos ES), canvas 2D, Node ≥ 24 (`node:test`, `node:sqlite`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-senda-eterna-mvp-design.md`

## Global Constraints

- Juego **original**: ningún nombre, carta, personaje, arte ni texto de Loop Hero. Interfaz en español.
- Sin dependencias nuevas. No escribir en `games/vendor/` ni `server/data/`.
- `games/senda/sim/**` no usa `window`, `document`, `Date`, `Math.random` ni `performance`: solo el PRNG del estado.
- Tick = 100 ms. El héroe avanza 1 casilla cada 5 ticks (0,5 s). Día = 24 casillas recorridas.
- Cuadrícula 21 × 12; bucle de 36–44 casillas; casilla 0 del camino = hoguera.
- Escalado de enemigos: `vida y daño × (1 + 0,12 × vuelta)`, vuelta empieza en 1.
- Jefe al llegar el contador de losetas a 40. Mano máx. 8. Inventario máx. 12. Peleas de hasta 5 enemigos.
- Recursos conservados: jefe derrotado 100 % (+bonus), retirada en hoguera 100 %, retirada fuera 60 %, muerte 30 %.
- Puntuación = recursos conservados + 500 si derrota al jefe + 10 × vuelta alcanzada.
- Carga sin errores de consola; jugable con ratón y táctil; `npm run lint` y `npm test` en verde.
- Textos de agentes o jugadores en el DOM con `textContent`, nunca `innerHTML`.

## Decisiones de game-lead (provisionales, el usuario puede cambiarlas)

- Multijugador fase 1 = asíncrono (semilla diaria + ranking). Estilo de arte = **vector plano** (coherente con el arte SVG del salón). Nombre de trabajo "Senda Eterna", id `senda`.
- Números iniciales de equilibrio (los afinará `game-designer` tras la primera prueba):

| Ficha            | Vida | Daño | Vel. (ataques/s) | Armadura | Rasgo |
| ---------------- | ---- | ---- | ---------------- | -------- | ----- |
| Guardiana        | 120  | 6    | 0,8              | 2        | Firmeza |
| Invocador        | 90   | 5    | 1,0              | 0        | Espíritus (15 vida, 3 daño, 1,0 vel.) |
| Polilla de Ceniza| 10   | 2    | 1,5              | 0        | evasión 20 % |
| Sapo Bilioso     | 30   | 3    | 0,5              | 1        | al morir: veneno de 1 daño por segundo durante 3 s |
| Esqueleto Errante| 18   | 4    | 0,8              | 0        | revive 1 vez al 30 % |
| Lobo de Brea     | 20   | 5    | 1,0              | 0        | ataca primero |
| Espectro de Faro | 15   | 6    | 0,9              | 0        | ignora armadura |
| El Cosechador    | 400  | 12   | 0,7              | 3        | al 50 %: invoca 2 Esqueletos (una vez) |

- Botín por enemigo derrotado: 60 % carta, 35 % objeto; recursos = 2 (Polilla), 4 (Sapo, Esqueleto, Lobo, Espectro), 50 (jefe). Élite: 5 % + 1 % por vuelta, +50 % vida, carta garantizada.
- Retirarse solo fuera de combate. Huerto: cada día 15 % de Lobo en una casilla de camino adyacente. Faro: tras 5 días colocado, cada día 25 % de Espectro en una casilla de camino adyacente. Nido adyacente a una Torre Rota no genera.

## Review Focus

1. Colocar una carta en casilla inválida (ocupada, hoguera, fuera de la cuadrícula, tipo equivocado) → se rechaza y la carta sigue en la mano. Test en Task 3.
2. Registro de acciones manipulado (índices fuera de rango, `t` no creciente, `t` enorme, tipos desconocidos, > 64 KB) → el servidor responde 400/422 sin colgarse ni puntuar. Test en Task 8.
3. Pestaña oculta o fotograma de 10 s → la interfaz ejecuta como mucho 20 ticks por fotograma (×2 → 40) y nunca “salta” la partida. Test en Task 7.
4. Mano o inventario llenos → el elemento más viejo se convierte en recursos, sin perder el nuevo. Test en Tasks 3 y 6.
5. El héroe muere durante el jefe o con veneno fuera de combate → la partida termina como muerte (30 %) y no acepta más acciones. Test en Task 6.

---

### Task 1: Esqueleto, PRNG y generación del bucle

**Files:**
- Create: `games/senda/sim/rng.js`, `games/senda/sim/loop-map.js`
- Create: `tests/senda/map.test.mjs`
- Modify: `eslint.config.mjs` (bloque `files: ['games/senda/**/*.js']` con `sourceType: 'module'`), `package.json` (añadir `tests/senda/*.test.mjs` al script `test`)

**Interfaces:**
- Produces: `nextFloat(state) -> number` en [0,1) (usa y actualiza `state.rng`, uint32, mulberry32); `nextInt(state, n) -> int` en [0,n); `seedFrom(text) -> uint32` (FNV-1a).
- Produces: `generateLoop(seed: uint32) -> { width: 21, height: 12, path: Array<{x,y}> }`; `path[0]` es la hoguera; casillas consecutivas (y la última con la primera) son vecinas ortogonales.

- [ ] **Step 1: Tests que fallan** en `tests/senda/map.test.mjs`:
  - `misma semilla, mismos números`: dos estados `{rng: 42}` dan las mismas 100 tiradas; `{rng: 43}` da otras.
  - `el bucle es cerrado y válido` para semillas 1..200: longitud entre 36 y 44, todas dentro de 21×12, sin repetidas, cada par consecutivo (incluido último→primero) a distancia Manhattan 1, y ninguna casilla del camino toca ortogonalmente a otra del camino salvo sus dos vecinas en la secuencia (sin “pasillos dobles”).
  - `deterministico`: `generateLoop(7)` deep-equal a sí mismo.
- [ ] **Step 2:** `npm test` → falla (módulos inexistentes).
- [ ] **Step 3: Implementar.** Generación sugerida: partir de un rectángulo aleatorio y deformarlo empujando segmentos hacia fuera/dentro con el PRNG, validando las reglas del test; reintentar con la siguiente tirada si no cumple.
- [ ] **Step 4:** `npm test` y `npm run lint` → pasan.
- [ ] **Step 5: Commit** `feat(senda): PRNG con semilla y generador del bucle`

### Task 2: Estado de la partida, avance, vueltas y días

**Files:**
- Create: `games/senda/sim/data.js` (tablas de héroes, enemigos, cartas y constantes de Global Constraints y Decisiones), `games/senda/sim/run.js`, `games/senda/sim/index.js` (reexporta la API pública)
- Create: `tests/senda/run.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces: `createRun({ seed: uint32, hero: 'guardiana'|'invocador' }) -> RunState` serializable con `JSON` (sin funciones ni clases). Campos mínimos: `seed, rng, tick, map, heroId, hero{hp,maxHp,dmg,speed,armor,evasion,vamp,...}, pos (índice en path), step (0–4), lap, day, tilesWalked, board (Map serializado como objeto "x,y" → {card, placedDay}), hand[], inventory[], equipment{weapon,armor,shield,ring}, resources, bossCounter, fight|null, status: 'running'|'won'|'retreated'|'dead', log[]`.
- Produces: `tick(state) -> void` (avanza 100 ms); `applyAction(state, action) -> { ok: true } | { ok: false, error: string }`. Las acciones de este task: ninguna todavía (devuelve error `'acción desconocida'`).

- [ ] **Step 1: Tests que fallan:**
  - `avanza una casilla cada 5 ticks`: tras 5 ticks `pos === 1`; tras 4, `pos === 0`.
  - `pasar por la hoguera cura 20 % y suma vuelta`: con `hero.hp = 50`, `maxHp = 120`, al completar `path.length` casillas `lap === 2` y `hp === 74`.
  - `un día cada 24 casillas`: tras 24×5 ticks `day === 2`.
  - `RunState es JSON puro`: `structuredClone(JSON.parse(JSON.stringify(s)))` deep-equal `s`.
  - `determinismo`: dos partidas con misma semilla tras 3000 ticks son deep-equal.
- [ ] **Step 2:** `npm test` → falla.
- [ ] **Step 3: Implementar** `createRun`, `tick`, `applyAction` en `run.js`; `tick` no hace nada si `status !== 'running'` ni avanza si `fight` existe.
- [ ] **Step 4:** `npm test` → pasa.
- [ ] **Step 5: Commit** `feat(senda): estado de la expedición, vueltas y días`

### Task 3: Cartas, colocación, apariciones, sinergias y contador del jefe

**Files:**
- Create: `games/senda/sim/cards.js`; Modify: `run.js`, `data.js`
- Create: `tests/senda/cards.test.mjs`

**Interfaces:**
- Consumes: Task 2.
- Produces: acción `{ type: 'place', card: handIndex, x, y }`; `addCard(state, cardId)` (respeta mano 8: si llena, descarta la más vieja y suma 1 recurso); `heroStats(state) -> {maxHp, dmg, speed, armor, evasion, vamp, regen}` (base + losetas + equipo; lo usarán Tasks 4–6); `enemiesAt(state, pathIndex) -> Enemy[]`.
- Reglas: las 10 cartas y la Muralla/Huerto+Lago de la spec §3.3, más las de “Decisiones”. Camino: solo sobre casilla de camino libre que no sea la hoguera. Paisaje: solo casilla libre fuera del camino y ortogonal o diagonalmente adyacente a él. Especial: Campana sobre camino libre; Hoguera Menor sobre camino libre a ≥ 5 casillas de la hoguera; Olvido sobre cualquier loseta (la quita, no resta al contador). Toda colocación válida suma 1 a `bossCounter`, salvo Olvido.
- Apariciones: al empezar cada día, cada loseta generadora tira su probabilidad y añade enemigos (nivel = vuelta) a su casilla (máx. 3 por casilla).
- Al llegar `bossCounter` a 40: el jefe espera en la hoguera y pelea al llegar el héroe.

- [ ] **Step 1: Tests que fallan** (estados preparados a mano con `createRun` + `addCard`):
  - `colocar en casilla inválida se rechaza` (ocupada, hoguera, fuera de la cuadrícula, paisaje sobre camino, camino fuera del camino, paisaje no adyacente): `ok === false` y `hand` sin cambios.
  - `mano llena descarta la más vieja`: añadir 9 cartas → `hand.length === 8`, la primera ya no está, `resources === 1`.
  - `Huerto suma 2 de vida máx y 4 junto a agua`; `3 Torres en línea dan +3 armadura extra (Muralla)`; `Nido junto a Torre no genera` (100 días sin enemigos).
  - `Olvido quita la loseta y no resta al contador`.
  - `40 losetas invocan al jefe`: tras la 40.ª colocación hay un jefe esperando en `path[0]`.
- [ ] **Step 2:** `npm test` → falla. **Step 3:** implementar. **Step 4:** `npm test` → pasa.
- [ ] **Step 5: Commit** `feat(senda): cartas, losetas, sinergias y contador del jefe`

### Task 4: Combate automático, criaturas, élites y jefe

**Files:**
- Create: `games/senda/sim/combat.js`; Modify: `run.js`
- Create: `tests/senda/combat.test.mjs`

**Interfaces:**
- Consumes: `heroStats`, `enemiesAt` (Task 3).
- Produces: al entrar el héroe en una casilla con enemigos, `state.fight = { enemies: Enemy[], allies: Ally[], timers }` con los enemigos de esa casilla y de las casillas de camino adyacentes (máx. 5). `Enemy = { id, kind, hp, maxHp, dmg, speed, armor, evasion, elite, flags }`. Cada tick resta 0,1 s a los temporizadores; quien llega a 0 ataca a un objetivo vivo (enemigos: al héroe salvo que haya aliados, que se reparten por PRNG). Daño = `max(1, dmg - armadura)` salvo “ignora armadura”; evasión con PRNG.
- Produces: `onKill(state, enemy)` (botín de “Decisiones”: carta, objeto vía hook `rollItem` que Task 6 implementa; mientras tanto, solo cartas y recursos). Al acabar la pelea `fight = null`; si el héroe llega a 0 → `status = 'dead'`.

- [ ] **Step 1: Tests que fallan:** `Lobo ataca primero`; `Esqueleto revive una vez al 30 %`; `Espectro ignora la armadura`; `Polilla esquiva ~20 %` (1000 golpes, entre 15 % y 25 %); `Sapo envenena al morir y el veneno puede matar fuera de combate → status 'dead'`; `Cosechador invoca 2 Esqueletos al bajar del 50 %, solo una vez`; `élite tiene +50 % vida`; `pelea con 7 enemigos cerca toma solo 5`; `derrotar al jefe → status 'won'`.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** pasa.
- [ ] **Step 5: Commit** `feat(senda): combate automático, criaturas y jefe`

### Task 5: Héroes y habilidades activas

**Files:**
- Create: `games/senda/sim/heroes.js`; Modify: `combat.js`, `run.js`
- Create: `tests/senda/heroes.test.mjs`

**Interfaces:**
- Consumes: Task 4.
- Produces: acción `{ type: 'skill' }` (solo en combate y con recarga a 0; si no, `ok:false`). `state.skill = { cooldown: ticksRestantes }`.
- Guardiana: +1 Firmeza por golpe recibido (máx. 10), +1 armadura por carga. *Contragolpe* (recarga 200 ticks): daño = `dmg × cargas` al enemigo con más vida, Firmeza a 0.
- Invocador: cada 3 muertes enemigas levanta un Espíritu aliado (máx. 3, persisten entre peleas hasta morir). *Ofrenda* (recarga 250 ticks): elimina todos los Espíritus y cura 15 % de vida máx. por cada uno.

- [ ] **Step 1: Tests que fallan:** `Firmeza sube con los golpes y topa en 10`; `Contragolpe gasta la Firmeza y hace dmg×cargas`; `habilidad en recarga o fuera de combate se rechaza`; `3 muertes levantan un Espíritu, máximo 3`; `Ofrenda con 2 Espíritus cura 30 %`.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** pasa.
- [ ] **Step 5: Commit** `feat(senda): Guardiana e Invocador con habilidades`

### Task 6: Equipo, fin de la expedición, puntuación y repetición

**Files:**
- Create: `games/senda/sim/items.js`, `games/senda/sim/replay.js`; Modify: `run.js`, `combat.js`, `index.js`
- Create: `tests/senda/items.test.mjs`, `tests/senda/replay.test.mjs`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces: `rollItem(state, level) -> Item` (`{ id, slot: 'weapon'|'armor'|'shield'|'ring', level, stats: {dmg?, maxHp?, armor?, speed?, evasion?, vamp?} }`, 1–3 propiedades, magnitudes que escalan con el nivel); inventario 12 (si lleno, el más viejo → `level` recursos).
- Produces: acciones `{ type: 'equip', item: invIndex }` (el equipado anterior vuelve al inventario) y `{ type: 'retreat' }` (rechazada en combate; aplica 100 % en hoguera — `pos === 0 && step === 0` — o 60 % fuera).
- Produces: `finalScore(state) -> { kept, score }` según Global Constraints (muerte 30 %, jefe 100 % + 500).
- Produces: `simulate({ seed, hero, actions, maxTicks = 54000 }) -> { state, score } | { error }`: `actions` es `Array<{ t: int, type, ... }>` con `t` no decreciente; aplica cada acción justo antes de ejecutar el tick `t`; corta en `maxTicks` (cuenta como muerte). Una acción rechazada → `{ error }`.

- [ ] **Step 1: Tests que fallan:** `equipar intercambia con el hueco`; `inventario lleno convierte el más viejo en recursos`; `retirarse en combate se rechaza`; `retirada fuera de hoguera conserva 60 %`; `muerte conserva 30 % y no acepta acciones`; `jefe derrotado suma 500 y 10 × vuelta`; `simulate es determinista` (mismo registro → misma puntuación y estado); `simulate rechaza t decreciente, tipo desconocido e índice fuera de rango`.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** pasa.
- [ ] **Step 5: Commit** `feat(senda): equipo, retirada, puntuación y repetición`

### Task 7: Interfaz jugable en solitario

**Files:**
- Create: `games/senda/index.html`, `games/senda/game.js`, `games/senda/render.js`, `games/senda/clock.js`, `games/senda/style.css`
- Create: `tests/senda/clock.test.mjs`, `tests/senda.spec.mjs`

**Interfaces:**
- Consumes: `games/senda/sim/index.js`; `window.Scores` (`<script src="../scores.js">`; `Scores.add('senda', name, score, note)` y `Scores.showResult('senda', score, note)`).
- Produces: `ticksForFrame(elapsedMs, speed: 0|1|2, carryMs) -> { ticks, carryMs }` en `clock.js` (pura): 100 ms por tick a ×1, 50 ms a ×2, 0 en pausa; máximo 20 ticks/fotograma (40 a ×2) y descarta el exceso.
- Pantalla según boceto de spec §6: pantalla de inicio (elegir héroe, “Expedición libre” y “Expedición del día”), canvas con camino/losetas/héroe/enemigos (formas simples, losetas de 32 px lógicos escaladas en entero), barra de vuelta/día/contador del jefe, mano, equipo + inventario, botones pausa/×1/×2/habilidad (con recarga)/retirarse, ventana de combate. Móvil vertical: mano abajo, equipo en panel desplegable. Táctil: tocar carta → tocar casilla. Cada acción del jugador se guarda como `{ t: state.tick, ...acción }` en `actionLog` (lo usa Task 8).
- `data-testid` para e2e: `hero-guardiana`, `hero-invocador`, `start-free`, `start-daily`, `hand-card`, `board`, `btn-pause`, `btn-skill`, `btn-retreat`, `result`.

- [ ] **Step 1: Tests que fallan:** `clock.test.mjs`: 100 ms ×1 → 1 tick; 150 ms → 1 tick y 50 de resto; 10 000 ms ×1 → 20 ticks; ×2 10 000 ms → 40; pausa → 0. `senda.spec.mjs` (escritorio y móvil): abrir `/games/senda/`, elegir Guardiana, expedición libre, colocar una carta de camino, pausar, retirarse → aparece `result`; sin errores de consola.
- [ ] **Step 2:** falla. **Step 3:** implementar. Para que el e2e sea estable, `?seed=N&cards=nido` (solo en `localhost`) arranca con semilla fija y una carta en mano.
- [ ] **Step 4:** `npm test`, `npx playwright test tests/senda.spec.mjs`, `npm run lint` → pasan. Jugar una partida manual de 5 min en el navegador.
- [ ] **Step 5: Commit** `feat(senda): interfaz jugable en solitario`

### Task 8: Expedición del día y ranking en el servidor

**Files:**
- Create: `server/senda.mjs`, `server/senda.test.mjs`, `games/senda/api.js`
- Modify: `server/chess.mjs` (`body(req, limit = 4096)`; montar `/api/senda/` antes del `/api/` genérico), `games/senda/game.js` (modo diario y tabla de ranking), `package.json` (añadir `server/senda.test.mjs` a `test`)

**Interfaces:**
- Consumes: `simulate`, `seedFrom` (Tasks 1 y 6).
- Produces: `createSenda(db, { readBody, reply, RequestError, now = () => Date.now() }) -> (req, res, path) => Promise`. Tabla `senda_runs(id INTEGER PK, day TEXT, hero TEXT, name TEXT, score INTEGER, lap INTEGER, outcome TEXT, created INTEGER)`.
- `GET /api/senda/daily` → `{ day: 'YYYY-MM-DD' (UTC), seed: seedFrom('senda:' + day) }`.
- `POST /api/senda/runs` body `{ day, hero, name, actions }` (límite 64 KB, `actions.length ≤ 5000`): `day` debe ser hoy o ayer (UTC); `hero` válido; `name` recortado a 24 caracteres sin controles (vacío → `Anonimo`). El servidor ejecuta `simulate` y guarda **su** puntuación; responde `201 { score, rank }`. Partida sin terminar (`status === 'running'` al acabar el registro) → 422.
- `GET /api/senda/ranking?day=&hero=` → `{ entries: [{ name, score, lap, outcome }] }` top 50, orden descendente.
- Cliente (`api.js`): `getDaily()`, `submitRun(payload)`, `getRanking(day, hero)`; si el servidor no responde, el modo diario muestra “Ranking no disponible” y sigue siendo jugable.

- [ ] **Step 1: Tests que fallan** (`server/senda.test.mjs`, servidor con `dbPath: ':memory:'` como en `chess.test.mjs`): `daily da la misma semilla todo el día`; `un registro válido puntúa lo que dice el servidor, no el cliente` (enviar `score: 999999` en el body se ignora); `registro manipulado → 422` (índice fuera de rango, `t` decreciente, tipo desconocido); `día antiguo → 400`; `cuerpo > 64 KB → 413`; `ranking ordenado y limitado a 50`; las rutas de ajedrez siguen respondiendo con el límite de 4 KB.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** `npm test`, `npm run lint` → pasan.
- [ ] **Step 5: Commit** `feat(senda): expedición del día con ranking arbitrado por el servidor`

### Task 9: Dirección de arte (en paralelo con Tasks 2–6)

**Files:**
- Create: `docs/art/senda-eterna.md`, `games/senda/assets/palette.js` (exporta `PALETTE` y `TILE = 32`)

**Interfaces:**
- Produces: `PALETTE` con colores por tipo de loseta, por criatura, héroes, UI y borde élite (dorado); `render.js` (Task 7) los importa.
- Contenido del documento: vector plano, coherente con `docs/art/style-guide.md`, **sin parecido** con el pixel art de Loop Hero; silueta distinta por criatura; icono por tipo de carta (camino/paisaje/especial); contraste AA del texto; tamaños mínimos táctiles (44 px).

- [ ] **Step 1:** Escribir documento y paleta. **Step 2:** `npm run lint` pasa. **Step 3: Commit** `docs(art): dirección de arte de Senda Eterna`

### Task 10: Máquina en el salón

**Files:**
- Modify: `games/portal/catalog.js` (entrada `{ id: 'senda', title: 'Senda Eterna', desc: 'Recorre el bucle, coloca losetas y vence al Cosechador. Expedición del día con ranking.', category: 'arcade', players: '1', accent: <color único>, featured: true, external: false, path: 'games/senda/index.html', tags: ['roguelite', 'cartas', 'ranking'] }`), `games/portal/assets/cabinet-art.js` (dibujo y color propios — art-director), tests que cuentan 16 juegos (`tests/portal.spec.mjs`, `tests/playtest.spec.mjs`) → 17 y externos siguen en 4.

- [ ] **Step 1:** Actualizar los recuentos de los tests a 17 → fallan. **Step 2:** añadir catálogo y dibujo. **Step 3:** `npm test` (incluye presupuesto de peso y `art.test.mjs`), `npm run test:e2e`, `npm run lint` → pasan. **Step 4: Commit** `feat(portal): máquina de Senda Eterna en el salón`

---

## Orden y paralelismo

- Secuencial: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 10 (cada uno usa la interfaz del anterior).
- En paralelo: Task 9 desde el principio (no toca archivos de otras tareas).
- Al final: `code-reviewer` revisa la rama entera; `qa-tester` juega partidas completas en escritorio y móvil.
