# TestGame: portal de juegos web

**Salón público: https://sorry-my-ai-did-it.pages.dev/**. Comparte este enlace. La dirección del salón en GitHub Pages es antigua. Cloudflare Pages (`sorry-my-ai-did-it`, producción `main`) requiere publicar la distribución estática por separado tras el push.

Portal de minijuegos en JavaScript vanilla (canvas y DOM, sin framework ni build), con un servidor Node
que sirve el sitio y ofrece ajedrez online y chat de salas. La interfaz está en **español**.

## Estructura

| Ruta                                 | Contenido                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `index.html`, `main.js`, `style.css` | Portal: el salón recreativo (pasillo de máquinas, entrada con el jefe, plano)                    |
| `games/portal/`                      | Módulos del salón (`hallway`, `entrance`, `floor-plan`, `boss`, `dj`...). **Sin `index.html`** |
| `games/portal/assets/`               | Arte del salón (SVG en módulos JS) y fuentes WOFF2                                               |
| `games/portal/lost/`                 | Caja de objetos perdidos (`box.js`) y sus juguetes; se descarga al abrirla                       |
| `games/portal/pokedex/`              | Pokédex de Pablo (se descarga al sacarla de la caja) y sus datos en `data/`                      |
| `games/portal/tools/`                | `build-pokedex.mjs`: genera los datos desde PokéAPI                                              |
| `games/<juego>/`                     | Un juego por carpeta (`index.html` y `game.js`, a veces `ai-worker.js`)                          |
| `games/consola/`                     | Consola de DJ, en módulos ES (se abre desde la cabina de DJ Gengis)                              |
| `games/dungeons-loop/`               | Copia de Dungeons Loop, que tiene su propio repositorio. **No editar aquí**: se regenera desde él con `node scripts/publicar-salon.mjs <salón>` |
| `games/scores.js`                    | Puntuaciones compartidas, expone `window.Scores`                                                 |
| `games/online/`                      | Cliente del chat de salas                                                                        |
| `games/vendor/`                      | Código de terceros. **No editar**                                                                |
| `server/`                            | `chess.mjs` (HTTP, API y estáticos), `room-chat.mjs`, tests con `node --test`                    |
| `server/data/`                       | SQLite local. **Ignorado por git, no tocar**                                                     |
| `tests/`                             | Tests e2e de Playwright (`portal.spec.mjs` recorre el salón)                                     |
| `tests/portal/`                      | Tests unitarios del salón, con el presupuesto de peso                                            |
| `dashboard/`                         | Sala de control web para hablar con los agentes y verlos trabajar (ver más abajo)                |
| `pokedex/`                           | App Angular independiente, con su propio ESLint y Prettier                                       |
| `reports/`, `research_notes/`        | Investigación (por ejemplo, alojamiento)                                                         |
| `docs/`                              | Documentos de diseño y decisiones del equipo                                                     |
| `docs/design/jefe.md`                | La voz del jefe y sus frases                                                                     |
| `docs/art/style-guide.md`            | Guía de estilo del salón                                                                         |

## Comandos

- `npm start`: servidor en http://localhost:8080 (variable `PORT`)
- `npm test`: tests unitarios del servidor, del tablero de agentes y del salón (`tests/portal/`, con el presupuesto de peso)
- `npm run test:e2e`: Playwright, escritorio y móvil, base de datos temporal en puerto 4173
- `npm run pokedex:build`: regenera los datos de la Pokédex en `games/portal/pokedex/data/` (consulta PokéAPI; solo cuando cambien las especies)
- `npm run dashboard`: sala de control de agentes en http://127.0.0.1:4200 (necesita el servicio de OpenCode activo)
- `npm run dashboard:demo`: la misma interfaz con agentes simulados, sin modelo (puerto 4201)
- `npm run lint`: ESLint. Debe quedar sin errores
- `npm run format`: comprobación con Prettier (el código existente aún no está formateado)

## Convenciones

- El servidor solo sirve `/games/**` y unos pocos archivos de la raíz. Un juego nuevo vive en `games/<nombre>/`.
- Los scripts de los juegos comparten globales (`Scores`, `GoEngine`, `RapidDraughts`) cargados con `<script>`.
- Un juego que se juega en horizontal se abre **ya en horizontal** en el móvil. Nada de pantallas nuevas de «gira el móvil»: si el navegador no deja girar la pantalla, se dibuja tumbado (ejemplo: `games/dungeons-loop/marco.js`).
- Todo juego debe cargar **sin errores de consola** y ser jugable en escritorio y móvil.
- La lógica de reglas (ajedrez, validación de movimientos) se valida **en el servidor**, nunca solo en el cliente.
- La primera carga del salón pesa **menos de 300 KB** (gzip, fuentes en bruto, sin juegos ni Pokédex): lo vigila `tests/portal/budget.test.mjs`.
- La Pokédex se apaga con `POKEDEX_ENABLED` en `games/portal/config.js`. Sus pruebas simulan PokéAPI y las imágenes: nada llama a la red.
- No se añaden dependencias sin justificarlo. No se escribe en `games/vendor/` ni `server/data/`.
- Nunca se hace commit de secretos. `git push` requiere confirmación del usuario.

## Equipo de agentes

Agente principal: **`game-lead`**. Delega en estos subagentes (archivos en `.opencode/agents/`):

| Agente          | Zona de escritura                                | Rol                                                     |
| --------------- | ------------------------------------------------ | ------------------------------------------------------- |
| `game-designer` | `docs/**`                                        | Mecánicas, dificultad, balance y _game feel_            |
| `gameplay-dev`  | `games/**` (menos `vendor`), `main.js`           | Implementa y corrige juegos                             |
| `backend-dev`   | `server/**` (menos `data`)                       | API, multijugador, SQLite, anti-trampas                 |
| `art-director`  | `style.css`, `games/**/assets/**`, `docs/art/**` | Identidad visual, UI y assets                           |
| `qa-tester`     | `tests/**`                                       | Pruebas e2e, juego manual en navegador, reporte de bugs |
| `code-reviewer` | solo lectura                                     | Revisión de cambios antes de integrar                   |
| `devops`        | `.github/**`, `docs/deploy/**`, `package.json`   | CI, despliegue, rendimiento                             |

### Dashboard (`dashboard/`)

- `server.mjs`: puente entre el navegador y el servicio de OpenCode (`@opencode/client`). Reenvía los eventos
  por SSE, filtrados a las sesiones de este proyecto. Escucha solo en `127.0.0.1` y rechaza `Host` y `Origin`
  ajenos, porque quien lo controla controla agentes que ejecutan comandos.
- `public/`: interfaz (módulo ES sin build). Todo texto de agentes se inserta con `textContent`, nunca `innerHTML`.
- `fake-client.mjs`: cliente simulado con guion fijo; lo usan `dashboard.test.mjs` y `tests/dashboard.spec.mjs`.
- Cada sesión pertenece a un agente: si eliges otro en el selector, se abre una sesión nueva.

### Flujo de trabajo

1. `game-lead` entiende la petición y la divide en tareas con archivos **que no se solapan**.
2. Las tareas independientes se lanzan **en paralelo**. Cada subagente recibe contexto completo, porque empieza sin memoria.
3. `qa-tester` verifica y `code-reviewer` revisa antes de dar algo por terminado.
4. `game-lead` integra los informes y los resume al usuario, con lo verificado y lo pendiente.

### Reglas del equipo

- Cada agente edita solo su zona. Si necesita un cambio fuera de ella, lo pide en su informe.
- Cada informe indica: qué hizo, qué archivos tocó, cómo lo verificó y qué queda pendiente.
- Nadie declara algo "listo" sin haber ejecutado `npm run lint` y las pruebas pertinentes.
