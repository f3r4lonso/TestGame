# Element TD: multijugador, oleadas y progresión

**Alcance y cautela.** “Element TD” designa distintas versiones de un mapa/mod y luego un juego independiente. Los datos cuantitativos cambian entre revisiones. Se priorizan la ficha oficial de Steam, guías comunitarias mantenidas por jugadores/desarrolladores y foros del equipo EleTD; se señala cuando la referencia no es documentación primaria o no permite fijar versión. Consulta de fuentes: 2 dic 2026.

## ¿Cómo funciona PvP/cooperativo y el envío de creeps?

### Takeaway
La línea central no consiste en enviar creeps en todos los modos: Element TD 2 separa supervivencia/FFA, equipos y cooperativo de “War”, su modo de ataque directo, donde los portales enfrentados y las torres convierten el daño en una interacción ofensiva. En SC2 el modo Wars ya se describía como envío de creeps por las torres, pero su balance y reglas no deben extrapolarse a WC3 o Dota 2.

### Cited Findings
- La ficha de Steam describe Element TD 2 como secuela independiente tras 15 años de desarrollo de mods publicados en Warcraft III, StarCraft II y Dota 2; el lanzamiento de Steam fue el 2 de abril de 2021. [Steam: Element TD 2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense/)
- En Element TD 2 FFA admite hasta 8 jugadores en campos individuales; quien termina una oleada puede iniciar la cuenta atrás de la siguiente para todos, de modo que terminar rápido puede presionar a los rivales. Es información de wiki comunitaria, sujeta a cambios por parche. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- En Teams, la misma wiki describe 2v2v2v2, campo compartido por pareja pero bolsas de oro separadas e ingresos de bajas compartidos. Co-op permite hasta ocho jugadores sobre un mapa compartido más grande; las bolsas de oro son separadas y se comparte el ingreso de bajas. Co-op ofrece configuraciones de caminos Balanced, 4-lane y 8-lane. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- En ETD2 War, ambos jugadores están en el mismo mapa y los creeps de cada cual salen de portales opuestos; las torres propias curan los creeps propios y dañan los contrarios. Se inicia en oleada 11 con tres elecciones y el ritmo evita las pausas normales. Team War es 2v2. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- El artículo de wiki señala que, desde el parche 1.6, en War ya no es necesario matar un boss elemental para desbloquear la elección. Tratar como dato versionado. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- Una respuesta de 2013 de WindStrike, identificado como diseñador/moderador en el foro oficial comunitario, describe SC2 Wars como modo más rápido que envía creeps a enemigos usando las torres construidas; lo califica de divertido, no necesariamente competitivo. El mismo comentario enumera modo de equipos de dos y modos opcionales/mazing. [EleTD.com: WCIII or SCII Ele TD?](https://forums.eletd.com/topic/3375-wciii-or-scii-ele-td/)
- Un hilo de diseño de WC3 de 2008-09 habla de Tower Wars como propuesta: centro para comprar creeps enviados al oponente, con bounty e ingreso por envíos. El autor discute límites, cadencia, stock, equilibrio y abusos; esto demuestra que la idea fue debatida, no que esa especificación se lanzara como modo de Element TD. [EleTD.com: New Mode — Tower Wars Mode](https://forums.eletd.com/topic/1337-new-mode-tower-wars-mode/)
- Element TD para Dota 2 fue un custom game independiente dentro del ecosistema de Dota 2; la ficha comunitaria de Steam lista jugadores 1–4 y duración de 20–40+ minutos, pero no documenta en detalle reglas de PvP/envío. [Steam Workshop: Element TD](https://steamcommunity.com/sharedfiles/filedetails/?id=626780182)

### Inferences
- Es útil concebir el multiplayer como tres reglas distintas, no como una sola: supervivencia paralela con presión temporal compartida (FFA), defensa compartida con economía individual (co-op), y War con interacción directa sobre el mismo espacio.
- Para un juego propio, separar decisión de “cuándo avanzar” de la simulación de oleada permite que FFA genere presión sin que el jugador rápido altere la composición del enemigo del otro.
- El diseño de envío directo debería tratar explícitamente ingreso, frecuencia, límites de unidades y concentración de ataques; los desarrolladores ya anticipaban que el ahorro para un ataque sorpresa podría ser dominante.

### Gaps
- No se ha establecido la versión exacta ni el reglamento completo de Element TD en cada build de Warcraft III, StarCraft II y Dota 2; en particular, las cifras de jugadores/oleadas de cada una.
- El hilo Tower Wars de WC3 citado es un hilo de diseño/concepto, no prueba de una versión publicada con esos detalles.
- No se encontró una fuente primaria accesible del juego Dota 2 que confirme la mecánica exacta de PvP o envío.

## ¿Cuál es el ritmo y estructura de oleadas/bosses?

### Takeaway
Las versiones recientes mantienen un patrón de progresión por oleadas que alterna defensa y elecciones; en la guía de ETD2, se elige cada cinco oleadas hasta la 50 y las elecciones elementales (salvo la primera) provocan boss. Las 55 oleadas “normales” desembocan en jefes recurrentes/supervivencia sin fin según la wiki, por lo que cifras y secuencia deben fecharse/validarse contra la versión objetivo.

### Cited Findings
- La guía de principiantes de ETD2 afirma que hay elección cada cinco oleadas hasta la 50, 11 elecciones en total. Cada elección elemental después de la primera invoca un boss asociado; el nuevo elemento se desbloquea al derrotarlo. [Guía de Steam: A Beginner’s Guide to Element TD 2](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- La misma guía describe 55 oleadas normales y, después, una sucesión interminable de Doom Lords orientada a superar puntuación/supervivencia. [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- La wiki de modos dice que todos los modos tienen 55 oleadas únicas y después aparecen oleadas de bosses para lograr la puntuación máxima; la guía de Steam complementa que el post-55 son Doom Lords interminables. La formulación “boss waves” de la wiki es menos específica. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes); [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- El hilo del mapa WC3 Element TD Survivor 4.3b explica una progresión donde desde el nivel 5 se elige un Guardián Elemental y después cada cinco niveles; dice que se deben derrotar 60 oleadas para completar esa variante. Es una versión explícita y distinta de la estructura de 55 oleadas de ETD2. [Hive Workshop: Element TD Survivor 4.3b](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/)
- En ETD2 War se comienza en la oleada 11 con tres picks, en vez de iniciar el ciclo convencional desde cero. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- La guía de Steam describe oleadas con elementos/atributos y aconseja consultar la pantalla de oleadas para fortalezas, debilidades y habilidades; resalta que composición de enemigos y tipo de daño exigen adaptación. [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)

### Inferences
- La elección periódica crea hitos de decisión legibles y permite introducir jefes como “examen” inmediato de una inversión nueva, en vez de limitarse a aumentar HP cada oleada.
- Un postgame infinito separa el objetivo de “completar campaña” del objetivo competitivo de puntuación; esto prolonga runs de forma orgánica pero requiere escalado y finalización inequívocos.
- Para el prototipo propio conviene definir explícitamente oleadas estándar, pausa/temporizador, jefe de hito y ciclo post-juego; no asumir que las ediciones históricas tienen la misma duración.

### Gaps
- No se obtuvo una lista fiable de composición, tiempos de spawn, HP, recompensas o intervalo de cada oleada. La guía no presenta el calendario completo y puede quedar desactualizada.
- La etiqueta “55 oleadas únicas” y el patrón de bosses son de la wiki ETD2 y no prueban que cada parche actual mantenga idénticos números.

## ¿Cómo funcionan economía, vidas e interacción entre jugadores?

### Takeaway
El núcleo económico de Element TD combina oro por bajas e interés sobre el oro no gastado, premiando tanto defensa eficiente como ahorro. ETD2 comparte ingreso de bajas en modos cooperativos/de equipo pero no necesariamente la bolsa completa de oro; la versión clásica WC3 añade una regla de fuga particular (los creeps vuelven al inicio), mientras los modos de enviar unidades plantean ingreso por presión ofensiva y transferencia de vidas.

### Cited Findings
- La guía de ETD2 identifica dos fuentes de oro: matar creeps e interés. El interés se acredita cada 15 segundos y, en el ejemplo base, es 2% del oro actual; una elección de interés agrega 0,6 puntos porcentuales según la guía y consume una elección de elemento. Especificación de la guía de Steam, posiblemente dependiente de balance/parche. [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- El hilo Hive Workshop de WC3 Element TD Survivor 4.3b describe 2% de interés cada 15 segundos y la posibilidad de elevar la tasa mediante una elección periódica en lugar de elegir elemento. También afirma que la fuga no quita el oro de bounty: el creep reaparece al principio del camino y puede volver a ser atacado. [Hive Workshop: Element TD Survivor 4.3b](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/)
- La wiki ETD2 afirma que Teams mantiene oro separado por jugador y comparte ingresos de kills; Co-op también comparte el ingreso por kills, con bolsas separadas. [Wiki ETD2: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- En el hilo original de Tower Wars, el diseñador propone un modelo alternativo donde las bajas dan bounty y los creeps enviados otorgan ingreso periódico según cantidad/fuerza. También examina cómo evitar el ahorro de grandes envíos, debatir si mantener interés y restringir creeps poderosos. Es discusión de diseño de 2009, no regla confirmada de juego. [EleTD.com: New Mode — Tower Wars Mode](https://forums.eletd.com/topic/1337-new-mode-tower-wars-mode/)
- En el mismo hilo, la propuesta dice que las vidas perdidas podrían transferirse al atacante (“no lives disappear”): un oponente que pierde vidas puede recuperarlas atacando a otra persona. Esto es una propuesta para Tower Wars, no regla general de Element TD. [EleTD.com: New Mode — Tower Wars Mode](https://forums.eletd.com/topic/1337-new-mode-tower-wars-mode/)
- El mapa WC3 de 4.3b permite hasta ocho jugadores según la descripción archivada de Hive Workshop. La guía general de ETD2 ubica hasta ocho en FFA y Co-op. [Hive Workshop](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/); [Wiki ETD2](https://eletd2.fandom.com/wiki/Game_Modes)

### Inferences
- El interés periódico introduce una elección de coste de oportunidad (torre inmediata frente a capital futuro); al compartir kills pero no el dinero acumulado, Co-op sincroniza la recompensa global sin borrar especialización económica individual.
- En PvP de envío, pagar unidades con la misma moneda de construcción hace que ataque y defensa compitan por presupuesto; ingreso recurrente por envíos puede convertir una ofensiva fallida en inversión de largo plazo.
- La idea de recuperar vidas por daño a terceros puede compensar a quien pierde terreno, aunque en FFA también puede crear coaliciones temporales o “farming” del jugador más débil; requiere reglas contra foco/abuso.

### Gaps
- No se ha podido confirmar desde fuente primaria el número inicial de vidas, penalización exacta por fuga, condiciones de eliminación ni posible transferencia de vidas en versiones publicadas.
- Tasas de interés, límites de unidades, bounty y reparto exacto de oro pueden variar por versión/modo; las cifras 2% / 15 s / +0,6% son de las fuentes consultadas para WC3 4.3b y la guía de ETD2, no una constante universal.

## ¿Qué cambia entre Warcraft III, StarCraft II, Dota 2 y Element TD 2?

### Takeaway
La evolución documentada es de un custom map de defensa por oleadas y elecciones elementales a una familia de versiones con modos alternativos y, finalmente, un juego standalone con modos diferenciados y metajuego de puntuación. El material más concreto sobre diferencias entre WC3 y SC2 es un comentario de diseñador de 2013; respecto a Dota 2 hay evidencia de existencia y continuidad, pero pocos detalles comparables de reglas.

### Cited Findings
- Element TD Survivor 4.3b para Warcraft III se presenta como custom game de hasta ocho jugadores, con elecciones de Guardianes desde nivel 5 y cada cinco niveles, combinaciones de torres, interés 2%/15s y 60 oleadas para terminar esa versión. [Hive Workshop: Element TD Survivor 4.3b](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/)
- WindStrike (diseñador de EleTD) dijo en 2013 que la versión SC2 tenía torres y balance considerablemente distintos; modo de equipos, mazing y Wars; Wars enviaba creeps a enemigos y era más rápido. Según su lista, SC2 quitó las torres elementales base, empezó desde torres amplificadas, eliminó mejoras de interés y cambió/reemplazó torres concretas. Son diferencias de ese momento/revisión, no necesariamente definitivas. [EleTD.com: WCIII or SCII Ele TD?](https://forums.eletd.com/topic/3375-wciii-or-scii-ele-td/)
- El mismo diseñador explica que el modo Hero de SC2 duplicaba de facto HP mediante escudo y daba a los creeps posibilidad de esquivar; son notas de balance históricas de 2013, no deben tratarse como mecánica universal. [EleTD.com: WCIII or SCII Ele TD?](https://forums.eletd.com/topic/3375-wciii-or-scii-ele-td/)
- La ficha de Steam de Element TD 2 declara que el mod original se descargó más de 5 millones de veces en conjunto entre Warcraft III, StarCraft II y Dota 2, y que ETD2 es una secuela standalone. No desglosa cifras por plataforma. [Steam: Element TD 2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense/)
- La edición Dota 2 se publicó como custom game; el workshop la describe con 1–4 jugadores y partidas de 20–40+ minutos. Es una fuente de workshop para la ficha, no documentación oficial de reglas. [Steam Workshop: Element TD](https://steamcommunity.com/sharedfiles/filedetails/?id=626780182)
- ETD2 suma modos FFA, Teams, Co-op, War y Team War en la wiki comunitaria; el juego también tiene Mazing Expansion oficial, que incorpora Mazing jugable en single/multiplayer y mapas/campaña co-op mazing. [Wiki ETD2](https://eletd2.fandom.com/wiki/Game_Modes); [Steam: Mazing Expansion](https://store.steampowered.com/app/2177070/Element_TD_2_Mazing_Expansion/)

### Inferences
- No es seguro portar estrategias de WC3 a SC2/ETD2: el equipo hizo cambios significativos en economía y torres, y los hitos de oleadas varían (p. ej., 60 oleadas en WC3 Survivor 4.3b frente a 55 + postgame en la guía/wikia de ETD2).
- La característica estable entre generaciones parece ser el juego de defensa elemental y combinación de torres; el “multiplayer” evoluciona con reglas separadas (modos de envío, equipos, co-op, competición por score) según capacidades y balance de cada edición.

### Gaps
- No se recuperó una tabla primaria/versionada de cambios de modo, oleadas, vidas y economía desde WC3 hasta SC2 y Dota 2.
- La respuesta del diseñador sobre SC2 es de 2013 y describe diferencias tal como estaban entonces; no es changelog exhaustivo ni confirma el estado final del arcade.
- Se necesita inspección directa del custom game de Dota 2 o documentación de sus creadores para afirmar equivalencias específicas de PvP, co-op, vidas o economía frente a las otras ediciones.

## Observaciones aplicables al diseño propio

- Separar modos por el tipo de presión: velocidad de progreso compartida (FFA), trabajo en mapa común (co-op) e interacción ofensiva directa (War).
- Si el objetivo es cooperación real sin economía completamente común, compartir recompensa por kills y conservar billeteras individuales es un patrón documentado en ETD2 Teams/Co-op.
- El interés sobre oro no gastado recompensa previsión pero amenaza con acumulación/ataques tardíos; controlar cadencia, stock, coste, ingreso y límites de envío debe ser parte del diseño inicial.
- Los bosses asociados a decisiones de progresión vinculan una elección estratégica a una prueba inmediata; un ciclo postgame sin fin funciona mejor como reto de puntuación que como condición de victoria convencional.
- Validar todo número para una versión concreta antes de implementarlo: la evidencia comparada ya muestra 60 oleadas en WC3 Survivor 4.3b y 55 + Doom Lords en ETD2, además de reglas alteradas por parche en War.
