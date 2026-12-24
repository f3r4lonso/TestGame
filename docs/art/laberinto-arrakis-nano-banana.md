# Laberinto de Arrakis · Dirección de arte y pedidos para Nano Banana

## Edición PS1 / 16 bits · recursos producidos

[Lámina de arte](laberinto-arrakis-ps1.webp) · [Maqueta de partida](laberinto-arrakis-partida.webp) · [97 recursos](../../games/laberinto-arrakis/assets/)

Para nuevas variantes, usa las imágenes de esta edición como referencia principal. Los pedidos de abajo documentan el concepto inicial. En esta edición, sustituye el gouache por geometría de pocos polígonos, sombras índigo y texturas pixeladas. **Descarta las aletas, las placas naranjas y la boca luminosa del primer boceto** en todos los pedidos. El gusano actual tiene cuerpo de anillos gris pardo con vetas de ocre, boca circular oscura y dientes radiales marfil. El naranja indica peligro en la interfaz.

Los fondos, retratos, ilustraciones y efectos proceden de Gemini en modo automático. Las losetas se recortaron con máscaras precisas sobre las texturas generadas. Fichas, bases y símbolos se dibujaron en píxeles. La maqueta es una composición estática de las piezas con una distribución del motor. El juego compone la partida en vivo con `art.js`, `board.js` y `game.js`. El estudio del mapa y las texturas originales quedan como referencias de producción.

| Carpeta en `assets/` | Archivos entregados |
|---|---|
| Raíz | Portadas y menús horizontales y verticales, estudio del mapa, victoria, derrota y ayuda en tres pasos. La miniatura de la máquina se guarda en `games/portal/assets/laberinto-arrakis.webp`. |
| `board/` | Roca, arena, campamento, mesa y `tiles/{I,L,T}.png` de 320 px. Salidas: norte-sur, norte-este y norte-este-sur, respectivamente. |
| `cards/` e `icons/` | 24 ilustraciones cuadradas de 320 px, dorso cuadrado y 24 símbolos numerados. Componer en el marco de carta junto al nombre. |
| `players/` | Cuatro retratos, cuatro fichas `pN-pawn.png` y cuatro bases `pN-base.png`. |
| `worm/` | Dos poses transparentes, onda y explosión de arena. Para distinguirlo sobre roca, usar un aro naranja oscuro de fondo con filo claro. |
| `ui/` | 16 controles individuales de 24 px. |

**Idea visual: el desierto escucha.** Cuatro expedicionarios compiten por recuperar objetos en una ciudad que se desplaza sobre la arena. Cada movimiento despierta algo debajo. El motivo que une portada, cartas y tablero es una onda que atraviesa tres estratos de roca.

Esta guía propone arte original de ciencia ficción desértica para el juego web. Los nombres de las cartas son las claves del juego actual. Los retratos son diseños originales asignados por asiento. Las imágenes se piden por separado para poder cambiar el mapa, el idioma y las cartas durante la partida.

## 1. Cómo pedir las imágenes

1. Abre una conversación de generación de imágenes en Gemini y pega el **bloque de dirección** seguido del pedido **A1**. Guarda la variante elegida.
2. Prueba enseguida **G1** (gusano), **C12** (especia), **M1** (terreno) y **P1** (retrato). Haz una prueba con el gusano a 32 px y el símbolo de especia a 20 px. Si se confunden con la arena, corrige el contraste antes de encargar el resto.
3. En cada conversación nueva, vuelve a pegar el bloque de dirección y adjunta la portada aprobada como referencia de color. Para las variaciones de un objeto, adjunta también su primera imagen aprobada. Pide **una imagen por mensaje**, salvo las hojas que indiquen otra cosa.
4. En los pedidos con tabla, copia el bloque de su sección y añade **una sola fila** como descripción. Los códigos, tamaños y nombres de archivo son instrucciones de producción; nunca deben aparecer en la ilustración.
5. Las medidas son objetivos de exportación. Si el generador entrega otra resolución, conserva la proporción y ajusta al exportar. Guarda el original antes de recortar.

### Bloque de dirección · pegar al principio

```text
Actúa como ilustrador de un juego de mesa digital de ciencia ficción desértica. Produce una ilustración original para el pedido que sigue. Una sola imagen, de borde a borde. El mundo es una ciudad excavada en roca oscura que emerge de un mar de arena fina. El viento talla líneas paralelas en la roca. La tecnología parece hecha a mano con bronce, vidrio azul, cuerda y cerámica. Repite con discreción un motivo de tres estratos atravesados por una onda.

Acabado de gouache y grabado sobre papel mate. Formas grandes, dos o tres valores de luz por material, bordes deliberados, grano muy fino solo en superficies amplias. Luz baja de cobre y sombras azul petróleo. Paleta: basalto #172529, sombra #293F43, arcilla #A85332, arena #DDA967, hueso #FFF0CB, agua #69D9D5. El naranja vivo #FF702E queda reservado al gusano y sus señales de peligro. Los emblemas de jugadores conservan sus propios colores.

Usa composiciones, rostros, ropa, criaturas y emblemas originales. Evita recrear actores, personajes reconocibles, fotogramas, carteles de cine o diseños de juegos comerciales. Sin palabras, letras, cifras, firmas, marcas de agua ni logotipos. No incluyas una caja de producto, un teléfono, una mesa fotografiada ni controles de interfaz a menos que pida una maqueta.
```

### Recorte de piezas · añadir cuando diga «aislado»

```text
Entrega el objeto completo, centrado, con un 10 % de margen libre en los cuatro lados. Fondo transparente real si está disponible. Si no, usa exclusivamente magenta plano #FF00FF como fondo de recorte. Ninguna parte del objeto puede usar ese magenta. Sin tablero de transparencia dibujado, sombra exterior, neblina ni reflejos en el fondo. Borde exterior continuo y limpio.
```

## 2. Portada, menú y entrada al salón

### A1 · Portada principal · `cover-wide.webp` · 1920 × 1080

```text
Portada horizontal 16:9. Vemos desde una cornisa una ciudad laberíntica hundida en dunas. En primer término, abajo a la derecha, una exploradora con una capa corta azul sostiene una loseta de piedra recién extraída. Los pasillos de la ciudad se alinean con los surcos de la pieza. En el plano medio una cresta de arena recorre tres recodos y levanta polvo. A la derecha asoma un gusano colosal, con placas de terracota superpuestas, cabeza en forma de pala y dos aletas sensoriales de cobre. Su boca es una hendidura luminosa horizontal. La criatura y la exploradora miran hacia el mismo objetivo: un pequeño depósito de agua turquesa.

La silueta del gusano debe leerse incluso en miniatura. Quiero una diagonal clara entre la loseta, la onda y la criatura. Reserva el 40 % izquierdo en sombra tranquila para superponer el título. Un único sol pálido, bajo, a la derecha. Sin texto ni interfaz.
```

### A2 · Portada vertical · `cover-tall.webp` · 1080 × 1920

```text
Recompón la portada adjunta en formato 9:16 para móvil. Conserva la misma criatura, capa azul, loseta, depósitos y materiales. Arriba, cielo de petróleo con 22 % de espacio despejado para el título. En el tercio central, el gusano cruza una garganta de roca, con las dos aletas recortadas contra la arena. Abajo, una mano sostiene la loseta y deja ver la ciudad detrás. Reserva el último 25 % con valores oscuros y detalle bajo para los controles. Mantén completos ambos protagonistas al cambiar la composición.
```

### A3 · Fondo de menú · `menu-wide.webp` · 1920 × 1080

```text
Interior de una estación de cartografía al amanecer, encuadre horizontal 16:9. Desde la sombra se ve el desierto por una ventana profunda a la derecha. Fuera, una cresta de arena avanza entre torres de piedra. En el alféizar derecho descansan un visor de bronce, tres cartas boca abajo y una pequeña brújula. El lado izquierdo, hasta el 48 % del ancho, es una pared oscura con muy poco contraste para alojar el menú real. La luz dibuja una curva desde la brújula hasta la cresta. Sin personas ni texto.
```

Para `menu-tall.webp` (1080 × 1920), adjunta A3 y pide: «Recompón en 9:16. Ventana y objetos en el 40 % superior; deja los dos tercios inferiores en penumbra uniforme para el menú móvil. Conserva la luz y los objetos».

### A4 · Miniatura de la máquina · `cabinet.webp` · 560 × 440

```text
Ilustración horizontal 14:11 para reducir a 140 × 110. Un gusano de placas naranjas emerge de un único pasillo en ángulo, persiguiendo una pequeña ficha azul. Cámara cenital. Usa solo basalto, arena, naranja y azul. Máximo cuatro formas principales; fondo plano. La cabeza del gusano ocupa un tercio de la imagen. Sin marco ni título.
```

### Composición del menú real

- **Escritorio:** título y controles a la izquierda; ventana al desierto a la derecha. El título se compone en dos líneas: «Laberinto de» y «Arrakis». Tipografía propuesta: **Barlow Condensed** seminegrita en títulos y **system-ui** en controles, con alternativas locales.
- **Móvil:** título arriba, imagen breve, controles en una columna. La acción principal debe quedar visible sin desplazar la pantalla en un teléfono de 360 × 740.
- **Texto editable:** «Jugar contra bots» (seleccionado), «Jugar con amigos», selector de 1–3 bots o 2–4 jugadores, «Empezar partida» y «Cómo jugar». Las opciones se dibujan en HTML. La ayuda es una propuesta para la siguiente versión.

## 3. Personajes, fichas y bases

Los cuatro retratos comparten encuadre. Cada asiento tiene **color + emblema + número**, de manera que pueda seguirse también en escala de grises. El número se añade en el juego.

### P1–P4 · Retratos · 1024 × 1024 por personaje

```text
Retrato cuadrado para la ficha de un expedicionario adulto. Encuadre desde el pecho, cabeza completa, expresión determinada, mirada a la derecha a tres cuartos. Cabeza y hombros forman una silueta clara. Una luz lateral ilumina el rostro; fondo liso de basalto con una única franja de arena. Mantén ojos, nariz y barbilla dentro del 60 % central para un futuro recorte circular. El emblema del asiento se ve en un broche grande. Sin marco. Sigue la descripción individual que viene a continuación.
```

| Pedido / archivo | Descripción individual para pegar |
|---|---|
| P1 `p1-navegante.webp` | Navegante de piel oscura, cabeza rapada, visor de cristal levantado sobre la frente, capa corta azul hielo `#A8DEFA`. Broche triangular abierto. Su silueta se reconoce por el cuello alto asimétrico. |
| P2 `p2-mecanica.webp` | Mecánica de piel oliva con trenzas recogidas en dos vueltas, pañuelo amarillo azafrán `#F9D377`, un ocular de latón abatido junto a la sien. Broche de dos barras verticales. |
| P3 `p3-guia.webp` | Guía veterano de rostro ancho y barba blanca corta, capucha baja de lona, hombrera verde salvia `#C8EC9E` y cantimplora de barro. Broche de rombo hueco. |
| P4 `p4-cartografa.webp` | Cartógrafa mayor, piel cobriza, cabello gris muy corto, cuello de tela plegado en abanico y banda rosa arcilla `#FBB8D1`. Broche de media luna con las puntas hacia arriba. |

### P5 · Fichas y bases · dos hojas de 2048 × 2048 · aisladas

```text
Hoja cuadrada de cuatro fichas cenitales en una cuadrícula invisible 2 × 2, sin divisiones impresas. Cada ficha es un medallón grueso visto desde arriba, con ribete de basalto, relleno de color y un solo emblema oscuro muy grande. Arriba izquierda: azul hielo y triángulo abierto. Arriba derecha: azafrán y dos barras. Abajo izquierda: verde salvia y rombo hueco. Abajo derecha: rosa arcilla y media luna. Misma escala y margen del 12 % dentro de cada cuarto. No dibujes caras. Deben distinguirse a 24 px.
```

Guarda `pawns.png`. Para `bases.png`, adjúntala y pide: «Conserva orden y emblemas. Convierte cada medallón en un sello cuadrado de campamento con un arco tallado y fondo de basalto. Deja un hueco libre en el centro para colocar la ficha. Las bases se verán debajo de los jugadores».

## 4. Cartas de misión y símbolos del mapa

**El mismo objeto se reconoce dos veces:** una ilustración grande en la carta y una silueta simple en el mapa. El código `C01`…`C24` sigue el orden alfabético que utiliza el MVP para numerar objetivos. Al integrar, vincular cada imagen por el nombre exacto de la carta en `games/laberinto-arrakis/engine.js`.

### C01–C24 · Una ilustración por pedido · 960 × 1200

```text
Ilustración vertical 4:5 para una carta de expedición. Un único objeto protagonista, de silueta inequívoca, sobre un pequeño pedestal de roca negra. Si se trata de un edificio o vehículo, sustituye el pedestal por una vista a escala del terreno con un horizonte bajo. Vista a tres cuartos. Fondo de arena mate y una sombra corta azul petróleo. El objeto ocupa el 70 % del ancho; deja aire alrededor. Una línea de grabado en el fondo sugiere el viento. Sin marco, banda, cifras ni texto. Conserva el mismo encuadre, luz y grosor de línea que en la carta de referencia. Objeto:
```

| ID / archivo | Clave del juego | Descripción para añadir al pedido | Símbolo pequeño |
|---|---|---|---|
| C01 `01-agua.webp` | Agua de Vida | Ampolla esférica de vidrio azul intenso suspendida en un aro de cobre, una gota luminosa en el interior. | Gota en un círculo |
| C02 `02-aguja.webp` | Aguja maula | Dardo de cerámica blanca horizontal con tres aletas negras y una perla en la punta. | Dardo con aletas |
| C03 `03-anillo.webp` | Anillo de los Atreides | Anillo macizo de metal oscuro con un sello cuadrado y una montaña de tres picos en relieve. | Anillo de sello |
| C04 `04-baliza.webp` | Baliza de la Cofradía | Pequeña torre desplegable con tres antenas abiertas y una esfera encendida entre ellas. | Antena con ondas |
| C05 `05-caja.webp` | Caja del dolor | Cubo de basalto con una cavidad cuadrada profunda en su cara frontal, bisagras de bronce y grietas finas. | Cuadrado concéntrico |
| C06 `06-catalejo.webp` | Catalejo | Telescopio plegable de tres tramos, cuero gastado y lente grande turquesa orientada al espectador. | Tubo escalonado |
| C07 `07-cosechadora.webp` | Cosechadora | Máquina baja y ancha con seis ruedas y un rastrillo frontal que levanta arena. | Ruedas y rastrillo |
| C08 `08-cuchillo.webp` | Cuchillo crys | Hoja curva de cerámica marfil con lomo dentado y mango envuelto en lino negro, diagonal ascendente. | Hoja curva |
| C09 `09-deposito.webp` | Depósito de agua | Cisterna alta de cerámica estriada con dos abrazaderas de cobre, grifo bajo y nivel de agua visible. | Tanque con grifo |
| C10 `10-traje.webp` | Destiltraje | Traje de recuperación de humedad en un soporte sin cabeza, tejido gris, tubos color agua en el pecho. | Torso con tubos |
| C11 `11-escudo.webp` | Escudo Holtzman | Brazalete de placas de bronce que proyecta una pequeña cúpula translúcida facetada. | Cúpula sobre banda |
| C12 `12-especia.webp` | Especia melange | Cuenco plano de piedra negra, pirámide de cristales color canela, tres granos luminosos en primer plano. | Cuenco y tres granos |
| C13 `13-estacion.webp` | Estación de especia | Refinería excavada en una ladera, dos chimeneas paralelas y conductos horizontales de barro. | Dos chimeneas |
| C14 `14-gancho.webp` | Gancho de jinete | Gran gancho en J de bronce con empuñadura negra y una vuelta de cuerda gruesa. | Gancho abierto |
| C15 `15-punzon.webp` | Gom jabbar | Punzón vertical finísimo fijado a un dedal de plata con una piedra azul. Silueta de aguja sobre campana. | Dedal con punta |
| C16 `16-manual.webp` | Manual de supervivencia | Cuaderno cerrado de cuero cosido, cantoneras gruesas y una cinta que sobresale por debajo. | Libro con cinta |
| C17 `17-mapa.webp` | Mapa de Arrakis | Pergamino desplegado en zigzag con tres relieves de dunas y una brújula circular, sin escritura. | Pliego en zigzag |
| C18 `18-martillo.webp` | Martilleador | Estaca de resonancia clavada en arena, pistón vertical de bronce y dos ondas circulares en el suelo. | Pistón con ondas |
| C19 `19-ornitoptero.webp` | Ornitóptero | Planeador de cerámica azul con cuatro alas articuladas de tela translúcida y cabina corta en forma de gota. | Cuatro alas |
| C20 `20-laser.webp` | Pistola láser | Herramienta de energía compacta con empuñadura en ángulo, cañón rectangular y lente turquesa. | Cañón angular |
| C21 `21-sello.webp` | Sello de un sietch | Disco de barro cocido, con un arco tallado y una cordillera en negativo, suspendido de un cordón. | Disco colgante |
| C22 `22-sonda.webp` | Sonda fremen | Instrumento de reconocimiento sobre tres patas, ojo único de cristal oscuro y antena corta. | Ojo sobre trípode |
| C23 `23-trampa.webp` | Trampa de viento | Colector de humedad con dos velas triangulares tensadas entre mástiles y una canaleta inferior. | Dos velas |
| C24 `24-trono.webp` | Trono imperial | Asiento de piedra negra con respaldo muy alto escalonado, dos apoyabrazos y tres peldaños de acceso. | Asiento escalonado |

### C25 · Reverso · `card-back.webp` · 800 × 1120

```text
Reverso de una carta de juego vertical 5:7, ilustración plana hasta el borde. Fondo azul petróleo. Dos juegos de curvas de nivel de arena se entrelazan en el centro formando una onda dentro de un rombo. Ribete doble de bronce muy sobrio. Simetría de rotación de 180 grados para que el dorso se lea igual desde ambos lados. Sin información que permita adivinar el contenido de la carta.
```

### C26 · Iconos del mapa · 24 archivos `icon-01.png`…`icon-24.png` · aislados

```text
Convierte el objeto de la carta adjunta en un pictograma cuadrado de 512 × 512 para leerlo a 20 × 20 px. Usa la silueta indicada al final. Una sola masa de color hueso con uno o dos vacíos interiores como máximo. Ningún trazo inferior al 10 % del ancho. Sin pedestal, paisaje, placa, marco, cifras ni texto. Silueta:
```

Añade la última columna de la tabla. Para una primera tanda económica, pide cuatro símbolos por vez en una hoja 2 × 2 en orden de lectura, con igual margen y sin líneas entre celdas. Repite individualmente cualquier símbolo ambiguo.

**Montaje de carta:** marco oscuro 5:7 con ilustración 4:5 arriba, nombre editable debajo y medallón con el mismo símbolo y número que la loseta. Detrás se ven dos dorsos desplazados y el contador de pendientes. Si la carta sale del mapa, el aviso «Está en la loseta sobrante» ocupa el pie. Al completar la misión, el emblema de la base ocupa el lugar de la carta. En modo local, la pantalla de pase muestra solo el dorso.

## 5. Mapa y losetas que se pueden deslizar

El mapa jugable se compone de **49 celdas y una loseta sobrante**. Las 16 posiciones fijas incluyen las bases. El inventario móvil contiene 13 rectas, 15 curvas y 6 cruces en T. Para que las rotaciones encajen, se generan materiales y una referencia de composición. El motor conserva el control de las conexiones.

### M1 · Roca · `rock.webp` · 1024 × 1024

```text
Textura cuadrada repetible de roca de basalto azul petróleo para un tablero visto a 90 grados desde arriba. Estratos cortos de anchura irregular, grano mate, relieve apenas perceptible. Contraste bajo. Luz difusa vertical para que pueda girarse sin delatar una orientación. Los lados opuestos deben continuar entre sí. Sin pasillos, objetos sueltos, bordes de loseta, líneas luminosas ni símbolos.
```

### M2 · Arena · `sand.webp` · 1024 × 1024

```text
Textura cuadrada repetible de arena ocre clara, vista cenital ortográfica. Ondulaciones muy suaves, dos o tres semillas oscuras de grano por sector, luz uniforme. El terreno debe distinguirse claramente de la roca oscura adjunta. Sin sombras largas, huellas, flechas, grietas profundas ni caminos dibujados. Debe funcionar en cualquiera de las cuatro rotaciones.
```

### M3 · Referencia de losetas · `tile-study.webp` · 1536 × 512

```text
Estudio horizontal 3:1 de tres losetas cuadradas de igual tamaño, una junto a otra, sin separación ni perspectiva. Pared de basalto oscuro y camino de arena clara según las dos texturas adjuntas. El camino tiene un ancho constante del 40 % del lado de la loseta y corta cada borde exactamente por el centro. Primera pieza: recta de arriba a abajo. Segunda pieza: codo de arriba a la derecha. Tercera pieza: unión en T de arriba, derecha y abajo. Las piezas están enteras. Sin iconos, sombras externas, marcos, jugadores ni decoraciones en las salidas.
```

**Montaje de producción:** aplicar M1 al fondo y M2 a las máscaras de pasillo que ya dibuja el juego. Cada conexión ocupa del 30 al 70 % del borde. Las formas base son `I`, `L` y `T`, rotadas en pasos de 90°. Mantener los símbolos, números y ocupantes derechos al girar. Las losetas fijas llevan remaches pequeños en dos esquinas. Las móviles tienen un corte claro en el canto. Nunca usar el estudio M3 como fuente de colisiones.

### M4 · Escenario bajo el tablero · `table.webp` · 1920 × 1080

```text
Superficie horizontal de piedra volcánica oscura vista exactamente desde arriba, iluminada al amanecer. En los extremos se ven un borde de tela tejida azul petróleo, una esquina de mapa sin texto y un puñado de arena fina. Deja el 80 % central prácticamente uniforme y mate. Es un fondo para superponer un tablero interactivo. Sin tablero, sin cuadrícula, sin losetas ni objetos en el centro.
```

### M5 · Vista del mapa completo para validar el estilo · `map-study.webp` · 1536 × 1536

```text
Maqueta conceptual cuadrada del juego, vista cenital ortográfica. Tablero de siete filas y siete columnas de losetas de roca, caminos claros que coinciden en el centro de los bordes. Cuatro campamentos en las esquinas con emblemas diferentes. Un gusano de placas naranja en el centro, cuatro fichas de jugadores y pequeños símbolos de misión color hueso repartidos por las losetas. Una línea naranja de tres tramos gira por los pasillos hacia una ficha. Fuera del tablero, una loseta suelta. Inspírate en las texturas y piezas adjuntas. La lectura del camino es lo primero. Sin texto, interfaz, ángulo de cámara ni perspectiva.
```

Esta última imagen sirve para discutir escala, contraste y densidad. Si la IA dibuja una fila adicional, descártala como plantilla: las 49 posiciones reales se construyen por código.

## 6. El gusano de arena

Su firma visual es una **cabeza de pala, dos aletas de cobre y placas naranja**. Debe poder localizarse en menos de un segundo, incluso cuando comparte casilla con una misión.

### G1 · Ficha principal · `worm-head.png` · 768 × 768 · aislada

```text
Diseña la ficha cenital de una criatura excavadora gigantesca. Silueta compacta de coma, cabeza ancha en forma de pala orientada hacia arriba, dos aletas sensoriales de cobre y tres placas de terracota naranja que se estrechan hacia una cola corta. Una abertura horizontal color hueso marca la boca; el interior es basalto oscuro. Contorno exterior oscuro grueso con un fino filo claro. Exagera las dos aletas para reconocer la especie a 32 píxeles. La criatura ocupa el 80 % del cuadrado. Sin entorno, dientes diminutos, partículas ni sombra proyectada.
```

### G2 · Ataque · `worm-strike.png` · 768 × 768 · aislada

```text
Usa la ficha adjunta como modelo exacto de identidad, tamaño, orientación y centro. La criatura levanta la cabeza y abre su boca horizontal en una gran hendidura. Las aletas se despliegan y las tres placas se acercan. Mantén intactos los colores de la especie. No incluyas la víctima, sangre, suelo ni partículas. Debe superponerse al mismo punto de anclaje que la imagen anterior.
```

### G3 · Efectos · `sand-fx.png` · 2048 × 2048 · aislados

```text
Hoja cuadrada 2 × 2, sin líneas divisorias. Cuatro efectos cenitales independientes en arena clara y cobre, cada uno dentro del 76 % central de su celda. Arriba izquierda: dos ondas concéntricas discontinuas. Arriba derecha: cresta corta de arena levantada al avanzar hacia arriba. Abajo izquierda: anillo roto de polvo que salta hacia fuera. Abajo derecha: remolino de arena que colapsa hacia el centro. Formas opacas sencillas, separables, sin criatura, objetos, personajes ni fondo de terreno.
```

**Uso en partida:** G1 ocupa cerca del 70 % de la casilla. Una ruta naranja indica los pasos previstos y `!` señala una captura. Al confirmar, desplazar G1 por el centro de cada pasillo; usar G2 y el anillo de polvo al capturar. La ficha vuelve a su base y se apaga una vida. Si no avanza, la onda marca el ruido en la entrada. Con movimiento reducido, mostrar directamente la posición final y el mensaje. Conservar una indicación textual de fila y columna.

## 7. Interfaz, ayuda y cierre de partida

### U1 · Iconos funcionales · `ui-icons.png` · 2048 × 2048 · aislados

```text
Hoja cuadrada de 4 × 4 pictogramas de interfaz, cuatro por fila, márgenes idénticos y celdas sin bordes visibles. Tinta color hueso, formas gruesas y simples, espacio negativo generoso, legibles a 24 px. Cada icono debe ser independiente. Orden de izquierda a derecha:
Fila 1: flecha de inserción recta apuntando arriba; flecha circular de giro; marca de confirmar; huellas de dos botas.
Fila 2: gota de vida llena; gota de vida vacía; arco de campamento; dos cartas superpuestas.
Fila 3: silueta de persona; autómata con un ojo; dos personas; libro de ayuda abierto.
Fila 4: pausa; altavoz; altavoz tachado; flecha de reinicio.
Sin números ni letras, sin círculos decorativos alrededor de los iconos.
```

### U2 · Maqueta de pantalla de partida · `play-study.webp` · 1600 × 1000

```text
Maqueta de dirección artística de un juego de mesa web, horizontal 16:10. Emplea el mapa, la carta, el retrato y el gusano adjuntos como referencias. A la derecha, el tablero ocupa el mayor cuadrado posible con flechas en los cuatro lados. A la izquierda, una columna compacta con cuatro retratos pequeños, tres gotas de vida por persona, una carta de misión grande y su mazo detrás. Debajo de la carta, una loseta giratoria y dos áreas para controles. Una franja pequeña sobre el tablero muestra la criatura. Repite el pictograma del objeto de la carta en su loseta correspondiente. Reserva espacios para la tipografía, sin escribir caracteres. El resultado debe leerse como una pantalla plana de juego, sin monitor alrededor.
```

**Guía para el montaje real:**

```text
Escritorio                         Móvil
Turno y vidas  │ Gusano y aviso     Turno y vidas compactas
Carta + mazo   │ Flechas            Carta + objetivo + mazo
Loseta y giro  │ Mapa 7 × 7         Gusano y aviso
Confirmación   │ Flechas            Mapa 7 × 7 con flechas
Última jugada  │                    Loseta · Girar · Confirmar
```

En móvil, priorizar que se vea el centro del tablero al abrir. Para el turno de un bot, conservar la carta del humano y resaltar el retrato del rival que está jugando. Mostrar los controles con HTML y CSS, incluidos foco de teclado, selección, pulsación y bloqueo. Mantener números, nombres y avisos fuera de las imágenes.

### U3 · Ayuda visual · `how-to.webp` · 1536 × 512

```text
Tres viñetas cuadradas en una franja 3:1, con el mismo recorte de pasillos y la misma ficha azul. Primera: mano empujando una loseta desde el borde. Segunda: el gusano naranja se acerca por el pasillo que acaba de abrirse. Tercera: la ficha azul alcanza el cuenco de especia de su carta. Usa las referencias aprobadas. Acciones claras y separadas. Sin palabras, bocadillos, números ni interfaz.
```

Añadir en HTML los tres pies: «Desliza», «Anticipa al gusano», «Alcanza tu objetivo».

### U4 y U5 · Finales · 1600 × 900 cada uno

```text
Ilustración de cierre horizontal 16:9 del mismo mundo. Deja la mitad izquierda oscura y tranquila para el resultado y los botones. Compón la escena únicamente en la derecha. Mantén la arquitectura y el lenguaje de luz de la portada. Escena:
```

- **U4 `victory.webp`:** «El arco del campamento se abre al amanecer. Sobre una mesa de piedra descansan las cartas recogidas y una cantimplora llena. Una expedición vuelve por el camino seguro. Se ve el agua reflejando el cielo».
- **U5 `defeat.webp`:** «Una tormenta cubre los corredores. Una carta medio enterrada y una cantimplora vacía quedan junto a una huella de placas en la arena. Al fondo se cierra la puerta de la ciudad. Sin cuerpos ni violencia explícita».

Para victoria, derrota, eliminación o empate, superponer resultado, retrato y estadísticas desde el juego. Reutilizar el fondo del menú para la pausa. Eliminar del pedido final cualquier recurso de controles que no vaya a implementarse.

## 8. Correcciones para enviar a Nano Banana

| Problema observado | Mensaje de corrección |
|---|---|
| Se pierde el gusano | «Mantén diseño y pose. Amplía la cabeza un 20 %, elimina las líneas finas, oscurece el contorno y conserva una sola abertura clara. Debe reconocerse al reducirlo a 32 px». |
| Se confunden dos cartas | «Conserva el material y cambia solo la silueta. Separa el objeto del fondo y exagera su rasgo distintivo. No añadas un segundo objeto». |
| El tablero cuesta leerlo | «Reduce a la mitad el contraste de la textura interna. Conserva la diferencia de luminosidad entre camino y roca. Elimina sombras que atraviesen los límites de los pasillos». |
| El retrato cambió de identidad | «Recupera el rostro, la forma del cuello y el broche de la referencia adjunta. Cambia únicamente la expresión. Conserva el encuadre». |
| El fondo invade el menú | «Desplaza el motivo principal al tercio derecho y deja el 48 % izquierdo oscuro, con contraste bajo y sin elementos reconocibles». |
| La hoja sale desalineada | «Genera únicamente la pieza solicitada en un cuadrado, centrada con margen del 10 %, sin otras vistas ni variantes». |

## 9. Entrega y comprobación

**Carpeta sugerida para los futuros archivos:** `games/laberinto-arrakis/assets/`, con subcarpetas `cover/`, `players/`, `cards/`, `icons/`, `board/`, `worm/` y `ui/`. Guardar originales y maquetas de estudio fuera de la descarga del juego.

- [ ] Aprobar primero la portada, un retrato, la criatura, una carta y una prueba de terreno.
- [ ] Exportar fondos y cartas en WebP; piezas con transparencia en PNG o WebP con alfa. Si se usó magenta, quitarlo y revisar el borde sobre fondo claro y oscuro.
- [ ] Separar hojas en piezas individuales. Revisar a mano el centrado y el tamaño de cada ficha.
- [ ] Validar las 24 parejas de carta e icono. Cada objetivo debe verse una sola vez en el tablero o en la loseta sobrante.
- [ ] Comprobar que el paso de cartas entre personas no revela el objetivo privado y que ningún bot muestra su mano.
- [ ] Probar las tres formas de loseta en cuatro rotaciones. Revisar uniones, objetivos, casillas compartidas y una captura en cada dirección.
- [ ] Revisar el menú y una partida a 360 × 740, 740 × 360 y 1366 × 768. Comprobar la carta activa, el gusano, la vida perdida y las flechas de ataque sin depender solo del color.
- [ ] Cargar las ilustraciones al abrir el juego. Usar una miniatura ligera para el salón y conservar las piezas provisionales si un archivo tarda o falla.
