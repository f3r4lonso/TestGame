# Truco contra el jefe

## Alcance

Partida local de Truco argentino mano a mano contra el jefe del salón, con las 40 cartas pixel art que ya están en `games/truco/`. Antes de repartir, el jugador elige «15 puntos · solo malas» o «30 puntos · 15 malas y 15 buenas». Se juega sin flor ni selector de dificultad; el jefe usa el bot medio de Truquito. Al terminar, se puede jugar una revancha con el mismo formato o elegir otro.

El objetivo de esta etapa es que el duelo sea jugable desde el salón y en la página del juego, con ratón, teclado y controles táctiles. El modo en línea con un amigo queda para una etapa posterior.

## Enfoque elegido

- **Reutilizar el motor y un bot de Truquito en una mesa propia.** Conserva las reglas ya implementadas y la baraja y el estilo del salón. La base es la [revisión `c0dd2c8` de Truquito](https://github.com/pedrolaino/truquito/tree/c0dd2c87ae2bdd2bbf64b42c13a06bf48309cde1), con su atribución MIT. Se reutilizarán los módulos necesarios como ESM estático, sin introducir un build para el portal.
- Usar toda la aplicación de Truquito también reutilizaría su interfaz y su transporte, pero traería herramientas que el portal no necesita y dificultaría integrar nuestras cartas y al jefe.
- Escribir reglas y bot propios daría control total, a costa de volver a implementar y validar los cantos, las pardas y el comportamiento del rival.

## Entrada y flujo de partida

El catálogo presenta «Truco contra el jefe» en Cartas y lo abre con el reproductor de juegos locales del salón. La mesa identifica al jefe, muestra sus cartas boca abajo y deja visibles el marcador, el turno y las cartas jugadas. En partidas a 30, el marcador cuenta las malas hasta 15 y las buenas a partir de ahí, por separado para cada jugador. Las cartas propias y los botones de canto solo permiten acciones legales. Se muestran los cantos del jefe, el resultado de cada mano y quién ganó la partida; los estados importantes se anuncian también para lectores de pantalla.

```text
El jefe · marcador                  [dorso] [dorso] [dorso]
Cartas jugadas                          Última jugada o canto
Tú · marcador                       [carta] [carta] [carta]
Acciones disponibles              [Envido] [Truco] [Ir al mazo]
```

La mesa usa la guía visual del salón y las convenciones del jefe. Los tamaños, colores y tiempos de respuesta quedan a criterio de implementación, con foco visible y objetivos táctiles que se puedan pulsar sin solapar las cartas.

## Reglas y separación del motor

Truquito decide las reglas, el turno, la legalidad y el puntaje. Se mantiene su convención para la falta envido querida: faltante del líder hasta el objetivo, aunque gane quien va detrás. El bot recibe su vista por asiento y las acciones legales, sin acceso a la mano real del jugador. La mesa mapea palo y rango a `games/truco/data/deck.json` y conserva la atribución del arte local.

La página controla la partida en esta versión. El núcleo y la proyección por asiento quedan separados de la interfaz, para que Node pueda ser la autoridad de la partida en línea cuando se haga ese modo.

## Verificación

Comprobar el mapeo de las 40 cartas, ambas metas y el paso de malas a buenas, cantos y respuestas, falta envido, pardas, cierre de partida y revancha. Probar desde el catálogo y desde la página directa, en escritorio y móvil, incluidos el foco y el teclado. Verificar que la primera carga del salón respeta su presupuesto y que no carga el motor ni la baraja antes de abrir el juego.
