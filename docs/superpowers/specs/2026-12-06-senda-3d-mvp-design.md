# Senda Eterna 3D — MVP

Rediseño de Senda Eterna en 3D real. Juego **original** del género roguelite de bucle: ni nombres, ni arte,
ni cartas de Loop Hero. La cámara "tipo Dungeon Keeper / Element TD" es solo una referencia de encuadre.

## Visión (fuera de este MVP, guía las decisiones)

- Online, fácil de jugar en móvil y ordenador.
- Pantallas: **mapa de la ciudad** (edificios), **lobby** (equipar ítems y preparar el mazo), **partida**.
- Mapas más grandes; 5 mapas con 5 jefes cada uno; ciudad más organizada; torres de la ciudad en 3D que
  disparan solas.
- Más cartas y combinaciones. 4 clases de héroe, cada una con inventario completo e ítems propios; los
  mapas solo sueltan ítems de los héroes presentes.
- Partidas de 1 a 4 jugadores; el botín se adapta a los personajes. La pausa de estrategia detiene a tu
  héroe, pero los demás siguen.
- El héroe nunca entra en un "modo pelea": pelea en el camino. Solo el jefe final tiene un modo distinto.

## Alcance del MVP

Un solo jugador, un solo héroe (**Guerrero** sin habilidades: corre, pega y muere), 5 cartas, 2 criaturas,
camino 3D, botín e inventario, mano de cartas. Sin jefe, sin ciudad, sin servidor, sin salón.

## Reglas

**Mapa:** cuadrícula de 32 × 20 casillas; bucle cerrado generado con semilla, 70–90 casillas, sin
"pasillos dobles" (ninguna casilla del camino toca a otra salvo sus dos vecinas). `path[0]` = **hoguera**.

**Tiempo:** simulación a ticks fijos de 50 ms (20 por segundo). La interfaz interpola para el dibujo.
**Día** = 15 s (300 ticks). **Vuelta** = pasar por la hoguera.

**Guerrero:** vida 100, daño 8, 1,0 ataques/s, armadura 0, velocidad 2,5 casillas/s. Corre de forma
continua por el camino y gira hacia donde va. Al pasar por la hoguera recupera el 20 % de la vida máxima.
Si su vida llega a 0, la partida termina (pantalla de fin con vueltas, enemigos derrotados y botón
"Otra vez").

**Pelea en el camino:** cuando el héroe llega al centro de una casilla con criaturas, se detiene ahí y
pelea con todas las de esa casilla a la vez (sin pantalla aparte). Cada uno ataca según su velocidad:
daño = `max(1, daño − armadura)`. El héroe golpea siempre a la criatura viva con menos vida. Al no quedar
criaturas, sigue corriendo. Escalado por vuelta: vida y daño de criaturas × `(1 + 0,10 × (vuelta − 1))`.

**Criaturas (2):**

| Criatura | Vida | Daño | Ataques/s | Armadura | Aparece |
| --- | --- | --- | --- | --- | --- |
| Araña | 12 | 3 | 1,4 | 0 | Nido de arañas; también salvaje |
| Esqueleto | 24 | 5 | 0,8 | 1 | Cementerio |

Máx. 4 criaturas por casilla. **Salvajes:** al empezar hay 3 Arañas en casillas aleatorias del camino
(nunca en las 3 primeras); al empezar cada día, 50 % de 1 Araña salvaje en una casilla aleatoria del
camino (no la hoguera ni la del héroe).

**Cartas (5):** se juegan sobre el mapa 3D (tocar carta → tocar casilla resaltada).

| Carta | Tipo | Dónde | Efecto |
| --- | --- | --- | --- |
| Montaña | Paisaje | Casilla libre junto al camino (8 vecinas) | +6 vida máx. Si toca otra Montaña, +3 más por cada una (cordillera) |
| Pradera | Paisaje | Casilla libre junto al camino | El héroe recupera 0,5 vida/s mientras no pelea |
| Bosque | Paisaje | Casilla libre junto al camino | +5 % velocidad de ataque. Bosque junto a Pradera: +5 % más |
| Cementerio | Camino | Casilla libre del camino (no hoguera) | Cada 2 días aparece 1 Esqueleto en esa casilla |
| Nido de arañas | Camino | Casilla libre del camino (no hoguera) | Cada día, 60 % de 1 Araña en esa casilla |

Mano inicial: Nido de arañas, Cementerio, Montaña, Pradera. Mano máx. 7 (si se llena, la más vieja se
descarta). Cada criatura derrotada: 45 % de carta (al azar entre las 5).

**Botín:** cada criatura derrotada: 35 % de ítem (Esqueleto 50 %). Nivel del ítem = vuelta.

- **Huecos del Guerrero (inventario completo):** arma, escudo, casco, armadura, guantes, botas, anillo,
  amuleto.
- **Rareza:** común (1 propiedad, 70 %), rara (2, 25 %), épica (3, 5 %).
- **Propiedades** (por nivel N): daño +1+N, vida máx. +5×N, armadura +⌈N/2⌉, velocidad de ataque +4 %×N,
  regeneración +0,2×N vida/s. Cada hueco tiene una propiedad principal garantizada (arma → daño,
  armadura/casco → vida o armadura, escudo → armadura, guantes → velocidad de ataque, botas → vida,
  anillo/amuleto → cualquiera).
- **Nombres** en español generados por hueco y rareza (p. ej. "Espada de hierro", "Casco rúnico").
- **Mochila:** 16 huecos; si se llena, el ítem más viejo se descarta.

**Pausa:** botón de pausa y barra espaciadora. Abrir la pantalla de botín/inventario pausa la partida en
solitario.

## Pantalla de partida

- **Canvas 3D a pantalla completa**, cámara **fija** en perspectiva inclinada (~55°) que encuadra todo el
  mapa; se reajusta al tamaño de la ventana (en móvil vertical encuadra a lo ancho). No se puede mover.
- **Arriba:** vuelta, día, vida del héroe (barra), enemigos derrotados, botón de pausa, botón **Botín**
  (con aviso cuando hay ítems nuevos).
- **Abajo:** la mano de cartas (botones grandes, ≥ 44 px); al elegir una, las casillas válidas se
  iluminan en el 3D y se coloca tocando una (raycast). Texto del efecto al elegir la carta.
- **Pantalla de botín e inventario** (panel encima, pausa): 8 huecos de equipo + mochila de 16; tocar un
  ítem muestra sus propiedades y la comparación con el equipado (verde mejor, rojo peor); botón Equipar.
  Estadísticas del héroe al lado.

## Aspecto 3D (low-poly hecho con código, sin modelos externos)

- **Suelo:** casillas con ligera variación de color y altura; borde del mapa con piedras/árboles
  decorativos; luz direccional con sombras suaves + luz ambiente cálida; niebla suave.
- **Camino:** losas de tierra elevadas con bordes.
- **Hoguera:** troncos + llamas animadas + luz puntual parpadeante.
- **Guerrero:** cuerpo, cabeza, casco, espada y escudo; anima carrera (balanceo de piernas/brazos) y
  golpe (tajo de espada); gira suavemente hacia su dirección.
- **Araña:** cuerpo negro con 8 patas animadas. **Esqueleto:** figura blanca delgada con espada.
- **Losetas:** Montaña (rocas/conos grises), Pradera (hierba y flores), Bosque (pinos), Cementerio
  (lápidas y verja), Nido de arañas (telarañas y huevos).
- **Peleas:** destello al recibir golpe, números de daño flotantes, barras de vida sobre las criaturas,
  muerte con caída y desvanecimiento.
- Rendimiento: debe ir fluido en un móvil medio (limitar sombras y `devicePixelRatio` ≤ 2).

## Arquitectura

- `games/senda3d/index.html`, `style.css`, `game.js` (bucle, entrada, UI DOM), `render3d.js` (Three.js),
  `sim/` (módulos ES puros: rng, mapa, datos, partida, combate, cartas, botín). La simulación no usa
  `window`, `document`, `Date`, `Math.random` ni Three.js; todo el azar sale del PRNG del estado, para
  poder llevar la partida al servidor en la versión online.
- Three.js 0.187.0 sin modificar en `games/vendor/three/` (`three.module.js` + `three.core.js`), importado
  por ruta relativa. ~2,1 MB sin comprimir; solo se carga al abrir el juego (no cuenta para el
  presupuesto del salón).
- Textos dinámicos con `textContent`. Interfaz en español. Sin errores de consola.

## Criterios de aceptación

- Se abre en `/games/senda3d/` sin errores de consola, en escritorio y móvil vertical.
- El Guerrero corre por el camino 3D, se para a pelear con las criaturas de la casilla, las mata o muere.
- Las 5 cartas se colocan sobre el mapa 3D con sus reglas y efectos; Cementerio y Nido generan criaturas.
- Se ganan cartas e ítems; la pantalla de botín permite equipar y las estadísticas cambian.
- Tests unitarios de la simulación (mapa, combate, cartas, botín, determinismo) y un e2e de humo
  (carga, colocar carta, el héroe avanza, abrir inventario, sin errores de consola).
