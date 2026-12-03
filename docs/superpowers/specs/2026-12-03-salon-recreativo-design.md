# Salón recreativo: rediseño del portal

Estado: aprobado el 2026-12-03. Tamaño: proyecto.

## Intención

Somos una página de videojuegos y la interfaz actual parece una plantilla web. El portal debe ser divertido de
recorrer y acompañar a los juegos: animaciones, desplazamientos con gracia, adornos y botones antiestrés.

Quien entra pasa por un mostrador, da su nombre a un administrador horrendo y vago, y recorre un pasillo de máquinas
recreativas. Cada máquina es un juego. Entre ellas hay juguetes.

**Leyenda:** [U] lo pidió o aprobó la persona usuaria. [P] es una decisión propuesta por el equipo, corregible.

## Objetivos

- [U] Entrada obligatoria en el portal con nombre y administrador.
- [U] Pasillo lateral con máquinas, elementos para divertirse y elementos para jugar.
- [U] Primera versión: ideas 1 (jefe en el salón), 2 (pantallas encendidas), 3 (entrar en la máquina), 4 (récord en
  cada máquina) y 9 (plano con buscador). Se conservan burbujas, botón prohibido y máquina de latas.
- [U] Una Pokédex que se le saca al jefe, con todos los Pokémon.
- [P] Igual de usable con ratón, táctil y teclado.

## No objetivos

- [U] Segunda versión: tickets y premios (5), gancho (6), zonas con carácter propio (7), secretos (8) y rincón
  antiestrés ampliado (10). No se prepara infraestructura para ellas.
- [P] Rediseñar el interior de los juegos. Mago Infinito, Monstruomemo, Element TD y Corta Frutas son webs externas [U, 2026-12-03: Corta Frutas se suma a las tres de antes].
- [P] Cuentas, contraseñas, nombre en el servidor o en el chat, récords online. `server/` no cambia.
- [P] 3D, motores o dependencias nuevas.
- [P] Cambiar la app Angular de `pokedex/` o compilarla dentro del portal. Capturar, combatir o coleccionar Pokémon.

## Antiobjetivos

Sería un fracaso si: cuesta encontrar un juego; el chiste de la entrada estorba a quien vuelve; el móvil va a tirones;
suena algo sin pedirlo; o queda otra rejilla de tarjetas con neón.

## Enfoques

| Enfoque                              | Ventaja                                       | Coste                                             |
| ------------------------------------ | --------------------------------------------- | ------------------------------------------------- |
| **A. Pasillo lateral (elegido [U])** | Se siente como pasear y deja sitio a juguetes | El último juego queda lejos: lo resuelve el plano |
| B. Una máquina gigante               | Muy táctil, buena en móvil                    | Un solo juego a la vista, sin sala                |
| C. Sala desde arriba                 | Todo de un vistazo                            | Máquinas diminutas en móvil                       |

Técnica [P]: SVG, DOM, CSS y JavaScript sin build. Canvas o 3D complicarían la accesibilidad y pesarían más.

## Dirección visual

La maqueta aprobada como prototipo es `.superpowers/brainstorm/964-1796252551/content/entrada-y-pasillo.html`
(local, desechable: sirve de referencia visual, no se copia como código final).

- Color: tinta `#201744`, moqueta `#33246b`, pared `#1b8487`, mostaza `#f7c23c`, tomate `#e9472f`, crema `#fff1d2`.
  Cada juego tiene un color esmaltado de mueble.
- Letra: Bungee para carteles y Familjen Grotesk para texto, alojadas en el portal en WOFF2 con su licencia.
- Formas planas y gruesas. Sin neón, degradados decorativos ni emojis como portada.
- Los 16 juegos tienen un dibujo SVG propio y reconocible.
- Todo control pulsable se hunde o se aplasta al pulsarlo.

## Experiencia

### 1. Entrada

```
            SORRY, MY AI DID IT
                 ( z z Z )
               [ jefe dormido ]
 (timbre)
=================== mostrador ===================
        [ Está dormido. Toca el timbre. ]
```

1. El primer timbrazo provoca una queja; el segundo lo despierta y aparece el campo de nombre.
2. Nombre: obligatorio, sin espacios en los extremos y de 14 caracteres como máximo. Vacío: se explica y se mantiene el foco.
3. Lo apunta al revés, lo corrige y aparece "Entrar al salón". La nariz se puede apretar.
4. Se guarda en `localStorage`, clave existente `sma_player_name`, en el formato que usa `games/scores.js`. Así el
   nombre aparece ya escrito al guardar un récord. Si el almacenamiento falla, vale durante la visita.
5. [P] Al volver con nombre guardado, el jefe saluda y basta un toque en "Entrar al salón". Una recarga en la misma
   pestaña va directa al pasillo, en el último punto (`sessionStorage`).
6. Desde el pasillo, "Volver a la entrada" permite cambiar el nombre; el campo sale ya relleno.
7. [P] No es seguridad. `/games/...` y las invitaciones de ajedrez siguen abriendo sin pasar por la entrada.
8. El nombre se inserta siempre con `textContent`.

### 2. Pasillo

- Orden: Arcade, Puzzle, Mesa y Cartas, con un cartel donde empieza cada zona. Mago Infinito, Monstruomemo y
  Element TD llevan una estrella en su máquina [U, 2026-12-03]. Las externas (también Corta Frutas, que no lleva estrella)
  indican "Web externa" [U, 2026-12-03].
- Arrastre, rueda, gesto táctil y flechas. Inercia suave; un arrastre nunca cuenta como pulsación.
- Pared y suelo tienen profundidad; los carteles se mueven con sus máquinas.
- El foco del teclado trae la máquina a la vista. El pasillo no intercepta teclas si hay un diálogo abierto o se escribe.
- Controles fijos: plano, sonido, pantalla completa y volver a la entrada. "Nosotros" pasa a ser un cartel en la pared
  al final del pasillo, también accesible desde el plano.

### 3. Pantallas encendidas

- Cada máquina muestra un bucle corto e ilustrativo, no el juego real ni un iframe.
- Solo se animan las máquinas visibles. Se pausan al salir de la vista, con un juego abierto o con la pestaña oculta.
- [P, 2026-12-03] Mientras el pasillo se mueve, los bucles se pausan (la pantalla sigue encendida) y vuelven unos 150 ms
  después de parar: animar SVG compite con el desplazamiento en el móvil.
- Los juegos externos también tienen su bucle dibujado.

### 4. Entrar en una máquina

1. Un toque lanza todo: cae una ficha, la cámara se acerca y se abre el juego. Máximo 900 ms, sin pasos extra.
2. La capa del juego parece la máquina: cartel con el título y marco. El iframe ocupa todo el espacio útil, porque a
   tamaño real de la pantalla del mueble no se podría jugar. En móvil queda una barra fina y el juego a todo el ancho.
3. Se conservan volver, abrir en pestaña nueva, pantalla completa, aviso de carga y Escape.
4. Al salir se vuelve al mismo punto, con el foco en la máquina y el récord actualizado.

### 5. Récord en la máquina

- Papel pegado con cinta: "Tu récord: 1.240". Sin datos dice "Sin récord". Es del dispositivo, no mundial.
- `Scores.best(id)`: `tetris`, `arcanoel`, `chess`, `go`, `checkers`. [U, 2026-12-03: `fruitninja` ya no está aquí: Corta
  Frutas es una web externa y no guarda récord en este dispositivo.]
- `sma_extra_best_<id>`: `2048`, `snake`.
- Los otros nueve no guardan récord: no llevan papel (Mago Infinito, Element TD, Monstruomemo, Corta Frutas, Buscaminas,
  Tres en raya, Conecta 4, Batalla naval y Solitario). En total hay siete papeles. No se añade puntuación a esos juegos en
  esta versión.
- Datos ausentes o dañados equivalen a "Sin récord".

### 6. El jefe en el salón

- Duerme en una silla entre Puzzle y Mesa. Es el mismo personaje, de cuerpo entero.
- Se puede despertar tocándolo. El botón prohibido y los golpes a las latas también lo molestan: si está a la vista se
  le ve reaccionar; si no, su queja sale en un bocadillo en el borde de la pantalla.
- Al menos 20 frases cortas en español, sin repetir dos seguidas. Como máximo un bocadillo cada 4 segundos, salvo si
  se le toca. El bocadillo desaparece solo y no tapa controles. Vuelve a dormirse tras unos segundos.
- Humor de vago y gruñón. Nunca insulta a quien juega ni hace bromas sobre grupos de personas.

### 7. Juguetes

- **Burbujas:** 25; al reventarlas todas se rellenan.
- **Prohibido tocar:** botón blando que responde con frases.
- **Latas:** cada golpe tira una; al vaciarse, el siguiente golpe la rellena.
- Repartidos por el pasillo, nunca entre dos toques necesarios para jugar.

### 8. Plano del salón

- Papel arrugado que se abre como diálogo, con buscador, filtros Todos, Arcade, Puzzle, Mesa y Cartas, lista de juegos
  y "Elige por mí".
- Busca como hoy: título, descripción, categoría, jugadores y etiquetas, sin distinguir tildes.
- Elegir un juego cierra el plano, desplaza el pasillo hasta la máquina y le da el foco. "Jugar" lo abre directamente.
- "Elige por mí" escoge entre los resultados visibles, va hasta la máquina y la señala; no la abre.
- Sin resultados: lo dice y ofrece quitar los filtros.

### 9. La Pokédex del jefe

- Asoma del bolsillo del jefe, en el mostrador y en la silla del pasillo. Se saca con un toque, arrastrándola o con
  teclado; el arrastre nunca es obligatorio. Si duerme, murmura; si está despierto, protesta e intenta sujetarla.
- Al sacarla se abre como diálogo con forma de aparato. Al cerrarla te la quedas: aparece un botón "Pokédex" en los
  controles fijos y el bolsillo queda vacío. "Devolver al jefe" la pone en su sitio. Se recuerda en `sessionStorage`.
- En el mostrador se puede sacar antes de dar el nombre, pero no abre el paso al pasillo.
- **Lista:** las 1025 especies de la Pokédex Nacional (total de PokéAPI el 2026-12-03), con número, nombre, tipos e
  imagen. Busca por nombre o número, sin distinguir tildes, y filtra por tipo y generación. Solo se crean las filas
  cercanas a la vista.
- **Ficha:** imagen grande, número, nombre, categoría, tipos, altura, peso, descripción, habilidades y evoluciones
  que se pueden pulsar. Botones anterior y siguiente. Todo en español.
- **Formas:** una entrada por especie, con su forma por defecto. Regionales, mega y gigamax quedan fuera.
- **Datos:** un script de `games/portal/tools/` consulta PokéAPI y genera JSON estático dentro de `games/portal/`, que
  se versiona. Quien visita no consulta la API. Falla si falta alguna especie. Se vuelve a ejecutar cuando salgan
  nuevas. Si falta un texto en español se omite ese dato, sin mezclar idiomas.
- **Carga:** nada se descarga hasta abrirla. La lista es un índice ligero; las descripciones van aparte, por generación.
- **Imágenes:** se piden bajo demanda al repositorio de sprites de PokéAPI en GitHub. Si fallan, sale una silueta propia
  y la ficha sigue siendo útil. GitHub recibe la petición de quien visita, como con cualquier imagen externa.
- **Derechos:** pie con "Datos de PokéAPI. Pokémon es marca de Nintendo, Creatures y GAME FREAK. Web no oficial". El
  aviso no concede permiso: publicar esta parte es decisión de la persona usuaria. Va en un módulo aparte que se
  desactiva con una constante, sin dejar rastro en el resto del salón.

Enfoques: **módulo propio con datos estáticos (elegido [P])**, rápido, en español y con el estilo del salón; incrustar la
app Angular, que exige compilarla, publicarla y traducirla; o consultar la API en vivo, con más esperas y una
dependencia externa en cada visita.

## Restricciones

- **Sonido:** apagado al entrar, efectos cortos generados con Web Audio. La preferencia se recuerda.
- **Menos movimiento:** con `prefers-reduced-motion` no hay inercia, inclinación, bucles ni acercamiento. Todo sigue
  siendo usable.
- **Accesibilidad:** botones reales con nombre, foco visible, diálogos que retienen y devuelven el foco, contraste de
  texto de 4,5:1 y zonas táctiles de 44 px. El contenido tapado no recibe foco. Las frases se anuncian sin saturar.
- **Rendimiento [P]:** menos de 300 KB en la primera carga, fuentes incluidas, sin juegos ni Pokédex. El servidor no comprime: se
  mide sumando los archivos tras gzip (las fuentes WOFF2, a su tamaño real). El movimiento
  usa `transform`; el bucle de animación se detiene cuando nada se mueve.
- **Tamaños:** desde 360 px de ancho y también móvil apaisado, sin desbordar.
- **Servidor:** en la raíz solo publica `index.html`, `style.css` y `main.js`; lo nuevo va en `games/portal/`.
  Ese directorio no lleva `index.html`, porque las pruebas lo tomarían por un juego.
- Sin JavaScript se muestra una lista de enlaces a los juegos.
- Hay cambios sin confirmar en casi todo el portal. Se trabaja sobre ellos, sin descartarlos. [Resuelto 2026-12-03: se
  guardaron como base (41505be) antes de empezar.]
- [P, 2026-12-03] Los juegos externos van en un iframe con `sandbox` sin `allow-top-navigation`: no pueden mover la
  pestaña del salón. Los locales van sin `sandbox` (Ajedrez abre su modo en línea con `target="_top"`).

## Pruebas

`tests/playtest.spec.mjs` dependía (entonces eran 15 juegos) de 15 `.game-card`, `.search-input` y los filtros directos en la página. Se adapta
al flujo nuevo, sin rebajar lo que comprueba. Se conservan `data-game`, `#game-overlay`, `#game-container` y `#btn-back`.

Criterios de aceptación, en escritorio y móvil:

- Primera visita, nombre vacío, visita posterior, recarga y cambio de nombre.
- Nombre guardado visible en el formulario de récord de un juego.
- Los 16 juegos se alcanzan por pasillo y por plano; se abren, se cierran y se vuelve al mismo punto.
- Arrastrar sobre una máquina no la abre. Todo el recorrido funciona solo con teclado.
- Récords de ambos formatos, ausentes y dañados.
- Juguetes, reacciones del jefe, sonido apagado al inicio y modo de menos movimiento.
- Las máquinas fuera de la vista no se animan.
- Pokédex: sacar, usar y devolver con ratón, táctil y teclado; 1025 números consecutivos sin duplicados; búsqueda,
  filtros, evoluciones y fallo de imágenes o datos. Las pruebas simulan las imágenes externas. Con la constante
  desactivada no aparece nada.
- Sin errores de consola ni desbordamiento. `npm run lint`, `npm test` y `npm run test:e2e` pasan.
- Revisión visual con capturas en 360x740, 740x360, 1366x768 y 1920x1080.

## Reparto

Según `AGENTS.md`: `art-director` (`style.css` y arte), `gameplay-dev` (`index.html`, `main.js`, `games/portal/`), `qa-tester`
(`tests/`) y `code-reviewer`. `game-designer` escribe las frases. `devops` edita `eslint.config.mjs` y
`package.json`. [P] `.prettierignore` no tiene zona asignada: lo edita quien coordina.

## Queda para quien construye

División en módulos, formato del JSON, curvas de animación, dibujos finales, colores de cada mueble, texto de las frases, posición exacta
de los juguetes y contenido de los bucles, siempre dentro de lo anterior.
