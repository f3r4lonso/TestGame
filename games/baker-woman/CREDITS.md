# Créditos y licencias de Baker Woman

**Baker Woman** (una niña pastelera que lanza pastelitos explosivos por la cocina) es una
adaptación de **HTML5 Bombergirl** de Matt Skala, publicado con licencia MIT. Como exige esa
licencia, se conservan su aviso de copyright, el texto de [`LICENSE`](LICENSE) y la atribución al
autor y a su repositorio original.

- Repositorio original: https://github.com/MattSkala/html5-bombergirl
- Autor: Matt Skala, https://matousskala.cz
- Demo original: http://bombergirl.matousskala.cz

## Código del juego

- Licencia **MIT**, © Matous Skala (texto completo en [`LICENSE`](LICENSE)).
- `js/core.js` es "Simple JavaScript Inheritance" de John Resig (licencia MIT).
- Bibliotecas CreateJS en `lib/` (EaselJS 0.8.1, PreloadJS 0.6.1, SoundJS 0.6.1): licencia **MIT**,
  © 2011-2015 gskinner.com, inc. Texto en [`lib/LICENSE-CreateJS.txt`](lib/LICENSE-CreateJS.txt).
  Se descargaron sin modificar de https://code.createjs.com (EaselJS y SoundJS) y de cdnjs (PreloadJS).
  `soundjs.min.js` incluye el complemento de Flash (con swfobject); no se usa en tiempo de ejecución.

## Arte

Las imágenes de `img/` se han sustituido por **arte propio del proyecto** (niña pastelera, rivales,
pastelitos, explosiones, bonus y casillas de cocina), con los mismos nombres de archivo que usa el
motor. Los sprites originales ya **no se usan**: ni las casillas de _Tile Art Batch_ de Hyptosis
ni los personajes LPC (_Alternate LPC Character Sprites_ de George y _One More LPC Alternate
Character_ de Radomir Dopieralski) que traía HTML5 Bombergirl.

Las hojas de la protagonista (`betty.png`; las imágenes de victoria y derrota, `victory-photo.jpg` y `defeat.png`, son de la misma serie) se prepararon con los fotogramas de
Nano Banana aportados por el autor del juego, eliminando el fondo verde y alineando las vistas
en celdas de 192 × 192. La marcha a la derecha refleja la izquierda.
También salen de Nano Banana, aportados por el autor del juego, el cupcake explosivo
(`bomb.png`), la explosión de nata (`fire.png`), los premios (`bonuses.png`) y las casillas de
la panadería: suelo de madera (`tile_grass.png`, textura continua de 4 × 4 casillas), hornos
(`tile_wall.png`) y panes (`tile_wood.png`), estos dos con 4 variantes. Se quitó el fondo verde y
se recortaron a 4 veces el tamaño de juego.
El resto del arte de `img/` (la segunda pastelera y las galletas de jengibre rivales) es propio
del portal TestGame y se genera con `docs/art/tools/baker-woman-sprites.mjs`. Al no
incluirse ya el arte del original, la duda de licencia de abajo solo afecta al sonido.

## Sonido (en `sound/`)

- **Banda sonora** (`game.mp3`, `game.ogg`): música del propio juego, **compuesta por Matouš Skála
  (Matt Skala)**, https://matousskala.cz. Título: el tema no tiene título propio (es "la banda
  sonora del juego" de HTML5 Bombergirl). Fuente: https://github.com/MattSkala/html5-bombergirl
  (carpeta `sound/`). Licencia **CC BY-SA 4.0**
  (https://creativecommons.org/licenses/by-sa/4.0/), según el README actual. Al ser "compartir
  igual", cualquier adaptación de ese audio debe mantener la misma licencia.
  - Cómo se sabe el autor: la versión del README de 2013 a 2018 decía "The game soundtrack
    (composed by me) and the source code is licensed under…" (commit `a1c933d`, relicenciado en
    `45ea27a`), y los archivos de audio los subió el propio autor (commits `0bdadae` y `a6af7b1`).
  - `game.mp3` y `game.ogg` se incluyen **sin recodificar ni recortar**, tal como están en el
    repositorio original.
- **Efecto de explosión** (`bomb.mp3`, `bomb.ogg`): Adrian Gallant,
  http://www.flashkit.com/soundfx/Cartoon/Explosions/Explosio-Adrian_G-7936 (licencia de Flashkit).

## Licencia dudosa de assets, revisar

El pie de la página original (`index.html`) mostraba un distintivo
**CC BY-NC-SA 3.0** (© 2013, https://creativecommons.org/licenses/by-nc-sa/3.0/), que contradice
el README del repositorio (código MIT y banda sonora CC BY-SA 4.0). No se sabe a qué parte del
proyecto se refería. Si fuera cierta para el arte o el sonido, impediría el uso comercial.
Pendiente de revisión por el responsable del portal.

## Qué se modificó respecto al original

- Nombre y temática nuevos: el juego se llama **Baker Woman** (antes Bombergirl en el portal) y
  la protagonista es una niña pastelera; las bombas pasan a ser pastelitos explosivos en los
  textos (título del menú, ayuda, consola táctil, ranking). Internamente el motor conserva los
  nombres del original (`Bomb`, acción `bomb`). Carpeta `games/baker-woman/`, hoja
  `baker-woman.css`, puente `window.BakerWomanUI` y clave de puntuación `baker-woman`.
- Arte de `img/` sustituido por arte propio del proyecto (ver «Arte»).
- Interfaz y textos traducidos al español; página propia (CSS ligero) en lugar de Bootstrap 2.3.1.
- Eliminadas las imágenes externas (`github.png`, `html5.png`, el distintivo de
  mirrors.creativecommons.org y la imagen `og:image`) y los archivos sin uso (`bomberman.png`,
  `rpg_character.png`, `favicon.ico`). No hay peticiones a otros dominios en tiempo de ejecución.
- `js/InputEngine.js`: método `setAction` para controles táctiles; los eventos de teclado se
  ignoran mientras se escribe en un campo de texto; el registro de `keydown`/`keyup` se hace una sola
  vez (antes se duplicaba en cada reinicio).
- `js/Menu.js`: textos en español, avisos "contra bots" / "solo teclado" y carga del audio al pulsar Jugar.
- `js/GameEngine.js`: audio de carga perezosa (se pide al pulsar Jugar por primera vez), silencio
  seguro antes de que el audio esté cargado, pausa con la pestaña oculta o el ranking abierto,
  cronómetro de partida, soporte táctil del lienzo (`createjs.Touch`) y avisos a la interfaz.
- Nuevos: `js/ui.js` (controles táctiles, botones, puntuación con `Scores`), `baker-woman.css`,
  `index.html`.
- Se conservan ambos formatos de audio (OGG y MP3). El juego pide primero el MP3 y deja el OGG
  como alternativa de SoundJS; el servidor del portal (`server/chess.mjs`) ya sirve `.ogg`.
- `js/ui.js`: la banda sonora se pausa y se reanuda junto con el juego (pestaña oculta o ranking
  abierto), respetando el silencio elegido por el jugador.
- Controles táctiles sustituidos por la consola estilo Game Boy compartida del portal
  (`../gameboy.js` y `../gameboy.css`, código propio del portal, no del original): la cruceta mueve
  al jugador 1 mientras se mantiene pulsada, A deja un pastelito (en el menú empieza una partida de
  1 jugador), B vuelve al menú y PAUSA detiene o reanuda la partida (pausa nueva, con aviso sobre el
  tablero). En vertical el lienzo se escala para caber encima de la consola y en apaisado entre los
  mandos, siempre con su proporción 545×416. Se quitaron el pad circular y el botón Bomba
  anteriores (`index.html`, `baker-woman.css`, `js/ui.js`).
