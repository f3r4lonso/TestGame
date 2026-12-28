# Guía de estilo del salón recreativo

Un salón de máquinas de barrio: muebles esmaltados, moqueta chillona, carteles gordos y un jefe que no da un palo al
agua. Todo es plano, grueso y se puede apretar.

## Color

| Nombre  | Valor     | Uso                                                                        |
| ------- | --------- | -------------------------------------------------------------------------- |
| Tinta   | `#201744` | Texto, marcos de pantalla y fondo de la página                             |
| Moqueta | `#33246b` | Suelo y paneles oscuros                                                    |
| Pared   | `#1b8487` | Pared del pasillo                                                          |
| Mostaza | `#f7c23c` | Botón principal; letra sobre tinta o moqueta, como en los carteles de zona |
| Tomate  | `#e9472f` | Superficies sin texto: botón prohibido, borde de los avisos                |
| Crema   | `#fff1d2` | Papeles, bocadillos, marquesinas y texto en oscuro                         |

El color de cada mueble está en `cabinetColors` (`games/portal/assets/cabinet-art.js`).

Todo texto tiene un contraste mínimo de 4,5:1, sea cual sea su tamaño y sin excepciones. Las cifras están truncadas:

| Fondo   | Texto permitido                                | Prohibido                                                 |
| ------- | ---------------------------------------------- | --------------------------------------------------------- |
| Tinta   | Crema (14,80), blanco (16,56), mostaza (10,04) | Tomate (4,26)                                             |
| Moqueta | Crema (11,68), blanco (13,08), mostaza (7,93)  | Tinta (1,26), tomate (3,36)                               |
| Mostaza | Tinta (10,04)                                  | Crema (1,47), blanco (1,64), tomate (2,35)                |
| Crema   | Tinta (14,80)                                  | Mostaza (1,47), tomate (3,47)                             |
| Blanco  | Tinta (16,56)                                  | Mostaza (1,64), tomate (3,88)                             |
| Pared   | Ninguno: usa una placa                         | Blanco (4,47), crema (3,99), tinta (3,70), mostaza (2,71) |
| Tomate  | Ninguno: usa una placa                         | Tinta (4,26), blanco (3,88), crema (3,47), mostaza (2,35) |

- **Placa:** un fondo opaco crema con texto tinta, o tinta con texto crema o mostaza. Los carteles de zona y el rótulo de
  puerta van siempre sobre placa tinta.
- **Muebles:** ningún texto va directamente sobre el esmalte de `cabinetColors`. El título va en una marquesina crema con
  texto tinta, y "Web externa" y el récord, en placa o papel crema. Ningún color de texto vale para los 15 muebles: sobre
  `fruitninja` fallan todos los de esta tabla.
- **Avisos:** texto tinta sobre crema, con el borde tomate.
- Las letras y los números dibujados dentro de los SVG decorativos quedan fuera de esta regla: son parte de la imagen.
- No bajes la opacidad del texto, ni siquiera en notas, textos de ejemplo de los campos o botones desactivados.

Sin neón, degradados decorativos, sombras difusas ni emojis como portada.

## Letra

Bungee para carteles, títulos de máquina y rótulos cortos. Familjen Grotesk para todo lo demás. Reglas para `style.css`:

```css
@font-face {
  font-family: Bungee;
  src: url('games/portal/assets/fonts/bungee-latin.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Familjen Grotesk';
  src: url('games/portal/assets/fonts/familjen-grotesk-latin.woff2') format('woff2');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}
```

Las pilas son `Bungee, sans-serif` y `'Familjen Grotesk', sans-serif`. Bungee solo tiene el peso 400: pon
`font-weight: 400` en los títulos para que el navegador no la engorde. Los dibujos también la usan.

| Uso               | Letra         | Tamaño                                      | Interlineado |
| ----------------- | ------------- | ------------------------------------------- | ------------ |
| Rótulo de puerta  | Bungee        | `clamp(1.75rem, 6vw, 3.5rem)`               | 1            |
| Cartel de zona    | Bungee        | `clamp(2rem, 6vh, 4rem)`                    | 1            |
| Título de máquina | Bungee        | `clamp(0.875rem, 100cqi / letras, 2.25rem)` | 1            |
| Título de panel   | Bungee        | `1.5rem`                                    | 1.1          |
| Rótulo pequeño    | Bungee        | `1.125rem`                                  | 1.1          |
| Voz del jefe      | Familjen, 700 | `1.1875rem`                                 | 1.35         |
| Texto             | Familjen, 500 | `1rem`                                      | 1.45         |
| Nota              | Familjen, 500 | `0.875rem` (nunca menos)                    | 1.4          |

La marquesina de cada máquina es crema `#fff1d2`, con canto tinta `#201744` y título tinta en una sola línea. `letras` es
la longitud del título y `cqi` mide el ancho del mueble. En apaisado bajo (520 px de alto o menos), el cartel de zona mide
`1.5rem`. «Apaisado» exige además 600 px de ancho: un móvil en vertical con el teclado abierto (375 × 367) es más ancho
que alto, pero sigue usando la composición vertical.

Los campos de texto usan 16 px o más, para que el móvil no amplíe la página. Líneas de 70 caracteres como máximo.

Las dos fuentes son subconjuntos latinos de Google Fonts y cubren las tildes, ü, ñ, ¿, ¡, « y ». Su licencia OFL está
al lado de cada archivo y se publica con ellas.

## Botones

Un botón es una pieza de plástico: canto inferior sólido, sin difuminar, y al pulsarlo baja hasta tocar el fondo.

```css
.push {
  min-height: 44px;
  padding: 12px 20px;
  border: 0;
  border-radius: 14px;
  background: #f7c23c;
  color: #201744;
  font: inherit;
  font-weight: 700;
  box-shadow: 0 7px 0 #a8740c;
}
.push:active {
  transform: translateY(7px) scale(1.04, 0.94);
  box-shadow: 0 0 0 #a8740c;
}
```

- Los valores de arriba son los de `.push` en `style.css`.
- Principal: mostaza y tinta. Secundario: crema y tinta, canto `#c9ad78`.
- Tomate, canto `#8f2114`: solo para lo prohibido o lo que borra. El rótulo va en tinta sobre una placa crema dentro del
  botón, nunca directamente sobre el tomate.
- Zona táctil mínima de 44 px. Nada depende solo de `:hover`.
- Foco: `outline: 4px solid #fff` con `box-shadow: 0 0 0 8px #201744`, para que se vea sobre cualquier fondo. Si el
  botón ya tiene canto, añade ambas sombras en la misma regla.
- Lo que se hunde al tocarlo lleva `-webkit-tap-highlight-color: transparent`: el canto ya responde, sin el recuadro
  gris de WebKit encima.
- Una fila de botones que no cabe (categorías del plano) se desliza de lado en una sola fila, sin barra en táctil: el
  último botón cortado en el borde avisa de que hay más.

Los radios dependen de la pieza: mueble 22 px, botón 14 px, papel 4 px. Un papel nunca parece un botón.

## Tono

- Frases cortas, en español y de tú. Los botones dicen lo que hacen: "Entrar al salón", "Guardar en la caja".
- El jefe es vago y gruñón. Se queja del trabajo, del timbre y de su siesta, nunca de quien juega.
- Es feo, cansado y descuidado: párpados a medio caer, ojeras, barba de tres días, narizota, bolsas en los ojos, papada, entradas y un diente de oro. Un viejo golfo que nunca
  maduró, con melena canosa, patillas, bigote, camisa abierta, cadena y palillo. Es el mecánico: trapo al hombro, llave inglesa y solo
  algún tizne de aceite en la mejilla, los dedos y la camisa. Socarrón, no payaso: ni disfraces ni
  muecas. Ni mocos, ni babas, ni nada que dé asco. Nada en él alude a grupos reales de personas.
- Los errores explican qué hacer, aunque los diga el jefe.

## Dibujos de las máquinas

`cabinetArt(id)` devuelve el contenido de un lienzo de 140 x 110, a sangre. Va dentro de un
`<svg viewBox="0 0 140 110" aria-hidden="true">` que recorta lo que sobra; el nombre del juego lo da el botón. Si la
pantalla tiene esquinas redondeadas, las pone el mueble.

Las piezas móviles llevan una clase `loop-*`, distinta en cada juego, y en reposo el dibujo ya está completo. Esas
piezas no llevan atributo `transform`, porque una transformación CSS lo sustituiría.

| Juego           | Piezas                                                                 |
| --------------- | ---------------------------------------------------------------------- |
| `mago`          | `loop-flag`, `loop-orb`                                                |
| `element-td`    | `loop-element-spark`                                                   |
| `fruitninja`    | `loop-half-a`, `loop-half-b`, `loop-juice`, `loop-spark`, `loop-slash` |
| `arcanoel`      | `loop-brick`, `loop-ball`, `loop-paddle`                               |
| `snake`         | `loop-snake`, `loop-apple`                                             |
| `tetris`        | `loop-piece`                                                           |
| `2048`          | `loop-tile`, `loop-merge`                                              |
| `minesweeper`   | `loop-mine`, `loop-flagged`                                            |
| `memory`        | `loop-match-a`, `loop-match-b`, `loop-card`                            |
| `chess`         | `loop-knight`                                                          |
| `go`            | `loop-stone`                                                           |
| `checkers`      | `loop-king`                                                            |
| `connect4`      | `loop-disc`                                                            |
| `tictactoe`     | `loop-mark`, `loop-line`                                               |
| `battleship`    | `loop-wave-back`, `loop-ship`, `loop-wave-front`, `loop-target`        |
| `solitaire`     | `loop-ace`                                                             |
| `baker-woman`   | `loop-splash`, `loop-cakebox`, `loop-candle`, `loop-baker`             |
| `bad-education` | `loop-shadow`, `loop-lamp`                                             |

`bad-education` y `memory` son las pantallas con imágenes: WebP del arte del propio juego, que cuentan en el
presupuesto de la primera carga.

Ningún dibujo usa personajes ajenos. Los de Monstruomemo son monstruos propios.

## Baker Woman

Pixel art propio a 1 px, con contorno tinta `#201744` de 1 px por fuera de cada figura. Lo genera
`docs/art/tools/baker-woman-sprites.mjs`, que conserva los nombres, tamaños y rejillas que espera el código del
juego. Para cambiar un sprite, edita el script y vuelve a ejecutarlo: no retoques los PNG a mano.

| Pieza                  | Colores                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| Suelo (baldosas)       | `#23777b` y `#2b8a8e`, junta `#1b5f63`                                       |
| Horno (indestructible) | Acero `#66788f`, encimera `#a9b8cc`, ventana tinta con brasa `#e0793a`       |
| Caja de pasteles       | Rosa `#f4a7b9`, tapa `#ffc4d1`, cinta tomate `#e9472f`                       |
| Pastelera 1            | Gorro `#fff8ea`, delantal crema `#fff1d2`, vestido `#e9472f`, lazo `#f7c23c` |
| Pastelera 2            | Vestido menta `#2fa596`, pelo `#3b2a4a`, lazo `#ff9fb4`                      |
| Galletas (bots)        | Galleta `#c27433`, sombra `#8f4f1e`, glasa `#fff8ea`                         |
| Cupcake-bomba          | Glaseado `#ff9fb4`, cápsula `#e9472f`, llama `#f7c23c`                       |
| Explosión de nata      | Nata `#fff1d2` con borde `#ff9fb4`, virutas menta, mostaza y lila            |

- Los premios se distinguen por la forma, no solo por el fondo: varillas sobre lila (velocidad), cupcake con «+» sobre
  mostaza (más bombas) y manga pastelera sobre menta (más alcance).
- La explosión se centra en la casilla y llega a su borde, para que varias seguidas formen un brazo continuo.
- La máquina del salón repite las mismas piezas y colores.

## El jefe

`bossArt({ body })` devuelve un SVG completo: `counter` (500 x 460, su borde inferior se apoya en el mostrador) o
`chair` (460 x 600, con la butaca; el borde inferior es el suelo). Los dos pueden convivir en la página.

- **Dormido** es el estado de partida. **Despierto:** `[data-part='lid'] { transform: translateY(-30px) }` y
  `[data-part='sleep'] { visibility: hidden }`. Vale igual en los dos cuerpos.
- **Nariz:** `[data-part='nose']`. Se aplasta con `transform-box: fill-box` y `transform-origin: center`.
- **Bolsillo:** `<g data-pocket>` está vacío y su 0,0 es el centro de la boca del bolsillo. Cabe un aparato entre
  x -28 y 28, e y -44 y 48. El frente del bolsillo tapa lo que queda por debajo de 0.
- El SVG no lleva nombre accesible: lo pone quien lo inserta, según el estado del jefe.

## DJ Gengis

`djArt` es un SVG de 460 x 560 con la cabina incluida; el borde inferior es el suelo. Dibujo propio a partir de cómo es
Ariel: cresta corta, barba cerrada, ojos cerrados de quien escucha, camiseta negra con octógono y su bajo con correa
estampada. Con música, `style.css` mueve `dj-head` y enciende `dj-led`. Caricatura cariñosa: no se exagera su cuerpo ni
sus rasgos.

## La consola de DJ Gengis

El mueble es el lila de su cabina (`#7a4fc0`, paneles `#5a3596`). Plato rojo tomate a la izquierda y verde `#4dc9b8` a la
derecha: el mismo color sigue a cada tema en su etiqueta, su onda y su lado del crossfader. Cada instrumento tiene un
color para sus pads y su pista: batería mostaza, bajo `#b9a2f2`, teclas `#8fe06a` y efectos `#ff9fb4`. Los botones son
teclas de plástico crema; encendidas, quedan hundidas y en mostaza (Play, en verde). DJ Gengis asoma por detrás.

## La Pokédex de Pablo

Módulo aparte (`games/portal/pokedex/`, estilos en `pokedex.css`) que se desactiva con `POKEDEX_ENABLED`. Vive en la
caja de objetos perdidos y se descarga al sacarla. Dibujo propio, sin logotipos ni marcas.

- **Aparato:** es `objectArt.pokedex` de la caja (ver más abajo): un aparato tomate plegable y abierto, con canto
  tinta, pantalla cian `#8fe3ee` a la izquierda y teclado crema a la derecha.
- **Diálogo con forma de consola:** carcasa tomate sin texto encima. El título va en una placa tinta con letra mostaza; la
  pantalla es de papel crema con canto tinta y una esquina inferior más redonda; el aviso de derechos, en una placa tinta
  con letra crema. Sobre el papel el foco usa el anillo de tinta.
- **Filas:** alto fijo de 64 px. Número, nombre y tipos con la miniatura a la izquierda.
- **Tipos:** placa blanca con el nombre siempre escrito. El cuadrito de color solo acompaña y nunca es lo único que dice
  el tipo.
- **Sin imagen:** la silueta propia (un bicho de tinta con ojos crema), nunca un personaje.
- **Movimiento:** el diálogo entra con `transform` y `opacity`. Con menos movimiento, no se anima.

## La caja de objetos perdidos

Dibujos en `games/portal/lost/assets/lost-art.js`: cadenas SVG completas, sin nombre accesible (lo pone quien las
inserta). Todo es genérico y propio: ni el walkman, ni la bola ni el laberinto copian una marca.

- **Botón de la barra (`#btn-lost`):** `lostIcon`, una caja abierta de 24 x 24 dibujada solo con trazos. La pinta
  `.push-icon svg`, igual que los demás iconos.
- **Caja (`boxArt`, 400 x 300):** cartón visto desde arriba, en cuatro tonos de `#9c6a36` (fondo en sombra) a
  `#dba566` (canto delantero), sin degradados. Los objetos caen en el suelo libre: x 60–340, y 80–270.
- **Objetos (`objectArt`, 120 x 120 cada uno):** `truco`, `solitaire`, `cubo`, `pokedex`, `eight`, `maze` y `walkman`.
  Se dibujan rectos y el CSS los gira para revolverlos. El cubo repite los colores del antiguo icono del gaspacho
  (`#ffda54`, `#ff5949`, `#39b9fa`).
- **Etiqueta (`tagArt`, 120 x 40):** cartón crema con cordel y texto tinta del DOM encima, entre x 28 y 114.
- **Walkman grande (`walkmanArt`, 320 x 200):** cada `[data-reel]` va dentro de un `<g>` trasladado y no lleva
  `transform` propio, así que su 0,0 es su eje. Gira con `transform: rotate()` y el origen por defecto, sin
  `transform-box: fill-box` (los dientes no son simétricos). Los ejes están en (120, 128) a la izquierda y (200, 128) a
  la derecha. `[data-tape-side]` está vacío y su 0,0 es el centro del óvalo blanco (236, 74, radio 14): cabe una letra
  Bungee tinta de unos 22 px.
- **Bola mágica (`eightBallArt`, 240 x 240):** tinta con borde lila `#6a5cb0`, para que se vea sobre el fondo de la
  página. `[data-window]` está vacío y su 0,0 es el centro del líquido `#1d3f8f` (120, 128): el triángulo de la
  respuesta cabe en un círculo de radio 44.
- **Laberinto:** el canvas toma sus colores de `MAZE_COLORS`:

  | Clave   | Valor     | Uso               |
  | ------- | --------- | ----------------- |
  | `board` | `#e8c48a` | Tablero de madera |
  | `wall`  | `#8a5a33` | Paredes           |
  | `hole`  | `#201744` | Agujeros          |
  | `ball`  | `#c9d3e0` | Bola de acero     |
  | `shine` | `#ffffff` | Brillo de la bola |
