# Elementos, torres y sistema de daño de Element TD

## ¿Qué elementos, combinaciones y progresión de torres existen en las ediciones?

### Takeaway
La identidad común de Element TD es un ciclo de seis elementos con fortalezas/counters y torres construidas combinando selecciones. Las ediciones no son listas intercambiables: el Element TD 2 de Steam añadió torres cuádruples y progresión/torres propias, mientras que las ediciones Warcraft III, móvil y standalone difieren en mapa, reglas, nombres, número de torres y balance.

### Cited Findings
- Element TD 2 usa seis elementos —Luz, Oscuridad, Agua, Fuego, Naturaleza y Tierra— más Composite; los elementos son a la vez recursos de desbloqueo, tipo de daño de torres y armadura de enemigos. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements)
- El ciclo de ventaja de daño/armadura documentado es Luz > Oscuridad > Agua > Fuego > Naturaleza > Tierra > Luz. Ejemplo: Luz causa x2 a Oscuridad y x0,5 a Tierra; cada elemento recibe x2 del elemento que lo vence y x0,5 del elemento al que vence. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements); [guía clásica de estrategia (2017)](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- ETD2 clasifica torres elementales como singles, duales, triples y cuádruples. Los singles suben hasta nivel 4 (nivel 4 requiere Essence), los duales hasta 3, triples hasta 2 y cuádruples no tienen mejora; desde nivel 1 se puede evolucionar si la combinación requerida contiene los elementos ya presentes. [Wiki ETD2: Towers](https://eletd2.fandom.com/wiki/Towers)
- La lista de torres por elemento de daño publicada por la wiki ETD2 incluye, entre otras: Luz—Atom, Lightning, Trickery, Astral, Laser, Nova, Railgun, Singularity; Oscuridad—Poison, Disease, Runic, Ethereal, Jinx, Plague, Doom, Phantom Zone; Agua—Vapor, Ice, Well, Flooding, Wisp, Windstorm, Polar, Tsunami, Crystal Spire; Fuego—Solar, Infernal, Blacksmith, Flamethrower, Haste, Corrosion, Obelisk, Rage; Naturaleza—Mushroom, Bloom, Impulse, Golem, Root, Incantation, Archdruid, Tesla Tree, Life Altar; Tierra—Howitzer, Geyser, Quake, Money, Muck, Shredder, Nuclear, Gravity Cannon. La lista completa y las combinaciones exactas están agrupadas en la tabla de la wiki, por elemento de daño y nivel. [Wiki ETD2: Towers](https://eletd2.fandom.com/wiki/Towers)
- La actualización 1.4 de ETD2 añadió 15 torres cuádruples; las notas de parche listan ajustes de balance (p.ej. Blacksmith, Well, Trickery, Bounce y daño de Naturaleza). Es evidencia de que los nombres y números deben llevar versión, no tratarse como valores eternos. [Wiki ETD2: Quad Towers Update 1.4](https://eletd2.fandom.com/wiki/Quad_Towers_Update_1.4); [SteamDB: parche 1.4](https://steamdb.info/patchnotes/7871470/)
- La guía de principiantes ETD2 describe picks de elementos cada cinco oleadas hasta la 50 y desbloqueo tras derrotar al boss elemental invocado; cada pick abre nuevas evoluciones y combinaciones. La guía aclara que sus detalles corresponden a su versión y algunas oleadas fueron modificadas. [Steam Community: A Beginner's Guide to Element TD 2](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- El mapa Warcraft III “Element TD Survivor 7.1” declara seis elementos base y torres híbridas; sus notas mencionan “Elemental Armor and attack types” desde 6.0. Esto confirma evolución histórica del sistema, pero no una equivalencia completa con ETD2. [wc3maps: Element TD Survivor 7.1](https://wc3maps.com/map/9376)
- La guía histórica de Element TD clásico señala el ciclo elemental y hace hincapié en que las torres duales/triples también poseen un único tipo de daño asignado; el nombre de la combinación no significa que la torre haga daño de ambos elementos. [EleTD.com: Beginner Strategy Guide](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- La hoja de referencia comunitaria de la edición Steam Element TD (app 578350, no ETD2) dice que el tipo de daño de cada torre se determina por la fila de la tabla y puede diferir de sus elementos constituyentes; consigna 44 torres en su contexto. No extrapolar esta regla ni sus costes a ETD2. [Steam Community: Tower Cheat-Sheet](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098)

### Inferences
- Para una implementación propia conviene modelar por separado: elementos que desbloquean una receta, tipo de daño de salida de la torre y etiqueta/tema de la torre. Así se evita el error de hacer que una combinación inflija automáticamente daño mixto.
- La progresión por picks con coste de oportunidad (subir tier, cubrir debilidad o guardar economía) produce decisiones estratégicas más ricas que una enciclopedia de recetas sin restricciones.
- Tomar como referencia patrones —ciclo, arquetipos, trade-offs— y crear nombres, valores, habilidades y combinaciones originales evita copiar la expresión concreta del juego.

### Gaps
- No se verificó un catálogo autoritativo y actualizado de todas las combinaciones y estadísticas exactas de cada edición. La wiki ETD2 es mantenida por usuarios; usarla como índice y verificar en build concreta antes de fijar números.
- “Element TD” puede referirse a mapas Warcraft III de distintas versiones, la edición móvil/Flash, el juego Steam Element TD (2017) o Element TD 2. La fuente consultada no permite afirmar una cronología exhaustiva o equivalencias una a una.

## ¿Cómo funcionan daño, armadura, resistencias y counters?

### Takeaway
El sistema central comprobable de ETD2 es una matriz cíclica de modificadores x2/x0,5, con daño neutral normal. Composite ofrece cobertura amplia, pero no es invulnerable: las reglas de Composite y la armadura especial de Ronald son excepciones explícitas. Otros títulos o mapas pueden aplicar modificadores distintos.

### Cited Findings
- En ETD2, cada elemento tiene un objetivo al que hace el doble de daño y otro del que recibe doble daño; en los demás emparejamientos el daño es normal. El ciclo y ejemplos están descritos en la página de elementos. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements)
- Tabla de ataque → armadura para el ciclo: Luz→Oscuridad x2/Tierra x0,5; Oscuridad→Agua x2/Luz x0,5; Agua→Fuego x2/Oscuridad x0,5; Fuego→Naturaleza x2/Agua x0,5; Naturaleza→Tierra x2/Fuego x0,5; Tierra→Luz x2/Naturaleza x0,5. Resto x1. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements)
- Composite hace daño completo a todos los tipos elementales; la wiki indica que las unidades/torres con Composite reciben 90% del daño de los otros elementos y 100% de Composite. Arrow, Cannon y Periodic aparecen como torres Composite. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements); [Wiki ETD2: Towers](https://eletd2.fandom.com/wiki/Towers)
- La armadura Boss Armor es una excepción tardía para los creeps Ronald después de la oleada 55 en ETD2: recibe 10% del daño de cualquier fuente. No confundirla con Composite armor. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements)
- Una guía comunitaria de Element TD clásico propone promediar el rendimiento de dos tipos de daño cuando se usan torres de potencia comparable: por ejemplo Luz+Oscuridad contra Agua produce en promedio 150%, pero contra Tierra 75%. Esto es una heurística de composición, no una regla universal si las torres tienen DPS/alcance distintos. [EleTD.com: Beginner Strategy Guide](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- La edición Steam clásica tiene una guía que diferencia los elementos constituyentes de la torre de su tipo de daño y ofrece una hoja de referencia de propiedades; la mecánica se documenta como propia de esa edición. [Steam Community: Tower Cheat-Sheet](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098)

### Inferences
- La matriz cíclica evita que exista un elemento universalmente dominante y genera counters legibles. Para balance propio, hacer explícitos los modificadores en interfaz y anticipar la composición de oleadas reduce frustración.
- Una torre de cobertura neutral/composite es útil para cubrir huecos, pero necesita un coste de oportunidad (coste, acceso tardío o menor eficiencia) para que no invalide la decisión elemental.
- La combinación de daño elemental y geometría (alcance, splash, velocidad de ataque) puede hacer que un “counter” nominal no sea un counter práctico; evaluar el DPS efectivo por oleada, no solo el multiplicador.

### Gaps
- No hay fuente primaria consultada que confirme si todos los modos, mapas y parches de ETD2 conservan exactamente los modificadores actuales de la wiki.
- No se confirmó la fórmula exacta de redondeo, acumulación de modificadores, resistencias de unidades especiales distintas de Ronald ni la matriz completa de la edición Warcraft III en cada versión.

## ¿Qué poderes de torre, sinergias y counters aportan lecciones de diseño?

### Takeaway
Las habilidades se organizan bien en roles: daño de área/agrupación, daño de foco, escalado temporal o por objetivo, economía y soporte. La sinergia importante es espacial y de composición: agrupadores habilitan splash; buffs mejoran torres compatibles; daño de foco cubre objetivos resistentes a splash o con curación/resurrección.

### Cited Findings
- La wiki ETD2 caracteriza las tendencias generales (no reglas universales): Luz suele tener largo alcance o acumulación de impactos; Oscuridad aprovecha objetivos con poca vida o muertes cercanas; Agua favorece área/agrupación; Fuego escala durante el combate o aumenta daño; Naturaleza ofrece burst con recarga o funciona mejor con enemigos separados; Tierra tiende a impactos lentos y fuertes o efectos dobles. [Wiki ETD2: Elements](https://eletd2.fandom.com/wiki/Elements)
- La wiki describe ataques de área/splash como capaces de alcanzar enemigos próximos al objetivo; algunas habilidades afectan varios enemigos sin ser técnicamente splash o alteran temporalmente el radio. También hay selección de objetivo configurable. [Wiki ETD2: Towers](https://eletd2.fandom.com/wiki/Towers)
- La hoja comunitaria ETD (2017/Steam clásica) clasifica efectos para orientar lectura: crecimiento/decaimiento de estadísticas por ataque, acumulación por enemigo, amplificación de daño recibido, ralentización, ataque lineal, escalado por distancia, escalado por grupo, aumentos temporales/aleatorios; distingue ataques de salto, splash, área y ataques globales de Vapor. Es taxonomía de esa edición, no catálogo de ETD2. [Steam Community: Tower Cheat-Sheet](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098)
- En la guía clásica, Blacksmith (Fuego/Tierra) aumenta el daño de hasta cuatro torres; Well (Agua/Naturaleza) aumenta velocidad de ataque de hasta cuatro; Trickery (Oscuridad/Luz) crea copias temporales de torres cercanas. La guía da cifras 15/30/100%, 15/30/100% y duración 10/20/70 s, respectivamente, pero son valores comunitarios/versionados, no verificación de balance vigente. [EleTD.com: Beginner Strategy Guide](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- La misma guía describe Life (Naturaleza/Luz) como torre de objetivo único que restaura vida y obtiene bonificación cuando la vida está llena; Money (Tierra/Fuego/Luz) gana oro por bajas, pero dispara lentamente. Son ejemplos estratégicos de la edición descrita, no necesariamente ETD2. [EleTD.com: Beginner Strategy Guide](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- La guía de cheatsheet clasifica las torres de soporte y dice que se excluyen entre sí de sus propios efectos; Well y Blacksmith afectan hasta cuatro torres no soporte y Trickery copia torres no soporte cercanas. [Steam Community: Tower Cheat-Sheet](https://steamcommunity.com/sharedfiles/filedetails/?id=2549502098)
- Counters de modificadores descritos por la guía clásica: regeneración castiga daño splash previo y favorece foco/burst; curación al morir puede deshacer daño splash acumulado; resurrección dificulta a ataques lentos de objetivo único; enemigos veloces reducen tiempo de exposición a torres de corto alcance; invulnerabilidad temporal afecta más a torres de ataque lento. La guía presenta también unidades “timewarp” y “vengeful”, pero conviene tratarlas como mecánicas de su versión. [EleTD.com: Beginner Strategy Guide](https://forums.eletd.com/topic/95770-beginner-strategy-guide/)
- La página oficial de parches no se pudo recuperar con el endpoint genérico de Steam; la actualización 1.4 y sus cambios sí aparecen indexados en SteamDB. La fuente de parche secundaria muestra que balance y torres se ajustan tras lanzamiento. [SteamDB: parche 1.4](https://steamdb.info/patchnotes/7871470/)

### Inferences
- Diseñar habilidades con contrajuego visible: agrupador + splash es fuerte pero pierde valor ante curación al morir; daño progresivo necesita suficiente tiempo de exposición; burst combate regeneración pero puede ser malo contra rebobinado/resurrección.
- Los buffs de velocidad y daño no son equivalentes: velocidad puede activar más procs/efectos y reducir overkill, mientras que daño por golpe puede ser más eficiente contra armadura/objetivos de mucha vida. Limitar blancos, excluir torres soporte y usar radio/posición son controles de balance útiles.
- Dar a cada elemento una “gramática” de juego (p.ej. alcance, foco, área, escalado, burst, economía) ayuda a que el jugador anticipe el rol sin que cada torre sea una variación numérica.

### Gaps
- No se investigó habilidad por habilidad el catálogo completo de ETD2; 147 páginas de wiki incluyen fichas individuales y sus valores pueden variar con parches. La lista anterior es una síntesis de patrones y ejemplos, no un inventario exhaustivo.
- Los counters de creeps y cifras de buffs proceden de una guía de usuario de 2017, sin versión/build identificada y con algunas incertidumbres reconocidas por el propio autor. No copiar números como datos confirmados.
- No se encontró una fuente oficial accesible que explicase todos los cambios entre Warcraft III, móvil/Flash, Element TD (Steam) y Element TD 2.
