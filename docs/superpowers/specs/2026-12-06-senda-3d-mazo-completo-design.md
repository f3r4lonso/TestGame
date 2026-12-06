# Senda Eterna 3D — Mazo completo, camino ancho y rasgos del Guerrero

Amplía el MVP (`2026-12-06-senda-3d-mvp-design.md`). Todo el contenido es **original**: no se copian
cartas, nombres, efectos ni rasgos de Loop Hero. Aprobado por el usuario el 2026-12-06.

## Mapa por bloques de 2×2

- El mapa **mantiene su tamaño: 32 × 20 casillas** = **16 × 10 bloques** de 2×2. No se agranda nada:
  lo que cambia es que todo ocupa 2×2. La simulación trabaja en **bloques**; el dibujo multiplica por 2.
- El **camino** es un bucle de bloques (24–34 bloques, sin "pasillos dobles"), es decir, **2 casillas de
  ancho**. `path[0]` = hoguera.
- Cada **carta ocupa 1 bloque (2×2)**. **Todo bloque libre que no sea camino es construible** con cartas
  de paisaje. "Junto al camino" = bloque no-camino que toca un bloque de camino (8 vecinos).
- Héroe: 1,25 bloques/s (= 2,5 casillas/s), corre por la línea central del camino. Pelea en el centro del
  bloque; las criaturas se colocan alrededor del héroe dentro del bloque.
- Máx. **5 criaturas por bloque**.

## Criaturas (7)

| Id | Nombre | Vida | Daño | Ataques/s | Armadura | XP | Rasgo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| arana | Araña | 12 | 3 | 1,4 | 0 | 3 | — |
| esqueleto | Esqueleto | 24 | 5 | 0,8 | 1 | 5 | — |
| lobo | Lobo | 16 | 4 | 1,2 | 0 | 4 | Manada: +10 % daño por cada otro lobo vivo en la pelea |
| sapo | Sapo venenoso | 20 | 3 | 0,7 | 0 | 4 | Al golpear envenena: 1 daño/s durante 4 s (se refresca, no se acumula; sigue fuera de pelea) |
| bandido | Bandido | 22 | 5 | 1,0 | 1 | 6 | Al golpear, 20 % de robar el ítem más nuevo de la mochila; si muere, lo suelta (vuelve a la mochila) |
| arquero | Esqueleto arquero | 14 | 6 | 0,7 | 0 | 5 | Alcance 1: se une a peleas en bloques de camino adyacentes |
| cultista | Cultista | 18 | 3 | 0,8 | 0 | 6 | Cada 3 s cura 4 a la criatura más herida de su pelea |

Escalado por vuelta: vida y daño × (1 + 0,10 × (vuelta − 1)). Salvajes: como en el MVP (Arañas).

## Cartas (19)

Mano inicial: Nido de arañas, Cementerio, Montaña, Pradera. Mano máx. **8**. Botín de carta: 45 % por
criatura; las especiales tienen la mitad de peso que las demás.

**Camino** (bloque de camino libre, no la hoguera):

| Id | Carta | Efecto |
| --- | --- | --- |
| nido | Nido de arañas | Cada día, 60 % de 1 Araña |
| cementerio | Cementerio | Cada 2 días, 1 Esqueleto |
| guarida | Guarida de lobos | Cada 2 días, 2 Lobos |
| pantano | Pantano tóxico | Cada día, 50 % de 1 Sapo venenoso |
| campamento | Campamento bandido | Cada 3 días, 1 Bandido |
| cripta | Cripta | Cada 2 días, 1 Esqueleto arquero |
| altar | Altar oscuro | Cada 3 días, 1 Cultista; criaturas en bloques de camino adyacentes +10 % vida |

**Junto al camino:**

| Id | Carta | Efecto |
| --- | --- | --- |
| torre | Torre de vigía | Dispara cada 1,5 s una flecha de 6 + 1 × vuelta de daño a la criatura más cercana en radio 2 bloques (3 si toca una Montaña) |
| posada | Posada | Al pasar por un bloque de camino que la toque, cura 8 % de vida máx. (1 vez por vuelta por Posada) |
| santuario | Santuario | Al pasar a su lado, +20 % daño durante 1 día |
| faro | Faro | Criaturas en bloques a distancia ≤ 1: −15 % daño |

**Paisaje** (cualquier bloque libre que no sea camino):

| Id | Carta | Efecto |
| --- | --- | --- |
| montana | Montaña | +6 vida máx. **Cordillera:** en un grupo conectado de ≥ 3 Montañas, +3 extra por Montaña del grupo |
| pradera | Pradera | +0,5 vida/s fuera de pelea. **Vergel:** si toca un Lago, +0,5 más |
| bosque | Bosque | +5 % velocidad de ataque; +5 % más si toca una Pradera. **Bosque podrido:** si toca un Pantano, no da velocidad y los Sapos de ese Pantano sueltan ítem el 60 % |
| lago | Lago | +0,3 vida/s fuera de pelea |
| desierto | Desierto | Criaturas en bloques de camino a distancia ≤ 1: −10 % vida máx.; el héroe −0,2 vida/s (mínimo 0) |
| ruinas | Ruinas | Cada 3 días aparece un ítem (nivel = vuelta) en la mochila |

**Especiales:**

| Id | Carta | Dónde | Efecto |
| --- | --- | --- | --- |
| tormenta | Tormenta | Sobre cualquier carta colocada | La destruye (y las criaturas de ese bloque) |
| hoguera2 | Hoguera del viajero | Bloque de camino libre a ≥ 6 bloques de la hoguera, medido a lo largo del bucle (el menor de los dos sentidos) | Cura 10 % al pasar (no cuenta vuelta) |

**Necrópolis:** Cementerio que toca un Altar oscuro → sus Esqueletos +25 % vida y daño.

## Guerrero: experiencia y rasgos

- XP por criatura (tabla). Nivel 2 a los 20 XP; cada nivel siguiente cuesta 15 más que el anterior
  (20, 35, 50…). Al subir: +5 vida máx. (y +5 vida actual).
- Al subir de nivel se ofrecen **3 rasgos distintos al azar** (PRNG) entre los no elegidos. Mientras hay
  elección pendiente, **`tick` no avanza** (la partida espera). Acción `{type:'trait', id}`.
- Si quedan menos de 3 rasgos, se ofrecen los que queden; si no queda ninguno, solo +5 vida.

| Id | Rasgo | Efecto |
| --- | --- | --- |
| giratorio | Golpe giratorio | Cada 4.º golpe del héroe daña a todas las criaturas de la pelea |
| piel | Piel de hierro | +2 armadura |
| sed | Sed de sangre | Recupera el 10 % del daño que hace |
| grito | Grito de guerra | Al empezar cada pelea, las criaturas hacen −20 % daño durante 4 s |
| furia | Furia | +30 % daño con vida < 40 % |
| contra | Contraataque | 15 % de devolver el golpe recibido (mismo daño, ignora armadura) |
| aliento | Segundo aliento | 1 vez por vuelta, al bajar del 20 % de vida, recupera el 30 % de vida máx. |
| carga | Carga | El primer golpe de cada pelea hace el doble |

## 3D e interfaz

- Camino de 2 casillas de ancho con bordes; losetas de 2×2 con modelos propios para las 19 cartas.
- Modelos low-poly nuevos: Lobo, Sapo, Bandido, Esqueleto arquero, Cultista. Flechas de la Torre que
  viajan; efecto de veneno (tinte verde + burbujas), curación (destellos), robo del bandido (aviso).
- Barra de XP y nivel en la barra superior. **Elección de rasgo**: panel con 3 tarjetas grandes
  (≥ 44 px), pausa la partida.
- Mano de hasta 8 cartas con scroll horizontal en móvil; casillas válidas resaltadas por bloque.
- La cámara sigue fija encuadrando todo el mapa (en móvil vertical, girada 90° como en el MVP).

## Criterios de aceptación

- Las 19 cartas, 7 criaturas, 5 combinaciones y 8 rasgos funcionan según estas tablas, con tests
  unitarios de la simulación (y determinismo con la misma semilla y acciones).
- Se juega en escritorio y móvil sin errores de consola; e2e: colocar una carta de cada tipo, subir de
  nivel y elegir rasgo, ver una Torre disparar.
