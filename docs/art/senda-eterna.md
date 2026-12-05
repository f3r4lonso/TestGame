# Dirección de arte de Senda Eterna

Un cuento de camino y ceniza dibujado con recortables: formas planas, gruesas y con contorno. Es la hermana pequeña del
salón (`docs/art/style-guide.md`): mismos tinta, crema y mostaza, mismo canto sólido, nada de degradados ni sombras
difusas. Los colores están en `games/senda/assets/palette.js` (`TILE = 32` y `PALETTE`).

## Estilo y distancia con Loop Hero

- **Vector plano, no píxel.** Todo se dibuja con `arc`, `rect` y `path` en el canvas, sin `imageSmoothingEnabled = false`,
  sin tramas ni cuadrículas de píxel, sin paleta apagada de 16 bits.
- **Contorno de tinta** `#201744` de 2 px en todas las criaturas y losetas con objeto; el suelo no lleva contorno.
- **Paleta saturada y cálida** (verdes de pradera, camino arena, mostaza y morado), lejos del gris verdoso de Loop Hero.
- **Formas redondeadas** (radio de 4 px en losetas y cartas, círculos en cabezas); ningún borde dentado imitando píxeles.
- Un solo rasgo de carácter por criatura. Si no cabe en 32 px, se quita.

## Estructura de `PALETTE`

| Grupo      | Contenido                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------- |
| `ground`   | `grass`, `grassAlt` (damero suave), `rock`, `water`, `waterDeep`, `void`, `grid`             |
| `path`     | `base` (arena), `edge` (borde), `mark` (huellas)                                             |
| `camp`     | `stone`, `wood`, `flame`, `flameCore`, `glow` (hoguera)                                      |
| `cards`    | color de loseta por id de carta: `nido`, `charca`, `osario`, `torre`, `huerto`, `lago`, ...  |
| `cardKind` | marco por tipo: `camino`, `paisaje`, `especial`                                              |
| `enemies`  | por id (`polilla`, `sapo`, `esqueleto`, `lobo`, `espectro`, `cosechador`): `body/accent/eye` |
| `heroes`   | `guardiana`, `invocador` (`body/accent/skin`) y `spirit` (`body/accent/eye`)                 |
| `ui`       | `ink`, `carpet`, `cream`, `mustard`, `tomato`, `white`, barras, ranuras y `focus`            |
| `elite`    | `border` dorado `#f7c23c` y `glow` crema                                                     |

`TILE` es el lado de una casilla en píxeles lógicos; el render escala el lienzo entero, no cada dibujo.

## Criaturas: una silueta cada una

El render dibuja primero la silueta con formas simples (cabe en 28 x 28 dentro de la casilla de 32).

| Id           | Silueta                                                                              |
| ------------ | ------------------------------------------------------------------------------------ |
| `polilla`    | Dos alas triangulares abiertas en V y un cuerpo fino; más ancha que alta             |
| `sapo`       | Semicírculo bajo y achatado, dos ojos que sobresalen arriba y boca ancha             |
| `esqueleto`  | Figura alta y estrecha: calavera redonda, costillas en tres rayas y piernas finas    |
| `lobo`       | Cuerpo horizontal alargado con dos orejas en punta y cola curva; el más bajo y largo |
| `espectro`   | Gota vertical con base ondulada, sin piernas; sostiene un farol (círculo ámbar)      |
| `cosechador` | Ocupa 2 x 2 casillas: capa en trapecio, capucha puntiaguda y guadaña en arco         |
| `guardiana`  | Escudo redondo al frente, casco con cresta, figura ancha y firme                     |
| `invocador`  | Túnica en campana con capucha y una esfera flotante en la mano                       |
| `spirit`     | Medio círculo translúcido con cola; el menor de todos (18 px), sin contorno grueso   |

No hay dos siluetas con la misma proporción: ancha baja (sapo, lobo), alta y fina (esqueleto, espectro), simétrica con
alas (polilla). Se pueden distinguir en gris.

## Cartas e iconos por tipo

El tipo se reconoce por la **forma del marco** y por su icono, nunca solo por el color:

| Tipo       | Marco                          | Icono (en la esquina)                    | Color     |
| ---------- | ------------------------------ | ---------------------------------------- | --------- |
| `camino`   | Rectángulo con esquinas rectas | Dos huellas en línea (sobre el camino)   | `#a8812f` |
| `paisaje`  | Rectángulo con esquinas de 12  | Montaña con árbol (al lado del camino)   | `#2f8a5a` |
| `especial` | Marco con esquinas cortadas    | Estrella de cuatro puntas (efecto único) | `#8a4fc2` |

Cada carta suma el color de `cards[id]` como fondo del dibujo central; el nombre va en una placa crema (ver contraste).

## Élite

Anillo dorado de 3 px (`elite.border`) por dentro del contorno de tinta y una corona de tres puntas sobre la cabeza.
El dorado lo usa solo la élite: ninguna otra pieza del juego es mostaza en el mapa.

## Contraste y texto

Todo texto cumple AA (4,5:1), con las cifras truncadas de la guía del salón. **Nunca hay texto sobre el suelo, el camino
ni la loseta de una carta**: va en una placa.

| Fondo   | Texto          | Contraste     | Uso                                   |
| ------- | -------------- | ------------- | ------------------------------------- |
| Crema   | Tinta          | 14,81         | Nombre y descripción de carta, avisos |
| Tinta   | Crema          | 14,81         | Contadores y rótulos sobre el mapa    |
| Tinta   | Mostaza        | 10,05         | Recursos, vuelta y título del jefe    |
| Moqueta | Crema / blanco | 11,69 / 13,08 | Panel de mano y mazo                  |
| Moqueta | Mostaza        | 7,93          | Rótulos de los paneles                |

Prohibidos: tinta sobre moqueta (1,26), crema sobre mostaza (1,47), cualquier texto sobre tomate.

Los **elementos que no son texto** piden 3:1 como mínimo (WCAG 1.4.11):

- Contorno de tinta frente al suelo: hierba 3,36, hierba alterna 4,00, agua 3,73, roca 3,82 y camino 8,68.
- Marcos de tipo de carta sobre crema: `camino` 3,21, `paisaje` 3,83, `especial` 4,72.
- Anillo élite (mostaza) contra el contorno de tinta que lo rodea: 10,05.
- Barra de vida: relleno tomate sobre fondo tinta, 4,27.

Los cuerpos de las criaturas **no** llegan a 3:1 contra todo el suelo (por ejemplo el sapo sobre la hierba, 1,48); se
reconocen por el contorno de tinta de 2 px, que sí cumple, y por la silueta. Los números de daño flotan sobre una
placa tinta con letra crema.

## Táctil y tamaños

- Zona de pulsación mínima de **44 px CSS** en carta de la mano, botón de velocidad, pausa, mazo e inventario; si el
  dibujo es menor, se amplía la zona invisible, no el dibujo.
- Cartas de la mano: al menos 64 x 88 px, separadas 8 px. Ranura de inventario: 44 x 44.
- Texto de interfaz de 16 px o más en Familjen Grotesk 500; rótulos cortos en Bungee, como en el salón.
- Foco de teclado: anillo blanco de 4 px más halo de tinta de 4 px (`ui.focus`), igual que `.push`.
- Nada depende solo de `:hover`: la descripción de una carta se abre también al tocar y mantener.
- Con `prefers-reduced-motion`, sin parpadeo de llamas ni vaivén de criaturas: pose fija.

## Pendiente

Atlas final de iconos y animación de ataque los decide Task 7 (`render.js`) con estas formas; si hace falta un color
nuevo, se añade a `palette.js` y a la tabla de esta guía.
