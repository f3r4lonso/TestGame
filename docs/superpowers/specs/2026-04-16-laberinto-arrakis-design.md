# Laberinto de Arrakis

## Objetivo

Mantener el juego de tablero deslizante de *Labyrinth* con personajes, cartas de objetivo y tablero inspirados en *Dune*. La única regla nueva es el gusano: cada inserción lo atrae, y el jugador puede aprovechar el cambio de pasillos para que intercepte a un rival. Gana quien complete sus objetivos y vuelva primero a su base.

El juego independiente del catálogo del salón ofrece una partida individual contra 1–3 bots y partidas para 2–4 personas por turnos en un mismo dispositivo. Es jugable en escritorio y móvil. Los bots usan las mismas reglas y deciden sus jugadas a partir de su carta activa y el tablero.

## Enfoques

- **Martillo fremen:** cada persona podría invocar al gusano una vez por partida. Interfiere poco con el juego original, pero deja al gusano al margen de la mayoría de los turnos.
- **Ruido de las losetas (elegido):** cada inserción atrae al gusano hacia la loseta recién colocada. Deslizar una fila o columna sirve para abrirse camino y, al mismo tiempo, dirigir el peligro hacia un rival. El jugador debe poder prever ambas consecuencias antes de confirmar.

## Tablero y objetivos

- Tablero de 7 × 7 con 16 losetas fijas, 33 móviles y una loseta sobrante. Las cuatro esquinas son las bases. La loseta sobrante se puede girar e insertar por una de las flechas de los bordes; no se permite deshacer directamente la inserción anterior.
- Tras el deslizamiento, las fichas que salen con la loseta expulsada reaparecen sobre la recién insertada. La loseta expulsada pasa a ser la sobrante.
- Cada persona empieza en su base con 3 vidas y recibe su parte de las 24 cartas de objetivo. En cada momento solo consulta su propia carta activa. Cada carta corresponde a un objetivo del tablero, por ejemplo, especia, un ornitóptero o un destiltraje. El objetivo se completa al terminar el movimiento en su loseta; pasar por encima no basta.
- Después del gusano, la persona en turno puede llegar a cualquier casilla conectada por pasillos o quedarse donde está. Completar la última carta activa el regreso a la base: la victoria se comprueba al cerrar el movimiento en la base propia con todas las cartas completadas.

## Turno del gusano

Los detalles de esta sección son reglas propuestas para hacer previsible la idea elegida.

1. El gusano empieza en la casilla central. Su posición persiste entre turnos y se desplaza con su loseta, igual que las fichas de jugadores; si la loseta lo expulsa, reaparece en la inserción.
2. Tras confirmar una inserción y antes de mover el personaje, el gusano busca el camino más corto por los pasillos abiertos hacia la nueva loseta. Si no hay una ruta completa, intenta llegar a la casilla conectada que más lo acerque a la inserción. Avanza hasta tres casillas por ese camino o permanece en su lugar si no puede acercarse. Si hay empate entre rutas, se aplica un orden fijo de vecinos: arriba, derecha, abajo e izquierda.
3. En cada casilla a la que entra, captura a la primera ficha vulnerable que encuentre y se detiene allí. Si hay varias, captura a la primera en orden de turno empezando por quien está jugando. Cualquier persona puede caer en su propia maniobra; cada base protege únicamente a su dueño. La posición inicial del gusano antes de avanzar no cuenta como entrada en una casilla.
4. Una captura resta una vida y devuelve la ficha a su base sin perder las cartas completadas. Con cero vidas, la ficha se retira de la partida. Si el gusano captura a quien está en turno, el turno termina sin movimiento ni objetivo. El último superviviente sigue jugando hasta completar la misión y volver a su base; si nadie queda en pie, la partida termina sin ganador.

## Cómo se juega en pantalla

Antes de confirmar la inserción, al elegir una flecha se muestran el tramo que recorrería el gusano y la posible captura, incluidos los cambios causados por el deslizamiento. Debe funcionar también con toque, sin depender de pasar el cursor. Tras confirmar, se muestra el movimiento del gusano y después se resaltan las casillas accesibles para el jugador. La posición del gusano está señalada en el tablero y se anuncia en texto. La carta activa se presenta con el nombre del objetivo y el número que lo identifica en el mapa. En solitario la carta del jugador aparece desde que empieza la partida; en local, cada persona revela su carta tras recibir el dispositivo.

La selección final de personajes, los 24 objetivos concretos, sus ilustraciones y el nombre comercial del minijuego quedan a criterio de implementación. La interfaz será en español, sin añadir dependencias y sin cargar el juego en la primera visita al salón.

## Criterios de aceptación

- Una partida permite competir por objetivos distintos en el mismo tablero y valida la restricción de no invertir la última inserción.
- Una inserción puede provocar una captura rival o propia. La previsualización coincide con el resultado, incluso con rutas empatadas, fichas expulsadas o una ruta bloqueada.
- Una captura devuelve a base con una vida menos, conserva objetivos y elimina al jugador al perder la tercera vida.
- Completar los objetivos solo da la victoria al regresar a la base; el flujo de turnos se puede jugar con ratón o toque.
