# Diseña un tower defense elemental propio

**Conclusión ejecutiva.** Element TD ofrece un conjunto de principios reutilizables —anticipar oleadas, elegir elementos con coste de oportunidad, combinar progresión de torres con contrajuego y hacer que el trazado del mapa afecte al rendimiento—, no una especificación única que pueda copiarse entre plataformas. Las fuentes disponibles muestran diferencias sustanciales entre Warcraft III, StarCraft II, Dota 2 y Element TD 2: cambian el número de oleadas, las torres, el daño, los modos y hasta el modelo de partida. Para un juego web nuevo conviene conservar esos principios y crear nombres, arte, estadísticas, recetas, mapa y habilidades originales. Esta guía distingue **Hecho documentado** (afirmación atribuible a fuente) de **Recomendación de implementación** (propuesta propia para un tower defense JavaScript/canvas), y marca como laguna aquello que las fuentes no permiten fijar. Los números históricos aquí citados son referencias versionadas, no valores de balance recomendados.

## El ciclo de decisiones funciona mejor que una lista de torres

**Hecho documentado.** En Element TD 2, seis elementos sirven simultáneamente para desbloquear recetas, determinar el daño de torres y clasificar la armadura enemiga; la wiki comunitaria agrega Composite como categoría especial. La secuencia elemental allí descrita es Luz > Oscuridad > Agua > Fuego > Naturaleza > Tierra > Luz: el enfrentamiento favorable multiplica el daño por 2, el desfavorable por 0,5 y los demás son neutrales. La ficha de Steam confirma seis elementos y 59 torres para el estado de la ficha consultada, aunque no publica una tabla de fórmulas o valores ([Elementos ETD2](https://eletd2.fandom.com/wiki/Elements); [torres ETD2](https://eletd2.fandom.com/wiki/Towers); [ficha de Steam](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense)).

**Hecho documentado.** En ETD2 las torres se agrupan como simples, dobles, triples y cuádruples, con límites de nivel que varían por categoría; algunas evoluciones quedan disponibles si la combinación requerida contiene los elementos ya elegidos. Una guía de principiantes describe una elección cada cinco oleadas hasta la 50, 11 elecciones, jefes asociados a elecciones elementales posteriores a la primera y desbloqueo del elemento tras vencer al jefe. Es información de una guía comunitaria y debe tratarse como propia de su versión ([guía de principiantes](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994); [wiki ETD2: torres](https://eletd2.fandom.com/wiki/Towers)).

**Hecho documentado.** No todas las ediciones son equivalentes. Warcraft III Survivor 4.3b se describe con hasta ocho jugadores, guardianes elementales desde el nivel 5 y cada cinco niveles, interés de 2 % cada 15 segundos y 60 oleadas. La guía de ETD2, en cambio, describe 55 oleadas normales y luego jefes recurrentes/Doom Lords en supervivencia sin fin. En un comentario de diseñador de 2013, la versión SC2 tenía diferencias notables de torres y balance respecto de WC3, además de equipos, mazing y Wars; esos detalles son históricos, no un registro exhaustivo del estado final ([Hive Workshop: WC3 Survivor 4.3b](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/); [foro EleTD: WCIII o SCII](https://forums.eletd.com/topic/3375-wciii-or-scii-ele-td/); [guía ETD2](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)).

**Recomendación de implementación.** Construir el ciclo alrededor de tres decisiones legibles: qué cubrir ahora, qué especializar al elegir/desbloquear el siguiente elemento y cuánto reservar para el siguiente hito. La receta debe describir **requisitos de construcción**, el tipo de daño de salida debe ser un campo separado y la temática/nombre una tercera capa. Esto evita asumir que una torre construida con dos elementos inflige daño de ambos. Hacer que la elección se anuncie antes del combate y que la interfaz muestre resistencia próxima, multiplicador y evoluciones disponibles.

Para un prototipo, usar cuatro o seis afinidades originales y una matriz moderada (por ejemplo, 1,4× / 0,75× / 1×), no replicar automáticamente el ciclo, nombres o multiplicadores de ETD2. Limitar la cantidad de afinidades iniciales; añadir tiers solo cuando una partida corta pruebe que la decisión de desbloqueo se entiende. Una torre universal es útil como seguro de cobertura, pero su coste, acceso o menor eficiencia debe impedir que neutralice la composición estratégica.

**Lagunas.** Las notas no permiten reconstruir el catálogo completo, sus valores actuales o una matriz autoritativa para todas las ediciones. La wiki ETD2 es comunitaria; la guía histórica de Element TD clásico y la hoja de referencia de la edición Steam (2017) no deben mezclarse sin comprobar la build. En particular, una fuente de la edición Steam clásica afirma que el tipo de daño puede diferir de los elementos constituyentes: no trasladar esa regla a ETD2 como si fuera universal ([hoja comunitaria Steam clásica](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098)).

## Las oleadas ponen a prueba economía, counters y habilidades

**Hecho documentado.** Las fuentes describen oro por bajas e interés sobre el oro ahorrado en ETD2; la guía comunitaria consultada especifica interés cada 15 segundos, base de 2 % y una elección que añade 0,6 puntos porcentuales. No son constantes universales. En modos Teams y Co-op de ETD2, según la wiki, las carteras son separadas y se comparte el ingreso de bajas. WC3 4.3b también documenta interés del 2 % cada 15 segundos; su descripción añade que una fuga hace reaparecer al creep al inicio del camino y que no se pierde el bounty por la fuga, una regla peculiar que no debe suponerse para otras versiones ([guía ETD2](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994); [wiki modos ETD2](https://eletd2.fandom.com/wiki/Game_Modes); [Hive Workshop](https://www.hiveworkshop.com/threads/element-td-survivor-4-3b.125024/)).

**Hecho documentado.** La taxonomía de torres comunitaria reúne funciones que van más allá de DPS: área/splash y ataques en línea, acumulación de daño, escalado con tiempo o estado del objetivo, ralentización, amplificación de daño recibido, buffs y economía. Como ejemplos históricos de una guía de Element TD clásico, Blacksmith potencia daño de torres cercanas, Well aumenta cadencia, Trickery crea copias temporales y Money obtiene oro por bajas con disparo lento. La misma guía describe contrajuego: regeneración castiga daño disperso previo, resurrección puede frustrar ataques lentos, y veloces reducen exposición a torres de corto alcance. Las cifras de esos efectos son de una guía comunitaria versionada, no balance actual de ETD2 ([guía clásica de estrategia](https://forums.eletd.com/topic/95770-beginner-strategy-guide/); [hoja de torres Steam clásica](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098); [wiki ETD2: torres](https://eletd2.fandom.com/wiki/Towers)).

**Recomendación de implementación.** Definir el calendario como datos y cada oleada como una prueba concreta, no como una subida plana de vida. Introducir de una en una las capacidades: grupo básico, veloz, blindado, enjambre, regenerador/escudo y jefe. Cada criatura especial debe tener una señal visual, una explicación breve y una respuesta útil pero no obligatoria. Por ejemplo, área resuelve grupos; foco y burst resuelven objetivos resistentes o regeneradores; ralentización aumenta la exposición; una habilidad de apoyo potencia una zona y se limita por radio y número de objetivos. No combinar varias habilidades nuevas en una oleada tutorial.

La economía debe competir con la defensa: gastar para responder al próximo enemigo o ahorrar para una mejora, sin que el interés haga óptimo pasar demasiadas rondas sin construir. Recomiendo empezar sin interés pasivo —o con una tasa baja y tope— hasta medir la curva; configurar recompensas, coste de torre y temporizador por oleada en un mismo conjunto de datos balanceables. Si luego se implementa modo multijugador, tratar como reglas separadas el avance simultáneo, el mapa cooperativo y el envío ofensivo. ETD2 FFA permite que un jugador que acaba antes inicie la cuenta atrás de todos; Teams/Co-op comparten ingreso por bajas, y War enfrenta portales en el mismo mapa. Son formatos distintos, no una única mecánica de “multijugador” ([wiki modos ETD2](https://eletd2.fandom.com/wiki/Game_Modes)).

**Lagunas.** No hay en las notas un calendario verificable completo de enemigos, tiempos de aparición, HP, recompensas o curva numérica de las ediciones. Tampoco una fuente primaria confirma vidas iniciales, penalización exacta por fuga, eliminación ni transferencia de vidas en todas ellas. Los tipos de enemigos y sus habilidades cambian entre builds; no se debe atribuir cada habilidad histórica a la versión vigente.

## El trazado y la lectura visual son parte del balance

**Hecho documentado.** Las fuentes destacan el valor táctico de los tramos donde los enemigos pasan más de una vez: aumentan el tiempo de cobertura. También recomiendan situar torres según alcance, vueltas del camino y función; las de rango largo aprovechan mejor puntos con cobertura amplia. ETD2 documenta distintos patrones de caminos y mapas/biomas; Steam cifra 26 mapas en la ficha consultada, cifra susceptible de cambio. La expansión Mazing de ETD2 añade mapas de construcción de rutas, lo que demuestra una variante de diseño, no la obligación de empezar con mazing ([guía de principiantes ETD2](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994); [foro EleTD: fundamentos](https://forums.eletd.com/topic/945-basics-of-element-td); [wiki modos](https://eletd2.fandom.com/wiki/Game_Modes); [expansión Mazing](https://store.steampowered.com/app/2177070/Element_TD_2_Mazing_Expansion/)).

**Hecho documentado.** Las fuentes no hallaron una guía oficial de arte con reglas de color/formas ni pruebas públicas de usabilidad comparativa. Sí describen interfaces que exponen próxima oleada, elementos, estadísticas, alcance y combinaciones; en SC2 hubo una propuesta comunitaria para hacer más visibles daño y recetas, que no prueba que llegara a implementarse ([guía de principiantes](https://steamcommunity.com/sharedfiles/filedetails?id=2360427994); [propuesta UI en EleTD](https://forums.eletd.com/topic/2806-possible-ui-changes); [reseña de Dota 2](https://www.youtube.com/watch?v=y59i4wh1mtg)).

**Recomendación de implementación.** Empezar con una ruta fija corta y clara, dos o tres curvas con cobertura repetida y zonas edificables visualmente distintas. Mantener el camino, la lógica de oleadas y el balance como datos separados para producir variantes sin duplicar simulación. Hacer visibles el alcance real, la ruta prevista, la próxima oleada, resistencia, daño de torre y objetivo seleccionado. Usar iconos y patrones además del color; en móvil, condensar esta información en fichas y paneles que no tapen la ruta. El arte debe ser propio: siluetas originales por rol, paleta coherente, efectos de área legibles y sin reproducir nombres, iconos, modelos o composición visual de Element TD.

El mapa debe probarse con las mismas oleadas para medir la cobertura efectiva: longitud de exposición, número de pasadas por rango, tiempo de llegada, zonas de solapamiento y rutas de escape. Así una variante difícil lo es por una razón entendible —menos doble cobertura o distinto ritmo— y no por información escondida.

**Lagunas.** No se dispone de cronología primaria completa de los mapas por edición ni métricas comparables sobre geometría. La cantidad de mapas de Steam depende de fecha y parche; no usarla como requisito funcional.

## Modos y versiones exigen reglas explícitas

**Hecho documentado.** Element TD comenzó como mapa/mod en Warcraft III, se extendió a StarCraft II y Dota 2 y luego tuvo una edición independiente, Element TD 2. La ficha de Steam habla de más de cinco millones de descargas combinadas de las versiones mod, sin desglose por plataforma. La versión Dota 2 aparece como custom game de 1–4 jugadores y partidas de 20–40+ minutos en su página de Workshop, pero las fuentes consultadas no detallan sus reglas de PvP/economía de forma comparable. Un desarrollador recordaba equipos 2v2 en SC2 y cooperación completa en Dota 2, sin confirmar cooperación oficial en WC3 ([Steam ETD2](https://store.steampowered.com/app/1018830/Element_TD_2_Tower_Defense); [Steam Workshop Dota 2](https://steamcommunity.com/sharedfiles/filedetails/?id=626780182); [foro EleTD: coop WC3](https://forums.eletd.com/topic/95816-element-td-coop-mode-for-wc3)).

| Edición / fuente | Evidencia verificable en las notas | Qué no extrapolar |
|---|---|---|
| Warcraft III Survivor 4.3b | Hasta 8 jugadores; elecciones cada cinco niveles desde el 5; 60 oleadas; interés descrito como 2 %/15 s; fuga con reaparición. | No asumir 60 oleadas, fuga o economía igual en otras builds o juegos. |
| StarCraft II, comentario de 2013 | Diferencias importantes de torres/balance; modo de equipos, mazing y Wars; Wars descrito como más rápido y con envío de creeps. | No tratar el comentario como changelog completo o descripción del arcade actual. |
| Dota 2 custom game | Ficha comunitaria lista 1–4 jugadores y 20–40+ min; existencia de la edición y algunos cambios de torres en notas de actualización. | No atribuirle reglas exactas de WC3, SC2 o ETD2; faltan fuentes primarias suficientes. |
| Element TD 2 standalone | Steam describe seis elementos, 59 torres, 55 oleadas y jefe final en bucle sin fin; la wiki comunitaria detalla modos FFA, Teams, Co-op y War. | No fijar cifras como invariantes de cada parche o mapear torre por torre a versiones anteriores. |

**Recomendación de implementación.** Lanzar primero un modo de supervivencia individual. Diseñar la simulación con puntos de extensión para FFA/co-op/War, pero no desplegar envío de unidades hasta definir economía ofensiva, límites, cadencia, bounty, ingreso y protección ante ataques concentrados. La discusión histórica de Tower Wars anticipaba precisamente el riesgo de ahorrar para una ofensiva sorpresa; ese hilo es propuesta de diseño, no evidencia de que se publicara con esas reglas ([foro EleTD: propuesta Tower Wars](https://forums.eletd.com/topic/1337-new-mode-tower-wars-mode)). En cooperación, una opción testeable es mapa compartido, billeteras separadas e ingreso de bajas compartido, patrón atribuido a ETD2 por wiki comunitaria; debe presentarse como referencia, no como obligación.

## Arquitectura recomendada y plan de construcción

**Recomendación propia para TestGame.** El repositorio usa JavaScript vanilla, canvas/DOM y no requiere framework ni build. Un juego nuevo debe vivir en `games/<juego>/`, cargar sin errores de consola y funcionar en escritorio y móvil; no editar `games/vendor/`. Para mantener determinismo y facilitar balance, separar simulación, datos, render e input. El estado autoritativo local debe avanzar con paso fijo; la interfaz emite comandos (colocar, vender, acelerar, iniciar oleada) y el render solo observa el estado. Evitar acoplar tablas de balance a condicionales repartidos por `game.js`.

| Módulo propuesto | Responsabilidad | Contrato práctico |
|---|---|---|
| `data/elements.js` | Afinidades, multiplicadores y requisitos. | Matriz completa y validada; elemento y tipo de daño separados. |
| `data/towers.js` | Estadísticas, coste, alcance, objetivo, habilidades y evolución. | IDs estables; valores sin lógica ejecutable dentro de JSON si no hace falta. |
| `data/creeps.js` | Vida, velocidad, resistencia, recompensa y habilidades. | Habilidades referenciadas por ID con parámetros; no texto libre como lógica. |
| `data/waves.js` | Orden, cantidad, intervalo, composición y eventos. | Oleadas declarativas con versión de balance. |
| `data/maps.js` | Camino, áreas edificables, spawns, salida y metadatos de mapa. | Geometría independiente de las reglas de oleada. |
| `simulation/` | Reloj fijo, movimiento, targeting, daño, efectos, economía, fugas y victoria. | Funciones puras donde sea viable; semilla aleatoria controlada. |
| `systems/` | Resolución de daño, selección de objetivo, estados, habilidades, economía y progresión. | Componentes pequeños; orden de resolución explícito. |
| `render/` | Canvas, interfaz DOM, alcance, iconos y efectos. | Sin modificar reglas ni estado de combate. |
| `input/` | Colocación, selección, cancelación, accesibilidad y controles táctiles. | Validación de comando en simulación antes de cobrar o colocar. |
| `telemetry/` | Resumen local de partida para balance y depuración. | Daño por torre, fugas, gasto, tiempo de eliminación y oleada. |

Plantilla inicial de datos (valores intencionalmente ilustrativos; no son valores de Element TD ni balance final):

```js
export const tower = {
  id: "torre_onda", name: "Torre de onda", tier: 1,
  recipe: ["marea"], damageType: "marea",
  cost: 80, range: 120, attackInterval: 0.9, baseDamage: 14,
  targetMode: "first",
  ability: { id: "splash", radius: 24, falloff: 0.65 },
  upgrades: ["torre_onda_t2"],
  tags: ["area"], balanceVersion: 1
};

export const creep = {
  id: "criatura_veloz", health: 90, speed: 58,
  armorType: "brasa", bounty: 8, leakDamage: 1,
  abilities: [{ id: "sprint", trigger: "periodic", interval: 5, duration: 1 }],
  waveTags: ["fast"], balanceVersion: 1
};

export const wave = {
  id: 4, breakSeconds: 12,
  spawns: [{ creepId: "criatura_veloz", count: 12, interval: 0.7 }],
  preview: { armorType: "brasa", tags: ["fast"] },
  milestone: null
};
```

Contrato de resolución recomendado: `daño final = daño base × modificador elemental × modificador de habilidad × mitigación de armadura`, con un orden único documentado y pruebas para cada término. Elegir si modificadores se suman o multiplican; no dejarlo implícito. El targeting determina primero un objetivo válido por política (`first`, `strongest`, `last`); después se resuelven proyectil/impacto, daño y efectos secundarios en orden fijo. Definir si efectos de apoyo se apilan, renuevan o toman el máximo, y excluir de su propio buff las torres de soporte si eso evita bucles. La velocidad fija y la semilla controlada facilitan reproducir fallos.

**Plan por fases (propuesta).**

| Fase | Entrega | Criterio de salida |
|---|---|---|
| 0. Especificación | Una página: duración objetivo, jugadores, recurso, condición de victoria, afinidades y límite de alcance. | Se pueden explicar las decisiones principales sin depender de un catálogo enorme. |
| 1. Vertical slice | Un mapa, camino fijo, 3 torres originales, 3 enemigos, 8 oleadas, colocación/venta y victoria/derrota. | Partida completa con teclado/ratón y controles táctiles básicos, sin errores de consola. |
| 2. Contrajuego | Matriz elemental pequeña, previews y 2 habilidades de torre/2 de criatura. | Una composición no gana por DPS bruto en todas las oleadas; counters son anticipables. |
| 3. Progresión y economía | Elección de mejora/desbloqueo, jefes de hito y economía calibrada. | Ahorrar y gastar son elecciones viables; ninguna estrategia domina todas las pruebas. |
| 4. Lectura y mapa | Mapa alternativo con cobertura distinta, indicadores de alcance y UI compacta. | El jugador comprende ruta, objetivo de torre y amenaza próxima sin inspección externa. |
| 5. Balance | Telemetría de partidas, pruebas repetidas y retoques pequeños. | Registrar fugas, tiempo de eliminación, daño por torre y recursos por oleada; mantener changelog. |
| 6. Multijugador opcional | Primero co-op, luego modos competitivos si hay capacidad de servidor. | Reglas de economía y autoridad validadas; la lógica crítica no depende solo del cliente. |

Para el primer balance, ejecutar la misma semilla y estrategia base en cada iteración; medir tasas de fuga y duración, comparar torres por daño efectivo y por función, y ajustar una variable principal cada vez. Un buff de velocidad de ataque puede afectar procs y overkill de forma distinta al daño por golpe. No se debe declarar balance por igualdad de DPS teórico: alcance, curvas, número de objetivos y tiempo de exposición cambian el daño real.

## Conclusión

La lección transferible no es reproducir los seis elementos ni el catálogo de 59 torres, sino hacer que **información previa, geometría, economía y composición** se refuercen mutuamente. La primera versión propia debe ser pequeña y medible: una ruta legible, pocas afinidades, torres con roles distintos y amenazas anunciadas. Si ese núcleo produce decisiones interesantes, la arquitectura permite extenderlo a mapas, jefes y cooperación sin convertir cada variante en una nueva implementación.

La principal cautela de investigación es también una decisión de producto: “Element TD” nombra una familia de juegos en evolución. Los valores citados sirven como evidencia de patrones históricos, no como especificación vigente ni permiso para copiar expresión protegida. Antes de fijar números o equivalencias debe verificarse una build concreta; donde no existe fuente suficiente, el diseño propio debe documentarse como elección, no presentarse como hecho.

### Fuentes y trazabilidad

Las notas de investigación utilizadas son `research_notes/Element TD sistemas y estrategia/multiplayer-waves.md`, `map-creatures-balance.md` y `elements-towers-damage.md` (consulta consignada allí: 2 dic 2026). Se priorizaron las fuentes enlazadas en cada afirmación; wikis, guías, foros y reseñas se identifican como comunitarios/editoriales cuando corresponde. Toda cifra dependiente de edición/parche debe verificarse en la versión objetivo antes de convertirse en regla de juego.
