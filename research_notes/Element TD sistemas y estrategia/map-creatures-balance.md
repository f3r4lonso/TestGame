# Element TD: mapa, criaturas y balance

## Evolución entre ediciones y estructura del mapa

### Takeaway
La continuidad central es el ciclo de defensa elemental y lectura anticipada de oleadas, mientras que las ediciones amplían la estructura de mapas, modos y soporte competitivo. Para un TD del repositorio conviene preservar la legibilidad táctica del recorrido y variar el desafío por geometría, sin confundir variedad visual con diferencias funcionales.

### Cited Findings
- El archivo de Warcraft III «Element TD Survivor 9.5», atribuido a MrChak y h3, describe seis elementos (Fire, Earth, Light, Nature, Water, Darkness), torres híbridas y 60 oleadas; la página de mapas describe la edición como una defensa para sobrevivir oleadas. [WC3Maps: Element TD Survivor 9.5](https://wc3maps.com/map/236880)
- En los foros oficiales, el equipo identifica Warcraft III 4.3b como su última versión oficial; 9.4 se describe como una versión no oficial publicada después de abrir el mapa. Un desarrollador recuerda modalidad 2v2 por equipos en SC2 y cooperación completa en Dota 2, pero no confirma modo cooperativo oficial en WC3. [EleTD.com: coop mode for WC3](https://forums.eletd.com/topic/95816-element-td-coop-mode-for-wc3)
- La página oficial de Steam presenta Element TD 2 como culminación de 15 años de desarrollo, con 6 elementos, 59 torres, 55 oleadas y un jefe final en bucle sin fin; lista 26 mapas con biomas únicos. [Steam: Element TD 2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense)
- La wiki de ETD2 describe mapas cooperativos de hasta ocho jugadores, con estilos de rutas equilibrado, cuatro carriles u ocho carriles, y distintas longitudes y número de pasadas. Es una fuente comunitaria, no documentación primaria. [Element TD 2 Wiki: Game Modes](https://eletd2.fandom.com/wiki/Game_Modes)
- La guía de estrategia de Warcraft III señala que las zonas donde los creeps pasan más de una vez aumentan el tiempo útil de ataque; su foro también recomienda colocar torres según alcance, vueltas del camino y rol (por ejemplo, torres de alcance largo en puntos con cobertura amplia). [Steam Community: Beginner's Guide to Element TD 2](https://steamcommunity.com/sharedfiles/filedetails?id=2360427994); [EleTD.com: Basics of Element TD](https://forums.eletd.com/topic/945-basics-of-element-td)
- Un registro de cambios de ETD2 muestra que los mapas y las condiciones se siguen iterando: la versión 1.6 añadió mapas/variantes y ajustó la vida base en varios modos. [Element TD 2 Wiki: Version 1.6](https://eletd2.fandom.com/wiki/Version_1.6_-_New_Maps,_New_Variants,_Ranked_Ban_Phase!)
- La edición de Dota 2 recibió elogios por su interfaz informativa, marcador y estadísticas, pero una reseña de lanzamiento advirtió que entonces no tenía soporte para ocho jugadores. La reseña infería que las estadísticas venían de WC3; esa inferencia no prueba equivalencia exacta de balance. [Gamesear: Dota 2 edition launch review](https://www.gamesear.com/news/the-classic-element-tower-defense-is-now-available-in-dota-2)

### Inferences
- **Recomendación propia para el repositorio:** implementar primero un camino fijo con 2–3 segmentos de doble cobertura, visualmente claro y con puntos estratégicos reconocibles. Más adelante, mapas alternativos pueden cambiar el número de curvas, cruces o longitud efectiva, conservando el mismo sistema de oleadas.
- Mantener mapa, reglas de creeps y balance como datos separados facilitará crear variantes sin duplicar la lógica del juego.
- Mostrar previsualización del camino, alcance de torre y próxima entrada/salida reduce el coste de aprendizaje de la colocación; el interés de ETD2 en mapas con distintas pasadas y la guía de colocación sustentan esa prioridad.

### Gaps
- No encontré una cronología primaria, completa y verificable que enumere cada cambio de geometría desde Warcraft III hasta Dota 2. La fuente oficial hallada aclara hitos de modos, pero no especifica todas las diferencias de trazado.
- La cifra de 26 mapas corresponde a la ficha de Steam consultada, susceptible de cambiar con actualizaciones.

## Diseño visual, arte y comunicación táctica

### Takeaway
La identidad visual de Element TD se apoya en asociar elementos con torres reconocibles y en hacer que información crítica (debilidades, alcance, siguiente oleada) sea visible durante la partida. En un juego web pequeño, priorizar lectura y contraste sobre fidelidad a un estilo 3D concreto.

### Cited Findings
- La ficha de Steam describe seis elementos que se combinan en 59 torres y requiere anticipar el elemento de las oleadas; esta diversidad convierte iconografía y lectura elemental en información de juego, además de decoración. [Steam: Element TD 2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense)
- La guía comunitaria de ETD2 explica que la interfaz muestra las combinaciones disponibles y las evoluciones que se habilitan con los elementos seleccionados; también documenta la utilidad de consultar el alcance de las torres. [Steam Community: Beginner's Guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- En el foro oficial de SC2 se propuso que el menú de torres mostrara de forma inmediata estadísticas, tipo de daño y combinaciones disponibles, evitando depender solo de pasar el cursor. Es una propuesta de usuario, no evidencia de que se implementara. [EleTD.com: Possible UI changes?](https://forums.eletd.com/topic/2806-possible-ui-changes)
- Una reseña de Dota 2 destaca como fortaleza la abundancia de paneles con la próxima oleada, elementos y estadísticas. Es una valoración editorial, no una medición de usabilidad. [Dota 2 Customs review](https://www.youtube.com/watch?v=y59i4wh1mtg)
- Una reseña en video de ETD2 describe variedad de biomas y criaturas y señala que las torres mantienen una estética asociada a SC2/Dota 2; la cifra de mapas que ofrece esa reseña corresponde a su fecha y queda superada por el listado actual de Steam. [The Break Down: Element TD 2](https://www.youtube.com/watch?v=wcC3Lvz5jNs); [ficha oficial de Steam](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense)

### Inferences
- **Recomendación propia:** usar una paleta elemental constante, siluetas distintas para torre de daño, ralentización y apoyo, y un indicador adicional (símbolo o patrón) que no dependa únicamente del color.
- En móvil, priorizar un panel compacto «oleada actual / siguiente / resistencia» y fichas de torre con daño, alcance y habilidad resumida; mostrar combinaciones válidas en el mismo panel.
- El mapa debe reservar contraste entre camino, zona edificable y efectos; el alcance temporal de un efecto (ralentización/debilidad) puede representarse con icono y barra, sin cubrir la ruta.

### Gaps
- No se encontró una guía oficial de arte que establezca reglas de color, formas o legibilidad de Element TD entre ediciones.
- No hay análisis público localizado con pruebas de usabilidad comparativas de sus interfaces.

## Habilidades de criaturas, curva de dificultad y balance

### Takeaway
El balance de Element TD combina contrajuego elemental con funciones de torre no reducibles a DPS (ralentizar, daño en área, reducción de armadura, soporte). La dificultad se hace legible al anunciar amenazas, pero se vuelve interesante al exigir composición y economía en vez de añadir solo más vida.

### Cited Findings
- Warcraft III 4.3 documenta seis elementos y torres híbridas con habilidades especiales; la edición 9.5 se anuncia con 60 oleadas. [EleTD.com: Basics of Element TD](https://forums.eletd.com/topic/945-basics-of-element-td); [WC3Maps: Element TD Survivor 9.5](https://wc3maps.com/map/236880)
- Una guía comunitaria de Warcraft III describe multiplicadores elementales contra oleadas y aconseja diversificar el daño para no quedar expuesto a un tipo de oleada resistente; también explica que ciertas torres reducen armadura en área o sobre un objetivo. [EleTD.com: Basics of Element TD](https://forums.eletd.com/topic/945-basics-of-element-td)
- ETD2 conserva seis elementos y presenta 55 oleadas más jefe sin fin; la ficha oficial dice explícitamente que hay que anticipar los elementos entrantes y adaptar el enfoque. [Steam: Element TD 2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense)
- La wiki de torres ETD2 detalla habilidades especializadas; por ejemplo, Root aplica ralentización en línea y Mushroom escala daño según la vida actual del objetivo. Debe tratarse como referencia comunitaria secundaria, no como tabla oficial de balance. [Element TD 2 Wiki: Towers](https://eletd2.fandom.com/wiki/Towers)
- El parche 1.6 documenta cambios de balance concretos, entre ellos ajustes a vida base y daño periódico, además de variantes/mapas nuevos. [Element TD 2 Wiki: Version 1.6](https://eletd2.fandom.com/wiki/Version_1.6_-_New_Maps,_New_Variants,_Ranked_Ban_Phase!)
- Las notas de Steam para la versión 1.3 de Dota 2 dicen que se añadieron habilidades a todas las torres monoelementales y se rehicieron torres concretas como Hail y Electricity. Es evidencia de que la edición continuó alterando habilidades, no una prueba de que cada habilidad fuera idéntica a WC3/SC2. [Steam: Element TD change notes](https://steamcommunity.com/sharedfiles/filedetails/changelog/626780182?l=english&p=10)
- Una guía de ETD2 describe economía basada en oro por bajas e interés, e indica que las torres básicas pueden evolucionar hacia torres elementales. [Steam Community: Beginner's Guide](https://steamcommunity.com/sharedfiles/filedetails?id=2360427994)
- Una reseña del modo War de ETD2 critica que las habilidades directas de facción pudieran dominar la estrategia de torres. Es opinión editorial sobre ese modo, útil como advertencia de diseño, no como conclusión sobre el modo principal. [MonsterVine: Element TD 2 review](https://monstervine.com/2021/05/element-td-2-multiplayer-tower-defense-review-alchemical-frenzy)

### Inferences
- **Recomendación propia para curva:** en las primeras oleadas enseñar primero daño/alcance y una sola resistencia elemental; luego introducir una amenaza de velocidad o enjambre; después un resistente de mucha vida y un jefe. Cada habilidad nueva debería tener aviso visual breve antes de exigir respuesta.
- Reutilizar un conjunto pequeño de habilidades enemigas legibles: veloz (presiona el tiempo de cobertura), blindado (reduce daño plano), enjambre (premia área), regenerador o escudo (castiga daño insuficiente) y jefe (prueba sostenida). Evitar combinar varias habilidades nuevas en una misma oleada tutorial.
- Balancear por ventanas de oportunidad: torres de área deben destacar contra grupos, daño de objetivo único contra jefes, ralentización contra veloces, y debuffs como multiplicadores de sinergia. No hacer que una torre de apoyo sea obligatoria para cualquier composición.
- Adaptar el principio elemental mediante multiplicadores moderados y mostrados explícitamente; exigir variedad de daño pero dejar margen para especialización y recuperación de una mala elección.
- Usar economía como elección tensión/recompensa: invertir ahora para superar la amenaza próxima o ahorrar para una mejora futura; el interés no debe convertir en óptimo no construir durante demasiadas rondas.
- Revisar telemetría simple por oleada (vidas perdidas, tiempo de eliminación, daño por torre y gasto) y ajustar costes/vida con cambios pequeños. Los registros de parches ETD2 muestran que mapas, vida y torres se retocan con el tiempo.

### Gaps
- Las fuentes consultadas no aportan tablas completas y actuales de daño/vida para todas las criaturas de las distintas ediciones, ni una curva de dificultad numérica comparable.
- Las habilidades de criatura concretas varían según versión/modo; las fuentes públicas halladas permiten confirmar el sistema elemental y algunas habilidades de torre, pero no reconstruir exhaustivamente las habilidades de todos los creeps en WC3, SC2, Dota 2 y ETD2.
- Las recomendaciones de curva, multiplicadores y roles son propuestas de diseño para este repositorio, no reglas oficiales de Element TD.
