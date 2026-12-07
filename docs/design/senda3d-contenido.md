# Senda Eterna 3D — Contenido actual del juego

Documento de referencia para pulir el juego. Recoge **todo lo que existe hoy en el código** (rama
`senda-eterna`, commit `c3d3b3c`), no solo lo planeado. Fuente de los números:
`games/senda3d/sim/data.js` (y `stats.js`, `hero.js`, `loot.js`, `cards.js`, `combat.js`).
Si cambias un valor aquí, cámbialo también allí.

Todo el contenido es **original**: no hay nombres, cartas, efectos ni arte de Loop Hero.

---

## 1. Resumen del juego

- Roguelite de bucle en **3D**, con cámara fija vista desde arriba e inclinada.
- El **Guerrero** corre solo por un camino cerrado. Cuando encuentra criaturas se para **en el mismo
  camino** y pelea (no hay pantalla de combate aparte). Al limpiar el bloque, sigue corriendo.
- El jugador **juega cartas sobre el mapa**:
  - unas generan criaturas;
  - otras dan ventajas al héroe;
  - otras afectan a las criaturas.
- Al derrotar criaturas se ganan **experiencia, cartas e ítems**. Con la experiencia se sube de nivel y se
  elige un **rasgo**.
- La partida termina cuando el Guerrero muere. **Hoy no hay jefe ni condición de victoria.**

---

## 2. Mapa

| Concepto           | Valor                                                                         |
| ------------------ | ----------------------------------------------------------------------------- |
| Tamaño             | 32 × 20 casillas = **16 × 10 bloques** de 2×2                                 |
| Camino             | Bucle cerrado de **24–34 bloques**, **2 casillas de ancho**, sin pasillos dobles |
| Hoguera            | Primer bloque del camino (`path[0]`)                                          |
| Tamaño de carta    | **1 bloque (2×2 casillas)**                                                   |
| Bloques construibles | Todo bloque libre que no sea camino                                         |
| "Junto al camino"  | Bloque no-camino que toca el camino (8 vecinos, diagonales incluidas)         |
| Criaturas por bloque | Máximo **5**                                                                |
| Cámara             | Fija, encuadra todo el mapa; en móvil vertical, girada 90°                    |

---

## 3. Ritmo y escalado

| Concepto               | Valor                                                                        |
| ---------------------- | ---------------------------------------------------------------------------- |
| Tick de simulación     | 50 ms (20 por segundo)                                                       |
| Día                    | 15 s (300 ticks)                                                             |
| Vuelta                 | Cada paso por la hoguera                                                     |
| Escalado de criaturas  | Vida y daño × (1 + 0,10 × (vuelta − 1))                                      |
| Nivel de los ítems     | = vuelta actual                                                              |
| Arañas salvajes al empezar | 3, nunca en los 3 primeros bloques del camino                            |
| Araña salvaje diaria   | 50 % cada día, en un bloque al azar del camino (no la hoguera ni el del héroe) |

---

## 4. El Guerrero

| Estadística       | Valor base                                  |
| ----------------- | ------------------------------------------- |
| Vida máxima       | 100                                         |
| Daño              | 8                                           |
| Armadura          | 0                                           |
| Ataques por segundo | 1,0                                       |
| Velocidad         | 1,25 bloques/s (2,5 casillas/s)             |
| Curación en la hoguera | 20 % de la vida máxima por vuelta      |

**Combate:**
- Daño recibido = `máx(1, daño − armadura)`.
- El Guerrero golpea siempre a la criatura viva con menos vida.
- Regeneración:
  - **Fuera de pelea:** ítems + losetas − penalización del Desierto.
  - **En pelea:** solo los ítems (menos la penalización).

### 4.1 Niveles y experiencia

- Al subir de nivel: **+5 vida máxima** (y +5 vida actual) y se ofrecen **3 rasgos** al azar entre los no
  elegidos.
- La partida **espera** mientras eliges.
- Si subes varios niveles de golpe, las ofertas se encadenan.
- XP para el siguiente nivel = 20 + 15 × (nivel − 1).

| Nivel | XP para subir | XP acumulada | Vida máx. base |
| ----- | ------------- | ------------ | -------------- |
| 1 → 2 | 20            | 20           | 105            |
| 2 → 3 | 35            | 55           | 110            |
| 3 → 4 | 50            | 105          | 115            |
| 4 → 5 | 65            | 170          | 120            |
| 5 → 6 | 80            | 250          | 125            |
| 6 → 7 | 95            | 345          | 130            |
| 7 → 8 | 110           | 455          | 135            |
| 8 → 9 | 125           | 580          | 140            |

Con 8 rasgos, en el nivel 9 ya los tienes todos; a partir de ahí cada nivel solo da +5 de vida.

### 4.2 Rasgos (8)

| Id        | Rasgo           | Efecto                                                                   |
| --------- | --------------- | ------------------------------------------------------------------------ |
| giratorio | Golpe giratorio | Cada 4.º golpe daña a todas las criaturas de la pelea                    |
| piel      | Piel de hierro  | +2 armadura                                                              |
| sed       | Sed de sangre   | Recupera el 10 % del daño que hace                                       |
| grito     | Grito de guerra | Al empezar cada pelea, las criaturas hacen −20 % de daño durante 4 s     |
| furia     | Furia           | +30 % de daño con la vida por debajo del 40 %                            |
| contra    | Contraataque    | 15 % de devolver el golpe recibido (mismo daño, ignora armadura)         |
| aliento   | Segundo aliento | 1 vez por vuelta, al bajar del 20 % de vida, recupera el 30 % de la vida máx. |
| carga     | Carga           | El primer golpe de cada pelea hace el doble                              |

---

## 5. Criaturas (7)

Valores de la vuelta 1. **Botín** = probabilidad de soltar un ítem.

| Id        | Criatura          | Vida | Daño | Ataques/s | Armadura | XP | Botín | Rasgo                                                             |
| --------- | ----------------- | ---- | ---- | --------- | -------- | -- | ----- | ----------------------------------------------------------------- |
| arana     | Araña             | 12   | 3    | 1,4       | 0        | 3  | 35 %  | —                                                                 |
| esqueleto | Esqueleto         | 24   | 5    | 0,8       | 1        | 5  | 50 %  | —                                                                 |
| lobo      | Lobo              | 16   | 4    | 1,2       | 0        | 4  | 35 %  | Manada: +10 % daño por cada otro lobo vivo en la pelea            |
| sapo      | Sapo venenoso     | 20   | 3    | 0,7       | 0        | 4  | 35 %  | Al golpear envenena: 1 daño/s durante 4 s (se refresca, sigue fuera de pelea) |
| bandido   | Bandido           | 22   | 5    | 1,0       | 1        | 6  | 50 %  | Al golpear, 20 % de robar el ítem más nuevo de la mochila; si muere, lo devuelve |
| arquero   | Esqueleto arquero | 14   | 6    | 0,7       | 0        | 5  | 40 %  | Alcance 1: se une a peleas de bloques de camino vecinos sin moverse |
| cultista  | Cultista          | 18   | 3    | 0,8       | 0        | 6  | 45 %  | Cada 3 s cura 4 a la criatura más herida de su pelea              |

Además, cada criatura derrotada tiene un **45 %** de dar una carta.

---

## 6. Cartas (19)

**Mano inicial:** Nido de arañas, Cementerio, Montaña, Pradera.
**Mano:**
- Máximo **8**; si se llena, se descarta la más vieja.
- Las cartas especiales salen la **mitad de veces** que las demás.

### 6.1 Camino (sobre un bloque de camino libre, no la hoguera)

| Id         | Carta              | Genera                     | Otros efectos                                              |
| ---------- | ------------------ | -------------------------- | ---------------------------------------------------------- |
| nido       | Nido de arañas     | 1 Araña, 60 % cada día     | —                                                          |
| cementerio | Cementerio         | 1 Esqueleto cada 2 días    | —                                                          |
| guarida    | Guarida de lobos   | 2 Lobos cada 2 días        | —                                                          |
| pantano    | Pantano tóxico     | 1 Sapo, 50 % cada día      | —                                                          |
| campamento | Campamento bandido | 1 Bandido cada 3 días      | —                                                          |
| cripta     | Cripta             | 1 Esqueleto arquero cada 2 días | —                                                     |
| altar      | Altar oscuro       | 1 Cultista cada 3 días     | Criaturas de bloques de camino vecinos: +10 % vida         |

### 6.2 Junto al camino (bloque libre que toca el camino)

| Id        | Carta          | Efecto                                                                                       |
| --------- | -------------- | -------------------------------------------------------------------------------------------- |
| torre     | Torre de vigía | Cada 1,5 s dispara una flecha de 6 + vuelta de daño a la criatura más cercana en radio 2 bloques (3 si toca una Montaña) |
| posada    | Posada         | Al pasar por un bloque de camino que la toque, cura el 8 % de la vida máx. (1 vez por vuelta y Posada) |
| santuario | Santuario      | Al pasar a su lado, +20 % de daño durante 1 día (se renueva)                                 |
| faro      | Faro           | Criaturas a distancia ≤ 1 bloque: −15 % de daño                                              |

### 6.3 Paisaje (cualquier bloque libre que no sea camino)

| Id       | Carta    | Efecto                                                                              |
| -------- | -------- | ----------------------------------------------------------------------------------- |
| montana  | Montaña  | +6 vida máx.                                                                        |
| pradera  | Pradera  | +0,5 vida/s fuera de pelea                                                          |
| bosque   | Bosque   | +5 % velocidad de ataque                                                            |
| lago     | Lago     | +0,3 vida/s fuera de pelea                                                          |
| desierto | Desierto | Criaturas en bloques de camino a distancia ≤ 1: −10 % vida máx. Héroe: −0,2 vida/s de regeneración (**se aplica en todo el mapa**, mínimo 0) |
| ruinas   | Ruinas   | Cada 3 días aparece un ítem (nivel = vuelta) en la mochila                          |

### 6.4 Especiales

| Id       | Carta               | Dónde                                                        | Efecto                                         |
| -------- | ------------------- | ------------------------------------------------------------ | ---------------------------------------------- |
| tormenta | Tormenta            | Sobre cualquier carta colocada                               | La destruye, junto con las criaturas de ese bloque |
| hoguera2 | Hoguera del viajero | Bloque de camino libre a ≥ 6 bloques de la hoguera, **contados a lo largo del camino** | Cura el 10 % al pasar (no cuenta como vuelta) |

---

## 7. Combinaciones (6)

| Combinación         | Condición                                            | Efecto                                                         |
| ------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| **Cordillera**      | Grupo de ≥ 3 Montañas conectadas por los lados (sin diagonales) | +3 vida máx. extra por cada Montaña del grupo      |
| **Vergel**          | Pradera que toca un Lago (8 vecinos)                 | +0,5 vida/s extra                                              |
| **Bosque y Pradera** | Bosque que toca una Pradera                         | +5 % velocidad de ataque extra                                 |
| **Bosque podrido**  | Bosque que toca un Pantano                           | El Bosque no da velocidad; los Sapos de ese Pantano sueltan ítem el 60 % |
| **Necrópolis**      | Cementerio que toca un Altar oscuro                  | Sus Esqueletos tienen +25 % vida y daño                        |
| **Torre en altura** | Torre de vigía que toca una Montaña                  | Alcance de 2 a 3 bloques                                       |

---

## 8. Ítems y equipo

**Huecos del Guerrero (8):** arma, escudo, casco, armadura, guantes, botas, anillo, amuleto.
**Mochila:** 16 ítems; si se llena, se descarta el más viejo (con aviso en pantalla).

| Rareza | Probabilidad | Propiedades |
| ------ | ------------ | ----------- |
| Común  | 70 %         | 1           |
| Rara   | 25 %         | 2           |
| Épica  | 5 %          | 3           |

**Valor de cada propiedad según el nivel N del ítem:**

| Propiedad          | Fórmula      | N = 1 | N = 3 | N = 5 |
| ------------------ | ------------ | ----- | ----- | ----- |
| Daño               | 1 + N        | +2    | +4    | +6    |
| Vida máx.          | 5 × N        | +5    | +15   | +25   |
| Armadura           | ⌈N / 2⌉      | +1    | +2    | +3    |
| Velocidad de ataque | 4 % × N     | +4 %  | +12 % | +20 % |
| Regeneración       | 0,2 × N /s   | +0,2  | +0,6  | +1,0  |

**Propiedad principal garantizada por hueco:**
- arma → daño;
- escudo → armadura;
- casco y armadura → vida o armadura;
- guantes → velocidad de ataque;
- botas → vida;
- anillo y amuleto → cualquiera.

**Nombres (común / rara / épica):**

| Hueco    | Común            | Rara                     | Épica                   |
| -------- | ---------------- | ------------------------ | ----------------------- |
| arma     | Espada de hierro | Espada de acero afilado  | Hoja de las brasas      |
| escudo   | Escudo de madera | Escudo reforzado         | Égida del bastión       |
| casco    | Casco de cuero   | Casco rúnico             | Yelmo del guardián      |
| armadura | Coraza de cuero  | Cota de malla            | Armadura de la senda    |
| guantes  | Guantes de lana  | Guanteletes de acero     | Manoplas del torbellino |
| botas    | Botas gastadas   | Botas de caminante       | Botas del viento        |
| anillo   | Anillo de cobre  | Anillo de plata          | Anillo de fuego eterno  |
| amuleto  | Amuleto de hueso | Amuleto de jade          | Amuleto del alba        |

---

## 9. Pantallas e interfaz actuales

- **Partida**: es la única pantalla que hay.
  - **Arriba:** vuelta, día, criaturas derrotadas, barra de vida, barra de XP y nivel, estados (veneno, Santuario), Pausa y Botín (con aviso de ítems nuevos).
  - **Abajo:** la mano, con scroll horizontal en móvil y el texto de la carta elegida.
  - **Colocar una carta:** se elige la carta, se iluminan los bloques válidos y se toca uno.
- **Botín e inventario**:
  - Pausa la partida.
  - Muestra 8 huecos de equipo y 16 de mochila.
  - Al tocar un ítem se compara con el equipado (verde, mejor; rojo, peor) y se puede Equipar o Quitar.
  - Incluye las estadísticas del héroe.
- **Elección de rasgo**: 3 tarjetas grandes; pausa hasta elegir.
- **Fin de partida**: vueltas y criaturas derrotadas, botón "Otra vez".
- **Controles**: ratón o táctil; barra espaciadora para pausar.
- **Efectos 3D**:
  - número de daño flotante, destello al recibir golpe y barras de vida;
  - muerte con caída;
  - flechas de las torres y de los arqueros;
  - veneno (tinte verde y burbujas) y destellos de curación;
  - aura del Santuario, estallido al subir de nivel y rayo de la Tormenta;
  - combinaciones visibles en el mapa: nieve en la cordillera, flores en el vergel, bosque podrido oscuro, brillo morado en la necrópolis y torre elevada sobre la Montaña.

---

## 10. Lo que aún no existe (visión acordada)

| Pieza              | Estado    | Notas de la visión                                                                 |
| ------------------ | --------- | ---------------------------------------------------------------------------------- |
| Jefes              | Falta     | 5 jefes por mapa; el jefe final tiene un modo de pelea distinto                     |
| Mapas              | 1 genérico | 5 mapas                                                                           |
| Ciudad             | Falta     | Pantalla de edificios con beneficios; sus torres aparecen en 3D y disparan solas   |
| Lobby              | Falta     | Equipar ítems y preparar el mazo antes de la partida                                |
| Clases             | Solo Guerrero | 4 clases, cada una con inventario completo e ítems propios; los mapas sueltan ítems de los héroes presentes |
| Multijugador       | Falta     | 1 a 4 jugadores, botín adaptado; la pausa detiene a tu héroe, los demás siguen      |
| Online / servidor  | Falta     | La simulación ya es determinista y está separada del dibujo, lista para llevarse al servidor |
| Máquina en el salón | Falta    | Hoy se abre en `/games/senda3d/`                                                    |

---

## 11. Puntos para pulir (observaciones)

Cosas que se ven en los datos y que conviene decidir al afinar el juego:

1. **Sin meta:** no hay jefe ni victoria; la partida solo acaba al morir. Falta un objetivo por mapa.
2. **El héroe escala poco por sí mismo:** subir de nivel solo da +5 de vida. El daño crece únicamente con ítems y
   rasgos, mientras las criaturas crecen un 10 % por vuelta.
3. **Desierto:** su penalización de regeneración afecta a todo el mapa, no solo cerca. ¿Era la intención?
4. **Arañas salvajes:** 50 % cada día, aunque no pongas cartas. Pueden saturar las primeras vueltas o
   dejarlas vacías según la semilla.
5. **Ruinas:** dan ítems gratis cada 3 días sin riesgo. Puede ser la carta más fuerte a largo plazo.
6. **Rasgos de un solo uso:** con 8 rasgos se agotan en el nivel 9. Se podrían permitir rasgos con varios niveles.
7. **Botín por criatura:** 35–50 % de ítem es mucho para una mochila de 16 en partidas largas.
8. **Cámara girada en móvil vertical:** decisión pendiente.
9. **Barras de vida:** con 5 criaturas en un bloque se tocan en pantallas pequeñas.
10. **Rendimiento:** no medido en GPU ni móvil reales (unos 123 000 triángulos con el mapa lleno).
11. **Arte de las losetas:** low-poly rápido, con margen de mejora.
