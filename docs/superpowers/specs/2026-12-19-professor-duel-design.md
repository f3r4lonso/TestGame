# The Examiner: diseño, historia y lista de arte

Estado: **borrador para aprobar**. Nada de código hasta aprobarlo.

## Intención

Un niño suizo pidió un juego donde un profesor te hace preguntas muy difíciles de matemática, física y química.
Si fallas, él te golpea. Si aciertas, tú lo golpeas a él. Es una novela visual oscura, en 2D, pixel art de 16 bits y
**todo el texto del juego en inglés**. La interfaz del portal sigue en español.

## Objetivos y no objetivos

- Objetivo: que se sienta como una historia corta y opresiva con un final satisfactorio.
- Objetivo: el castigo del profesor pesa; la humillación que le devuelves hace reír.
- Objetivo: jugable en escritorio y móvil, sin errores de consola, dentro de las convenciones del proyecto.
- No objetivo: animaciones de combate. Los golpes son **escenas estáticas** que aparecen después de contestar.
- No objetivo: servidor, multijugador o cuentas. Solo se guarda la puntuación con `Scores`.
- El profesor se llama **Rudolf Steiner**, como el educador original (decisión del usuario). Es una caricatura satírica
  de un personaje histórico fallecido, dentro de una historia de ficción.
- Antiobjetivo: atribuirle hechos, citas o doctrinas reales, o mostrar a grupos reales de personas. Su maldad en el
  juego es ficticia (crueldad, soberbia y desprecio en el aula), nada más.

## Enfoques considerados

1. **Novela visual 2D con escenas estáticas (elegido).** Texto, retratos, fondos y escenas de golpe. Poco código,
   mucho arte, historia clara.
2. Combate 2D con sprites animados. Contradice lo que pidió el usuario (sin animación de combate) y cuesta mucho más.
3. Aspecto PS1 en 3D. Proyecto mucho mayor; descartado por el usuario.

## Resumen de reglas

- Pantalla de 320 x 180 px lógicos, escalada por números enteros (`image-rendering: pixelated`).
- Cada pregunta tiene 4 respuestas (opción múltiple), de matemática, física o química.
- Vida: **5 para ti y 5 para el profesor**. Fallar te quita 1; acertar le quita 1.
- Tras cada respuesta hay una escena de golpe (3 variantes por lado, para que no se repitan seguido).
- La partida termina cuando una de las dos barras llega a 0. Hay un final distinto para cada resultado.
- Los golpes crecen en gravedad: el castigo número 4 y 5 es más duro que el 1.
- Dificultad creciente: las rondas 1-2 son de nivel escolar alto, 3-4 de bachillerato, 5+ de universidad.
- Puntuación: aciertos × 100, bono por vida restante, bono por racha. Se guarda con `Scores`.

## La historia

Escuela de los Alpes, de noche. Eres un alumno que llegó tarde y quedó encerrado con el profesor Rudolf Steiner, que dice
darte "una última lección".

### Secuencia completa

| #   | Pantalla                | Qué pasa                                                                                   | Arte                         |
| --- | ----------------------- | ------------------------------------------------------------------------------------------ | ---------------------------- |
| 1   | Título                  | Logo, "Press to begin". Una sola lámpara sobre el pupitre.                                 | `title`                      |
| 2   | Intro 1: la puerta      | Llegas tarde; la puerta se cierra sola con un golpe sordo.                                 | `bg-corridor`                |
| 3   | Intro 2: el aula        | Aula vacía, un pupitre al centro y una silueta al fondo.                                   | `bg-classroom`               |
| 4   | Intro 3: el profesor    | Se vuelve. Primer retrato. Frase de presentación.                                          | `portrait-prof-neutral`      |
| 5   | Intro 4: la regla       | Explica: «Right answers are for you to enjoy. Wrong answers, for me.»                      | `portrait-prof-smile`        |
| 6   | Ronda de preguntas      | Fondo según la materia, retrato, pregunta, 4 botones, dos barras de vida.                  | `bg-math/physics/chemistry`  |
| 7a  | Fallo: golpe del profe  | Pantalla oscura, escena estática del golpe, texto seco, vibración.                         | `hit-player-1..3` (+ heavy)  |
| 7b  | Acierto: golpe tuyo     | Escena estática ridícula, el profe pierde la compostura, texto cómico.                     | `hit-prof-1..3`              |
| 8   | Reacción                | El retrato del profesor cambia de cara según su vida y tu racha.                           | retratos                     |
| 9   | Interludio (vida 3 y 1) | Texto de historia: el profesor se descompone o se enfurece.                                | `bg-classroom-dark`          |
| 10a | Final: ganas            | El profesor humillado huye o cae; amanece; la puerta se abre.                              | `end-win-1..2`               |
| 10b | Final: pierdes          | Te deja una "nota" y la puerta nunca se abre; plano final inquietante.                     | `end-lose-1..2`              |
| 11  | Resultados              | Puntuación, mejor racha, botón "Play again".                                               | `bg-results`                 |

### Guion de ejemplo (en inglés, para ajustar tono)

- Título: *The Examiner*. Subtítulo: *Class is never dismissed.*
- Intro: «You are late. Sit.» / «Tonight we have an exam. A short one. For you.»
- Pregunta: «Integrate: ∫ 2x dx. Do not guess. I can tell when you guess.»
- Golpe fuerte: «The ruler cracks across your hand. You hear it before you feel it.»
- Golpe cómico (acierto): «His chair slides away. He sits on the floor, wig first. A chalk cloud rises.»
- Vida del profesor en 1: «Impossible… I wrote this exam myself.»
- Final: ganas: «Dawn. His coat hangs on the door. The door is open.»
- Final: pierdes: «"See me after class," says the note. It is already after class.»

### Golpes (todos estáticos, un cuadro por escena)

Del profesor (serios, fuertes, riguroso):
1. La regla de madera cae sobre la mano (primer plano, línea roja, polvo de tiza).
2. Un libro enorme cerrado de golpe frente al pupitre; ves tus manos temblar.
3. Un golpe con la pizarra borrada: tu silueta contra la pared, el cuaderno por el aire.
4. (Pesado, vida 2 o menos) La sombra del profesor llena toda la pantalla; solo se ve el golpe de la regla.
5. (Pesado, último) Pantalla casi negra, solo la lámpara y su mano alzada.

Tuyos (ridículos y vergonzosos):
1. Su peluca sale volando y queda colgada de la lámpara.
2. Se sienta en la silla que no estaba: sentado en el suelo, entre papeles y tiza.
3. Un pastel de tiza y migas en la cara, con los lentes torcidos.
4. (Con racha) Su corbata queda atada a la pizarra y él está estirado como un globo.
5. (Último) Los pantalones se le caen, con calzoncillos con corazones: él se esconde tras el libro.

## Lista de arte necesario

Resolución de trabajo: 320 x 180 para fondos y escenas; los retratos son 96 x 96. Paleta común y oscura (ver abajo).

### A. Personajes (hoja de referencia primero)

1. **Hoja de referencia del profesor**: cuerpo completo, frente y perfil. Figura alta y delgada, traje negro, chaleco,
   lentes redondos, ojos hundidos, mirada fría. **Se genera primero**: todo lo demás debe parecerse a ella.
2. **Retratos del profesor (96 x 96)**: `neutral`, `smile` (sonrisa fría), `angry`, `furious`, `hurt` (humillado),
   `broken` (descompuesto, con la peluca torcida). Son 6.
3. **Alumno/jugador**: no se ve la cara; solo manos, hombros y la mochila en las escenas de golpe.

### B. Fondos (320 x 180)

`title`, `bg-corridor`, `bg-classroom`, `bg-classroom-dark`, `bg-math`, `bg-physics`, `bg-chemistry`, `bg-results`.
Los tres de materia comparten aula, pero con detalles distintos (pizarra de fórmulas, péndulo y planos, probetas).

### C. Escenas de golpe (320 x 180)

`hit-player-1..5` y `hit-prof-1..5`. Son 10 cuadros. Las escenas pesadas del profesor son más oscuras y de menos color.

### D. Finales (320 x 180)

`end-win-1..2` (el profesor huye; amanece con la puerta abierta) y `end-lose-1..2` (la nota; la puerta cerrada).

### E. Interfaz

Marco del cuadro de texto, botón de respuesta (normal, pulsado y desactivado), barras de vida con corazones
(llenos y vacíos), iconos de materia (π, átomo, probeta), flecha de "continuar" y cursor.

### Total aproximado

1 hoja + 6 retratos + 8 fondos + 10 escenas de golpe + 4 finales + ~12 piezas de interfaz = **unas 40 piezas**.

## Dirección de arte

- Pixel art de 16 bits, 2D, sombrío: madera oscura, luz de lámpara verdosa y mucho negro.
- Paleta limitada de **16 a 24 colores**, repartida en todas las piezas. Parte de la tinta del portal `#201744`.
- Un acento cálido (ámbar de la lámpara) y uno de peligro (rojo apagado para los golpes del profesor).
- Los golpes tuyos usan un acento más claro y colorido para que se note el contraste cómico.
- Sin neón, sin degradados suaves ni sombras difusas, como el resto de la guía.
- El arte se genera con un modelo de imágenes, luego se reduce a la resolución de trabajo con **cuantización a la
  paleta**. Así un solo estilo manda en todo. Hay que añadir una sección a `docs/art/style-guide.md`.

## Preguntas

- Banco inicial: **45 preguntas** (15 por materia), con 3 niveles. Cada una: enunciado, 4 respuestas, 1 correcta y
  una breve explicación que se muestra tras el fallo.
- Las preguntas se escriben a mano y se revisan una a una. No se confía en un modelo para la corrección.
- Orden aleatorio por nivel, sin repetir en una partida.

## Código (esbozo)

- `games/examiner/index.html`, `game.js`, `questions.js`, `story.js` y `assets/`.
- Máquina de estados: `title → intro → question → hit → … → end → results`.
- Se registra en el salón como una máquina nueva (esto es un cambio aparte en el portal).
- Pruebas: lógica de vida, selección de preguntas sin repetir y un recorrido e2e de Playwright.
- Peso: las imágenes no cuentan en la carga inicial del salón (solo se descargan al abrir el juego).

## Decisiones que tomé yo (a revisar)

- Nombre de trabajo: *The Examiner*; carpeta `games/examiner`.
- Nombre del profesor: **Rudolf Steiner**, exacto, por decisión del usuario. Se le llama «Herr Steiner» o «Dr. Steiner».
- Su aspecto es una caricatura inspirada en sus retratos históricos conocidos (traje oscuro, bigote, gesto severo).
- Vida 5 contra 5; 45 preguntas; 3 variantes de golpe por lado al menos, 5 en total.
- Opción múltiple con 4 respuestas.
- Resolución base de 320 x 180.

## Fuera de este documento

Aún falta que el usuario apruebe este diseño. Después viene el plan de implementación y la generación de arte.
