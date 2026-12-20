# Visitas, ranking público y dominio propio

Fecha: 2026-12-20 · Estado: borrador para aprobar

## Intención

El dueño del portal quiere saber **cuánta gente entra cada día, de dónde llega y a qué juegos juega**, y que
cada juego muestre un **top 10 público** que vea todo el mundo (hoy los puntajes viven solo en el navegador de
quien jugó). Todo **gratis**, salvo el dominio, y con el portal en **`sorrymyaididit.com`**.

Lo que importa es que el sitio **no se caiga ni genere facturas** si alguien lo ataca. Que alguien falsee
puntajes no preocupa: "será divertido verlo".

## Objetivos

- Visitas diarias, origen (sitio de procedencia y país) y visitas por juego, consultables en un panel.
- Top 10 global por juego, visible en el juego y en el botón «Ranking».
- Dominio propio delante del portal estático.
- Ningún ataque al ranking puede tumbar los juegos ni costar dinero.

## No objetivos

- Ranking a prueba de trampas: no se valida cada partida en el servidor. Solo se frena lo obvio.
- Cuentas de usuario, inicio de sesión o perfiles.
- Panel de moderación: si hace falta borrar algo, se hace a mano con `wrangler d1 execute`.
- Los juegos de otros repositorios en esta tanda (ver Alcance).
- Recuperar el ajedrez online o el chat (siguen sin funcionar en Pages; es otro proyecto).

## Antiobjetivos (fracaso aunque "funcione")

- Que un fallo o un ataque al ranking deje un juego sin cargar, con errores de consola o sin poder guardar
  el puntaje local.
- Cualquier coste variable: nada que pida tarjeta o pueda cobrar por uso.
- Cookies o datos personales que obliguen a poner un aviso de cookies. No se guardan IP en claro.
- Que los tests llamen a la red.

## Restricciones del proyecto

- JS vanilla sin build; los juegos cargan `games/scores.js` con `<script>` y usan `window.Scores`.
- Primera carga del salón < 300 KB gzip (`tests/portal/budget.test.mjs`). `scores.js` forma parte de ella.
  Los scripts externos (`https://`) no cuentan en ese test, pero deben cargarse con `defer`.
- Sin dependencias nuevas sin justificarlas. No se escribe en `games/vendor/` ni `server/data/`.
- El sitio se publica con `.github/workflows/pages.yml`, que copia solo `index.html`, `main.js`, `style.css`,
  `dota2_chess_pieces.json` y `games/`. Nada de `server/` llega a Pages.
- `npm start` sirve el mismo sitio en local (puerto 8080); los tests e2e usan el puerto 4173.

## Enfoques considerados

| Enfoque | A favor | En contra |
| --- | --- | --- |
| **A. Cloudflare Worker + D1** (elegido) | Gratis sin tarjeta: al llegar al límite diario se corta, no cobra. Cloudflare frena ataques grandes. Juegos y ranking quedan separados. Una sola cuenta con dominio y analítica. | Código nuevo, no reutiliza `server/`. Límite de 100.000 peticiones al día y 10 ms de CPU por petición. |
| B. Supabase | Rápido de montar | Se pausa tras una semana sin uso; menos control para limitar abusos; otra cuenta más. |
| C. Servidor Node actual en Railway | Reutiliza `server/` y recuperaría ajedrez online y chat | 5 USD de crédito: un ataque lo agota y apaga todo hasta el mes siguiente. El servicio se duerme. |

El dueño eligió **A** porque es la única opción en la que un ataque no tumba los juegos ni cuesta dinero.

Para las visitas se eligió **Cloudflare Web Analytics** frente a GoatCounter: es gratis, no usa cookies, da
procedencia, país y página, y queda en la misma cuenta que el dominio.

## Diseño

### 1. Dominio

- El dueño compra el dominio en **Cloudflare Registrar** (11,17 USD/año, sin subida al renovar, 20-12-2026).
  El 20-12-2026 el registro de Verisign daba `sorrymyaididit.com` como libre. Nombre elegido por el dueño.
- El portal **sigue en GitHub Pages**. En Cloudflare DNS: registro `CNAME` de `www` y apex (aplanado) hacia
  `<usuario>.github.io`, en modo **solo DNS** (nube gris), para que GitHub emita el certificado. En
  *Settings → Pages* se configura el dominio y se activa *Enforce HTTPS*. Con despliegue por Actions no hace
  falta archivo `CNAME`.
- El sitio ya usa rutas relativas, así que funciona igual en la raíz del dominio y bajo `/TestGame/`.
- La API del ranking vive en **`api.sorrymyaididit.com`** (ruta del Worker; ese subdominio sí pasa por Cloudflare).
- Hay que documentarlo en `docs/deploy/README.md`.

### 2. Visitas (Cloudflare Web Analytics)

- El dueño crea el sitio en el panel y obtiene un *token*. Se guarda una sola vez en el código, en un solo
  sitio (decisión del builder: un pequeño `games/analytics.js` o el snippet oficial).
- La baliza se carga en el `index.html` del portal (allí se ve procedencia y país) y en cada
  `games/<juego>/index.html` (los juegos se abren en un `iframe`, así que cada uno cuenta como página propia:
  `/games/tetris/index.html`...). Así salen las visitas por juego.
- Solo se activa en el dominio de producción (y opcionalmente en `*.github.io`). En `localhost` y en los
  tests no se carga.
- No usa cookies; no hace falta aviso.
- **El panel de visitas es el de Cloudflare** (*Analytics & Logs → Web Analytics*): visitas por día,
  procedencia, país y páginas. No se construye un panel propio dentro del portal. *(Decisión de diseño; si
  más adelante se quiere ver dentro del sitio, haría falta un token de la API de Cloudflare y una ruta más en el
  Worker.)*

### 3. Ranking público

**Alcance: todos los juegos de este repositorio, cubo incluido** (el público es *friki* y quiere récords en
todo). Los juegos de otros repositorios (Ajedrez y Corta Frutas, que el salón abre desde
`f3r4lonso.github.io/...`, más Mago Infinito, Element TD, Monstruomemo y Mundial 2026) quedan para una
**segunda tanda**: cada uno es un proyecto aparte. El Worker ya admite sus claves (`chess`, `fruitninja`) para
que entren sin tocar el servidor.

Cada tabla tiene un **sentido**: `high` (más es mejor) o `low` (menos es mejor, p. ej. tiempos en
milisegundos). El sentido y el tope viven en una lista fija del Worker; el cliente nunca lo decide.

| Clave | Juego | Récord (valor guardado) | Sentido | Nota visible | Dónde está hoy |
| --- | --- | --- | --- | --- | --- |
| `go`, `checkers`, `tetris`, `arcanoel`, `pacman`, `baker-woman` | (ya tienen puntaje) | Lo que ya envían a `Scores.showResult` | high | la de hoy | `game.js` de cada uno |
| `cubo` | Cubo | Tiempo en ms; desempata menos movimientos | low | «N mov.» | `games/cubo/game.js` (`finish`); solo si `eligible` (mezcla válida, sin rehacer) |
| `minesweeper` | Buscaminas | Tiempo en ms desde la primera apertura hasta despejar | low | — | `games/extra-games.js`, `mine()`; tablero único 10×10 con 15 minas |
| `solitaire` | Solitario | Tiempo en ms hasta ordenar las 52 cartas | low | — | `extra-games.js`, `solitaire()` |
| `2048` | 2048 | Puntos al terminar la partida | high | ficha más alta | `extra-games.js`, `puzzle()`; hoy guarda solo un récord local en `sma_extra_best_2048` |
| `snake` | La Serpiente | Frutas comidas | high | — | `extra-games.js`, `snake()`; ídem `sma_extra_best_snake` |
| `tictactoe` | Tres en raya | Racha de victorias seguidas contra la CPU (empate no corta, derrota sí) | high | — | `extra-games.js`, `tic()`; solo con «Rival: CPU». La CPU gana, bloquea y si no juega al azar: se le puede ganar |
| `truco-15`, `truco-30` | Truco | Racha de partidas ganadas seguidas al jefe, por formato | high | — | `games/truco/game.js` (fin de partida con `view.winner`) |
| `connect4` | Conecta 4 | Menos fichas del ganador para conectar 4 | low | «Rojo»/«Amarillo» | `extra-games.js`, `connect()`; dos personas en el mismo dispositivo |
| `battleship` | Batalla naval | Menos disparos del ganador para hundir la flota | low | — | `extra-games.js`, `naval()`; dos personas en el mismo dispositivo |

Notas:
- Las rachas (Tres en raya, Truco) se guardan en `localStorage` del dispositivo y se envían **cuando se
  cortan** (y, para no perderlas, también cada vez que superan el mejor valor enviado). Cerrar la pestaña no
  borra la racha.
- En Conecta 4 y Batalla naval se puede hacer trampa jugando contra uno mismo. Se acepta: el dueño quiere ver
  las trampas.
- Los juegos de `extra-games.js` no tienen overlay de fin de partida (`#overlay`) como los clásicos: hace falta
  una forma de mostrar el resultado y pedir el nombre que encaje en su interfaz (`games/ui.css`). Decide el
  builder, junto con `art-director`.
- El récord local actual de 2048 y La Serpiente (`sma_extra_best_*`) se reemplaza por `Scores`; el récord que
  ya tuviera cada dispositivo se migra como una entrada local «Tú».
- `Scores.showResult` admite el sentido para ordenar las tablas locales y formatear tiempos (`m:ss.cc`).
  La API pública existente sigue funcionando sin cambios para los juegos clásicos.
- Hay que confirmar en código la clave real de `baker-woman` y `pacman` (usan `SCORE_KEY`, `GAME_ID`).

**Worker (`server/scores-worker/`, zona de `backend-dev`):**

- `GET /scores/:game` → `{ order, rows: [{ name, score, note, date }] }`, top 10 según el sentido de la
  tabla (desc para `high`, asc para `low`; empata la fecha más antigua; en `cubo` desempatan antes los
  movimientos, que viajan en un campo numérico `extra`).
  Se cachea en el borde unos 30 s para que una avalancha de lecturas no llegue a D1.
- `POST /scores/:game` con `{ name, score, note, extra? }` → guarda y responde `{ rank }` (posición, o `null` si no
  entra en el top 10). Invalida o deja expirar la caché de ese juego.
- Validación: `game` dentro de la lista fija de claves (las de la tabla de Alcance más `chess` y
  `fruitninja`); `score` entero entre un mínimo y un tope por juego (los fija el builder con margen generoso,
  solo contra valores absurdos; en tablas `low`, un mínimo plausible, p. ej. 4 fichas en Conecta 4 o 17
  disparos en Batalla naval); `name` de 1 a 14 unidades UTF-16 (igual que
  `NAME_MAX`), recortado, sin caracteres de control y con un filtro simple de palabras groseras (se sustituye
  por «Anonimo»); `note` de hasta 24 caracteres; cuerpo de 1 KB como máximo. Si algo no cumple: 400.
- Límite por cliente: 1 envío cada 10 s y 100 al día por IP. La IP se guarda solo como hash con sal diaria
  (secreto del Worker), nunca en claro. Si se supera: 429. El mecanismo concreto (*binding* de *rate
  limiting* de Workers o tabla en D1) lo decide el builder, siempre que funcione en el plan gratuito.
- Por tabla se conservan como mucho las 100 mejores filas; el resto se poda al insertar. D1 no crece sin
  límite.
- CORS solo para `https://sorrymyaididit.com`, `https://www.sorrymyaididit.com` y
  `https://f3r4lonso.github.io`. Métodos `GET`, `POST` y `OPTIONS`.
- Plan gratuito sin tarjeta. Si se agota la cuota diaria, la API falla y el cliente cae a lo local.
- La lógica (validación, orden, poda) va en un módulo puro probado con `node --test` y un D1 falso, sin
  dependencias nuevas. El despliegue es manual con `npx wrangler deploy` y `npx wrangler d1 ...`, sin añadir
  `wrangler` a `package.json` (decisión de diseño; un despliegue por CI con *token* queda para después).

**Cliente (`games/scores.js`, misma API pública `window.Scores`):**

- No hay build, así que la URL de la API se elige **en el navegador según `location.hostname`**: solo en el
  dominio propio (con y sin `www`) y en `f3r4lonso.github.io` se usa `https://api.sorrymyaididit.com`. En
  cualquier otro host (`localhost`, el puerto 4173 de los e2e) el ranking es **solo local** y no se hace
  ninguna petición. Así `npm start` nunca escribe en el ranking real y los tests no tocan la red. Los tests
  que prueban el modo global fuerzan la URL con un gancho de pruebas (p. ej. `window.__SCORES_API__` definido
  antes de cargar `scores.js`) y simulan las respuestas con `page.route`. *(Decisión de diseño.)*
- En consecuencia, el CORS del Worker **no** admite `localhost`.
- `showResult`: guarda siempre en local como hoy y además envía al servidor. La tabla muestra el **top
  global** si responde, y si no, la local con un aviso discreto («Sin conexión: ranking de este dispositivo»).
  El puntaje recién guardado se resalta igual que ahora.
- `mountButton`: el modal muestra el top 10 global, con el local como respaldo. El botón «Borrar» solo borra
  lo local y debe decirlo.
- Peticiones con tiempo límite (unos 4 s) y sin reintentos en bucle. Ningún fallo de red produce un error de
  consola no capturado.
- Todo texto que llegue del servidor se inserta con `textContent`.
- Debe seguir dentro del presupuesto de 300 KB.

### 4. Pruebas

- Unitarias del Worker (`node --test`): validación, topes, orden, poda, CORS, 429.
- Unitarias o e2e del cliente: con API simulada (`page.route`), con la API caída (cae a local, sin errores
  de consola) y con la URL vacía.
- La baliza de analítica nunca se carga en los tests.
- `npm run lint`, `npm test` y `npm run test:e2e` en verde.

## Orden respecto a la compra del dominio

El código puede construirse y probarse antes de comprar el dominio: mientras `api.sorrymyaididit.com` no
exista, las peticiones fallan rápido y el cliente cae a lo local, como cuando el Worker está caído. La
baliza de analítica solo se añade cuando el dueño tenga el *token*.

## Lo que hace el dueño (no se puede automatizar)

1. Comprar el dominio en Cloudflare.
2. Crear el sitio de Web Analytics y pasar el *token* (no es secreto, va en el HTML público).
3. Crear la base D1 y desplegar el Worker con `wrangler`, siguiendo la guía de `docs/deploy/README.md`.
4. Configurar DNS y el dominio en GitHub Pages.

## Queda a criterio del builder

Mecanismo del límite por IP, topes por juego, lista de palabras, duración exacta de la caché, forma del aviso
sin conexión, si la analítica va en un módulo propio o en el snippet, y el orden de las tareas.
