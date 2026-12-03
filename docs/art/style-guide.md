# Guía de estilo del salón recreativo

Un salón de máquinas de barrio: muebles esmaltados, moqueta chillona, carteles gordos y un jefe que no da un palo al
agua. Todo es plano, grueso y se puede apretar.

## Color

| Nombre  | Valor     | Uso                                                 |
| ------- | --------- | --------------------------------------------------- |
| Tinta   | `#201744` | Texto, marcos de pantalla y fondo de la página      |
| Moqueta | `#33246b` | Suelo y paneles oscuros                             |
| Pared   | `#1b8487` | Pared del pasillo                                   |
| Mostaza | `#f7c23c` | Botón principal, carteles de zona, bordes de acción |
| Tomate  | `#e9472f` | Botón prohibido, avisos, acentos grandes            |
| Crema   | `#fff1d2` | Papeles, bocadillos, marquesinas y texto en oscuro  |

El color de cada mueble está en `cabinetColors` (`games/portal/assets/cabinet-art.js`).

Contraste (hace falta 4,5 en texto normal; 3 en texto de 24 px, o de 19 px en negrita):

| Fondo         | Texto que sirve                                         | Evitar                                 |
| ------------- | ------------------------------------------------------- | -------------------------------------- |
| Tinta         | Crema (14,8), blanco (16,6), mostaza (10,1)             |                                        |
| Moqueta       | Crema (11,7), blanco (13,1), mostaza (7,9)              | Tinta                                  |
| Mostaza       | Tinta (10,1)                                            | Blanco y crema                         |
| Crema, blanco | Tinta (14,8 y 16,6)                                     | Mostaza                                |
| Pared         | Solo grande: blanco (4,47), crema (4,0)                 | Texto normal: ponlo en una placa crema |
| Tomate        | Solo grande: tinta (4,27), blanco (3,88) o crema (3,47) | Texto normal de cualquier color        |

Mostaza sobre pared da 2,7: un cartel de zona con ese color necesita una placa tinta detrás.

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

| Uso              | Letra         | Tamaño                        | Interlineado |
| ---------------- | ------------- | ----------------------------- | ------------ |
| Rótulo de puerta | Bungee        | `clamp(1.75rem, 6vw, 3.5rem)` | 1            |
| Cartel de zona   | Bungee        | `clamp(2rem, 6vh, 4rem)`      | 1            |
| Título de panel  | Bungee        | `1.5rem`                      | 1.1          |
| Rótulo pequeño   | Bungee        | `1.125rem`                    | 1.1          |
| Voz del jefe     | Familjen, 700 | `1.1875rem`                   | 1.35         |
| Texto            | Familjen, 500 | `1rem`                        | 1.45         |
| Nota             | Familjen, 500 | `0.875rem` (nunca menos)      | 1.4          |

Los campos de texto usan 16 px o más, para que el móvil no amplíe la página. Líneas de 70 caracteres como máximo.

Las dos fuentes son subconjuntos latinos de Google Fonts y cubren las tildes, ü, ñ, ¿, ¡, « y ». Su licencia OFL está
al lado de cada archivo y se publica con ellas.

## Botones

Un botón es una pieza de plástico: canto inferior sólido, sin difuminar, y al pulsarlo baja hasta tocar el fondo.

```css
.push {
  min-height: 44px;
  padding: 12px 20px;
  border-radius: 14px;
  background: #f7c23c;
  color: #201744;
  font-weight: 700;
  box-shadow: 0 7px 0 #a8740c;
}
.push:active {
  transform: translateY(7px) scale(1.04, 0.94);
  box-shadow: 0 0 0 #a8740c;
}
```

- Principal: mostaza y tinta. Secundario: crema y tinta, canto `#c9ad78`.
- Tomate, canto `#8f2114`: solo para lo prohibido o lo que borra, con texto de 19 px en negrita o mayor.
- Zona táctil mínima de 44 px. Nada depende solo de `:hover`.
- Foco: `outline: 4px solid #fff` con `box-shadow: 0 0 0 8px #201744`, para que se vea sobre cualquier fondo. Si el
  botón ya tiene canto, añade ambas sombras en la misma regla.

Los radios dependen de la pieza: mueble 22 px, botón 14 px, papel 4 px. Un papel nunca parece un botón.

## Tono

- Frases cortas, en español y de tú. Los botones dicen lo que hacen: "Entrar al salón", "Devolver al jefe".
- El jefe es vago y gruñón. Se queja del trabajo, del timbre y de su siesta, nunca de quien juega.
- Es horrendo de forma absurda: pelos, verruga, baba y lamparones. Nada en él alude a grupos reales de personas.
- Los errores explican qué hacer, aunque los diga el jefe.

## Dibujos de las máquinas

`cabinetArt(id)` devuelve el contenido de un lienzo de 140 x 110, a sangre. Va dentro de un
`<svg viewBox="0 0 140 110" aria-hidden="true">` que recorta lo que sobra; el nombre del juego lo da el botón. Si la
pantalla tiene esquinas redondeadas, las pone el mueble.

Las piezas móviles llevan una clase `loop-*`, distinta en cada juego, y en reposo el dibujo ya está completo. Esas
piezas no llevan atributo `transform`, porque una transformación CSS lo sustituiría.

| Juego         | Piezas                                                                 |
| ------------- | ---------------------------------------------------------------------- |
| `mago`        | `loop-flag`, `loop-orb`                                                |
| `fruitninja`  | `loop-half-a`, `loop-half-b`, `loop-juice`, `loop-spark`, `loop-slash` |
| `arcanoel`    | `loop-brick`, `loop-ball`, `loop-paddle`                               |
| `snake`       | `loop-snake`, `loop-apple`                                             |
| `tetris`      | `loop-piece`                                                           |
| `2048`        | `loop-tile`, `loop-merge`                                              |
| `minesweeper` | `loop-mine`, `loop-flagged`                                            |
| `memory`      | `loop-match-a`, `loop-match-b`, `loop-card`                            |
| `chess`       | `loop-knight`                                                          |
| `go`          | `loop-stone`                                                           |
| `checkers`    | `loop-king`                                                            |
| `connect4`    | `loop-disc`                                                            |
| `tictactoe`   | `loop-mark`, `loop-line`                                               |
| `battleship`  | `loop-wave-back`, `loop-ship`, `loop-wave-front`, `loop-target`        |
| `solitaire`   | `loop-ace`                                                             |

Ningún dibujo usa personajes ajenos. Los de Monstruomemo son monstruos propios.

## El jefe

`bossArt({ body })` devuelve un SVG completo: `counter` (500 x 460, su borde inferior se apoya en el mostrador) o
`chair` (460 x 600, con la butaca; el borde inferior es el suelo). Los dos pueden convivir en la página.

- **Dormido** es el estado de partida. **Despierto:** `[data-part='lid'] { transform: translateY(-30px) }` y
  `[data-part='sleep'] { visibility: hidden }`. Vale igual en los dos cuerpos.
- **Nariz:** `[data-part='nose']`. Se aplasta con `transform-box: fill-box` y `transform-origin: center`.
- **Bolsillo:** `<g data-pocket>` está vacío y su 0,0 es el centro de la boca del bolsillo. Cabe un aparato entre
  x -28 y 28, e y -44 y 48. El frente del bolsillo tapa lo que queda por debajo de 0.
- El SVG no lleva nombre accesible: lo pone quien lo inserta, según el estado del jefe.
