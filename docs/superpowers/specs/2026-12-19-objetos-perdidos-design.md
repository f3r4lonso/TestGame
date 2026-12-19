# Caja de objetos perdidos

## Intención

El jefe guarda detrás del mostrador una caja de objetos perdidos: cosas que la gente se dejó en el salón y que
ahora cobran vida. Reúne en un solo sitio lo que hoy está repartido (el cubo en la barra, la Pokédex en el bolsillo del
jefe, Truco y Solitario en el pasillo) y añade juguetes nuevos con un toque retro y raro. Abrirla tiene que sentirse
como **curiosear un cajón de trastos con historia**, no como un menú: objetos revueltos, cada uno con su etiqueta
escrita a mano de quién lo perdió, y el jefe comentando lo que sacas.

## Contenido (7 objetos)

| Objeto            | Tipo   | Qué hace                                                                 | Origen                       |
| ----------------- | ------ | ------------------------------------------------------------------------ | ---------------------------- |
| Mazo de truco     | Juego  | Abre `games/truco/` (mano a mano contra el jefe) en la capa de juego     | Sale del pasillo             |
| Baraja francesa   | Juego  | Abre `games/solitaire/` en la capa de juego                              | Sale del pasillo             |
| Cubo del gaspacho | Juego  | Abre el cubo como hoy (`main.js`, misma ruta en local y en Pages)        | Sale de la barra de arriba   |
| Pokédex de Pablo  | Juguete| El panel de siempre (`pokedex/panel.js`). Solo si `POKEDEX_ENABLED`      | Sale del bolsillo del jefe   |
| Bola 8 mágica     | Juguete| Pregunta, se agita y contesta con la voz del jefe                        | Nuevo                        |
| Laberinto de bolita | Juguete | Inclinar para llevar la bola al agujero, con inercia                  | Nuevo                        |
| Walkman           | Juguete| Música chiptune: se maneja en la caja y, sonando, sigue por el pasillo   | Nuevo                        |

Con la Pokédex apagada la caja tiene 6 objetos y no queda rastro de ella (ni hueco ni etiqueta).

## Objetivos

- Un botón **«Objetos perdidos»** en la barra de controles sustituye al del cubo. Igual que hoy el cubo, funciona en
  el mostrador (`data-at-desk`) y en el pasillo.
- La caja se abre como diálogo modal (`showModal`, igual que el plano y la Pokédex). Se dibuja como el interior de una
  caja de cartón con los objetos revueltos; cada objeto es un botón real con nombre accesible y su etiqueta de dueño.
- Al sacar un objeto, el jefe dice una frase de esa fuente (nueva fuente por objeto en `boss-lines.js`
  y `docs/design/jefe.md`, con las mismas reglas de tono y de tiempo que `pokedex`: siempre contesta). *Decisión de
  game-lead:* la frase sale en un bocadillo del jefe **dentro de la propia caja** (asomado al borde de la caja), se abra
  desde el mostrador o desde el pasillo, porque el diálogo modal tapa a los dos jefes. Usa el mismo `brain` compartido
  y se anuncia en una región viva del diálogo.
- Juegos (truco, solitario, cubo): cierran la caja y abren el juego con `openGame`, como hoy. Al cerrar el juego se
  vuelve al salón, no a la caja.
- Juguetes (bola 8, laberinto, walkman, Pokédex): se usan dentro de la caja, en una vista del objeto con botón para
  volver a guardarlo. Cada juguete es un módulo en `games/portal/lost/` que se descarga **al sacarlo**, no antes.
- Truco y Solitario desaparecen del pasillo. Siguen en el plano y en su buscador; desde el plano se abren directamente
  (no hay máquina a la que ir) y su ficha indica «En objetos perdidos».
- Todo carga sin errores de consola y se juega en escritorio y móvil, con teclado y lector de pantalla.

### Walkman

- Se maneja como juguete: play/pausa, rebobinar/avanzar, dar la vuelta a la cinta (cara A / cara B), con la cinta
  girando mientras suena.
- Música **original** sintetizada con Web Audio (nada de archivos de audio): 2 temas por cara, 4 en total.
- Si se guarda sonando, sigue sonando por el salón y aparece un **minirreproductor** en la barra de controles
  (pausa/reanudar y abrir el walkman). Al pausar y guardarlo, el minirreproductor desaparece.
- Se pausa al entrar en una máquina y se reanuda al volver al salón si estaba sonando.
- Con el sonido del salón apagado (lo está de serie), **pulsar play lo enciende**: `#btn-sound` pasa a
  `aria-pressed="true"` y se guarda en `storage.js` como si se hubiera pulsado. El contexto de audio nace en ese mismo
  gesto. Si después se apaga el sonido desde la barra, el walkman **se pausa** (no sigue «sonando» en silencio) y no
  se reanuda solo al volver a encenderlo. Para esto `createSound()` necesita encender el sonido desde fuera y avisar
  de los cambios (por ejemplo, `setOn(true)` y `onChange(fn)`), y compartir su `AudioContext` con el walkman.

### Laberinto de bolita

- Canvas con la bola con inercia y paredes. Se inclina arrastrando con ratón/dedo o con las flechas; en móvil, con el
  giroscopio si el usuario lo permite (en iOS el permiso se pide con un gesto).
- Varios niveles cortos que se encadenan; guarda el mejor tiempo con `storage.js`.
- Con `prefers-reduced-motion` no hay sacudidas de pantalla.

### Bola 8 mágica

- Campo de pregunta opcional (no sale del navegador ni se guarda). Se agita con un botón, arrastrando o agitando el
  móvil; aparece la respuesta en el triángulo.
- Unas 20 respuestas con la voz del jefe (vagas, gruñonas, absurdas), escritas en `docs/design/jefe.md`.

### Pokédex de Pablo

- Deja el bolsillo del jefe: desaparecen los bolsillos clicables de `pokedex/index.js` y el botón `#btn-pokedex`.
  El grupo `<g data-pocket>` de `boss-art.js` se queda vacío o se quita (decisión de arte).
- Se abre desde la caja con el panel actual. *Decisión de game-lead:* desaparece el modelo «sacar, quedártela,
  devolver» y su estado de sesión `sma_portal_pokedex`. El panel tiene una sola salida, «Guardar en la caja», y
  cerrarlo de cualquier forma la devuelve. `pokedex` suena al sacarla y `pokedexBack` al guardarla.
- Se reescriben las frases `pokedex` y `pokedexBack`: ahora es la de Pablo, que se la dejó, no la del jefe.

## No objetivos

- Ningún objeto se juega online ni envía nada al servidor.
- No se rehacen Truco, Solitario ni el cubo: solo cambia desde dónde se abren.
- La caja no está en el pasillo como parada (se descartó, ver Enfoques).
- No hay objetos «de puro adorno» sin función.

## Antiobjetivos

- Que la caja parezca un menú de lista o una cuadrícula de iconos de aplicación.
- Que la primera carga del salón supere los 300 KB (`tests/portal/budget.test.mjs`): la caja y sus juguetes no van en el
  camino crítico más allá del botón.
- Recrear juguetes o consolas de marcas concretas: walkman, bola 8 y laberinto se dibujan genéricos y originales.
- Que el walkman suene encima de un juego.

## Restricciones

- JS vanilla en módulos, sin build ni dependencias nuevas. Arte en SVG dentro de módulos JS, según `docs/art/style-guide.md`.
- Textos en español; todo texto variable con `textContent`.
- Atrás del navegador con un diálogo abierto tiene hoy un límite conocido (ver `games/portal/README.md`); la caja lo
  hereda.

## Enfoques considerados

- **A. Diálogo desde la barra con juguetes cargados al sacarlos (elegido).** El botón del cubo pasa a ser «Objetos
  perdidos», accesible desde mostrador y pasillo. Los juegos completos usan la capa de juego existente; los juguetes
  viven en la caja como módulos perezosos. Coste: reorganizar el montaje de la Pokédex y reescribir sus frases.
- **B. La caja como parada del pasillo.** Obliga a caminar hasta ella y la separa del mostrador, donde tiene sentido.
- **C. Cada objeto como página de juego.** Lo más simple, pero el walkman no podría seguir sonando por el pasillo.

## Cambios en lo existente

- `index.html`: `#btn-cubo` pasa a ser `#btn-lost` («Objetos perdidos»), con icono de caja.
- `main.js`: abre la caja; el objeto `cube` sigue existiendo para abrir el juego desde ella. Monta la Pokédex desde la
  caja en vez de en los bolsillos.
- `catalog.js` / `layout.js`: Truco y Solitario se marcan como fuera del pasillo (por ejemplo, `place: 'lost'`); la
  categoría Cartas queda sin máquinas en el pasillo; el cartel «Nosotros» pasa detrás de la nueva última máquina.
- `floor-plan.js`: para juegos fuera del pasillo, «jugar» abre directamente sin `hallway.goTo`.
- Tests afectados: `tests/portal.spec.mjs` (truco/solitaire como máquinas, `#btn-cubo`, bolsillos de la Pokédex),
  `tests/cubo.spec.mjs`, `tests/portal/catalog.test.mjs`, auditorías móviles que buscan `.dex-pocket`.

## Dueños (etiquetas escritas a mano)

| Objeto            | Perdido por                                                        |
| ----------------- | ------------------------------------------------------------------ |
| Mazo de truco     | el Tato                                                            |
| Baraja francesa   | la abuela Beba                                                     |
| Cubo del gaspacho | el gaspacho, que se lo olvidó una vez                              |
| Pokédex           | Pablo                                                              |
| Bola 8 mágica     | Madame Zulema, vidente (no lo vio venir). *Inventado por game-lead* |
| Laberinto         | el Minotauro                                                       |
| Walkman           | el Morry                                                           |

Las frases del jefe al sacar cada objeto pueden aludir a su dueño, sin burlarse de él (tono de `jefe.md`).

## Queda a criterio de quien construye

- Disposición exacta de los objetos en la caja y animación al abrirla.
- Temas musicales del walkman, número de niveles del laberinto y texto exacto de las respuestas de la bola 8 (estas,
  revisadas por `game-designer` según `jefe.md`).
- Reparto de módulos dentro de `games/portal/lost/`.
