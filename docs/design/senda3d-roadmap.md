# Senda Eterna 3D — Hoja de ruta

Plan para llevar Senda Eterna 3D de **un bucle** a un juego completo:
- **9 bucles conectados**, con Guardianes en los caminos que los unen;
- un **héroe de 90 niveles** con 6 habilidades;
- **inventario con mascota**;
- una **base** con edificios y **11 recursos**.

Todo se hace en **pasos pequeños** que se revisan uno a uno. Contenido actual del juego:
`docs/design/senda3d-contenido.md`.

Todo el contenido sigue siendo **original**. Cuando se dice "como en Loop Hero" se toma la mecánica de
género (recursos que se convierten, criatura básica del camino, mochila que rota), nunca nombres, arte ni
valores concretos.

---

## 1. Cómo vamos a trabajar

**Un paso = una pieza pequeña que se puede ver y probar.** Cada paso sigue siempre el mismo ciclo:

1. **Ficha del paso** (`game-designer`, ½ página): qué hace, números, qué queda fuera y cómo se acepta. Si el
   paso tiene una **decisión abierta**, se te pregunta antes de escribir código.
2. **Implementación** (un solo agente, el de la zona): solo lee la ficha y los archivos que toca.
3. **Pruebas automáticas**: `npm test`, lint y, si hay pantalla, un e2e corto.
4. **Revisión** (`code-reviewer`) sobre el diff del paso, no sobre toda la rama.
5. **Tu revisión**: te abro el juego con lo que cambió y te digo exactamente qué mirar. **No se
   empieza el paso siguiente hasta que lo apruebes.**
6. Se actualiza `senda3d-contenido.md` si cambió algún número o regla.

**Reglas para ahorrar tokens:**

- Fichas cortas y un solo objetivo por paso. Nada de "y de paso…".
- Cada agente recibe solo la ficha y las rutas de los archivos, nunca el historial ni este documento
  completo.
- La simulación (`sim/`) y el dibujo (`render3d.js`, interfaz) van en **pasos separados**: la simulación se
  prueba sin navegador, lo que es más barato.
- Modelo barato para cambios mecánicos y modelo estándar para el 3D y la interfaz. El modelo más
  capaz solo se usa para revisar el final de cada fase.
- Un único documento de verdad para los números: `senda3d-contenido.md`.

**Reparto por agentes:**

| Agente          | Qué hace en esta hoja de ruta                                         |
| --------------- | --------------------------------------------------------------------- |
| `game-designer` | Fichas de paso, números y equilibrio, mantener `senda3d-contenido.md`  |
| `gameplay-dev`  | Simulación (`games/senda3d/sim/`) y lógica de pantallas               |
| `art-director`  | Modelos 3D, niebla, climas, mascotas, aspecto del mundo y de la base  |
| `backend-dev`   | Guardado en servidor y online (fase 14)                                |
| `qa-tester`     | e2e de cada paso y partidas manuales de fin de fase                    |
| `code-reviewer` | Revisión de cada paso y de cada fase                                   |

> Los agentes de equipo tienen permisos por zona **dentro del proyecto principal**. En el worktree
> aparte no podían escribir y tuvimos que usar `general`. Por eso el **paso 0.1** integra la rama en
> el proyecto principal antes de empezar.

---

## 2. Glosario

| Término                | Significado                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------- |
| **Mundo**              | El mapa grande que contiene los 9 bucles                                             |
| **Bucle** (loop)       | Un circuito como el actual, con su clima y su criatura básica                        |
| **Campamento**         | La hoguera de cada bucle: cura, cuenta vueltas y **deposita** los recursos llevados   |
| **Entrada / salida**   | Bloques del bucle donde llega el camino de enlace y desde donde sale                 |
| **Camino de enlace**   | Tramo que une la salida de un bucle con la entrada de otro                           |
| **Guardián**           | Jefe que vigila un camino de enlace; hay que vencerlo para pasar                     |
| **Clima**              | Tema de un bucle con cartas propias                                                  |
| **Cartas de clima**    | Solo se juegan en el bucle de su clima; son las únicas que no se comparten            |
| **Cartas compartidas** | Se juegan en cualquier bucle; se desbloquean con edificios de la base                |
| **Criatura básica**    | Criatura que aparece sola en el camino de cada bucle (distinta en cada uno)          |
| **Días**               | Tiempo total que el héroe lleva corriendo (global)                                   |
| **Vueltas**            | Se cuentan **por bucle**                                                             |
| **Expedición**         | Una salida del héroe desde la base hasta que muere o vuelve                          |
| **Base** (el mapa)     | Vista aparte: cuadrícula grande con el castillo en el centro donde se construyen edificios. Mientras estás en ella, el héroe y el bucle están en pausa |
| **Token de ítem**      | Moneda que se obtiene al descartar ítems; se gasta en la herrería                    |
| **Hechizo**            | Carta de un solo uso que va a la mano                                                |

---

## 3. Regla de rutas

- Desde la **salida** de un bucle se puede ir a **cualquier bucle desbloqueado con número mayor**:
  1→2, 1→3, 1→9…
- Desde el bucle más alto que se puede alcanzar, el camino **vuelve al bucle 1** y el orden empieza de
  nuevo. Así son válidos 1→2→1, 1→2→3, 1→3, 1→9, 1→2→…→9 o 1→3→5→6→7→8→9.
- Nunca se baja de número salvo para volver al principio del ciclo.
- Cada camino de enlace tiene un **Guardián**. Al vencerlo **por primera vez** se desbloquea el bucle
  de destino: se quita su niebla y se desbloquean sus **cartas de clima** y su **habilidad de clima**.
  Después, el Guardián reaparece más fuerte cada vez que se cruza (D3).
- El héroe tiene las habilidades de clima de **todos** los bucles desbloqueados.

---

## 4. Contenido nuevo que hay que incorporar

### 4.1 Héroe: niveles y habilidades

- **90 niveles** para llegar al máximo (D10).
- **Puntos de habilidad:** se gana uno con cada cierto número de niveles (ver D10).
- **Elegir dónde gastar el punto:** se muestran **3 habilidades al azar** y eliges 1, que sube un nivel.
- **Las 6 habilidades de cada personaje** van del **nivel 1 al 5**. En el nivel 90 el héroe tiene las 6 a nivel 5.
- Todas las clases de héroe tienen **6 habilidades propias** y **el mismo inventario**.
- **Tipos de habilidad:**
  - **2 pasivas**: siempre activas.
  - **2 pasivas con probabilidad**: cada golpe tiene una probabilidad de lanzarlas, con tiempo de recarga.
  - **2 activas** con tiempo de recarga: se lanzan a mano o se dejan en **automático**.
- Estas 6 habilidades **sustituyen** a los 8 rasgos actuales del Guerrero.

**Guerrero:**

| Habilidad        | Tipo                         | Efecto (los números, en la ficha del paso)                   |
| ---------------- | ---------------------------- | ------------------------------------------------------------ |
| Pisotón          | Pasiva con probabilidad + recarga | Golpe en área con posibilidad de **aturdir** a los enemigos del área |
| Corte vertical   | Pasiva con probabilidad + recarga | Golpea a **todos los enemigos** del área                 |
| Grito de guerra  | Activa con recarga (manual o automática) | Efecto de grito (por definir en la ficha)         |
| Golpe de escudo  | Activa con recarga (manual o automática) | Efecto de escudo (por definir en la ficha)        |
| Armadura extra   | Pasiva                       | + armadura por nivel                                          |
| Vida extra       | Pasiva                       | + vida máxima por nivel                                       |

### 4.2 Inventario, botín y cartas

- **Equipo (10 huecos):** casco, armadura, botas, guantes, arma, escudo, **dos anillos**, collar y **mascota**.
  El collar sustituye al amuleto actual.
- **Mochila de 20 casillas.**
  - Los ítems nuevos van llenando la mochila.
  - Al entrar el **ítem 21**, el **ítem 1 se descarta** y se convierte en un **token de ítem**.
  - Cambiar ítems **no detiene** al héroe: un clic selecciona y muestra las características, otro equipa.
- **Qué da derrotar criaturas o cumplir objetivos y acciones:**
  - **cartas de mapa** (losetas), que van **a la mano**;
  - **hechizos de un solo uso**, que van **a la mano**;
  - **cartas de ítem**, que van **al inventario**.

### 4.3 La base (vista del mapa)

- **Cuadrícula de 40 × 40** con el **castillo (2×2) en el centro** (D13). Las zonas y edificios se desbloquean al desbloquear mundos.
- **Formas de los edificios y piezas:** 1×1, 2×2, 3×1, 1×3, en **L** y en **T**.
- **Qué desbloquea la base:** al construir y mejorar, desbloquea **cartas** (compartidas entre mundos) y **habilidades**.
- **Pausa:** mientras estás en la base, **el héroe y el bucle están en pausa**.
- **Muerte:** si el héroe muere, se vuelve a la base (D4).
- **Iniciar expedición:** botón en la base que abre un **menú previo** (equipo, mascota, mazo…) antes de empezar el bucle.

**Edificios:**

| Edificio | Qué hace |
| --- | --- |
| **Castillo** (2×2, centro) | Mejorar las **habilidades del héroe** y las **del camino** (recolección de oro u otros efectos del bucle, por decidir). Tiene **pantalla propia**, donde se colocan los **objetos de la base** |
| **Torres** | Una en **cada esquina** de cada campamento; disparan a **1, 2 y 3 casilleros del camino** alrededor del campamento (alcance mejorable). Son las únicas torres por ahora (D14) |
| **Herrería** | Mejora el ítem seleccionado gastando **tokens de ítem** |
| **Granja** | Produce **comida** cada vez que se completa una vuelta en cualquier bucle |
| **Molino** | Mejora la producción de las granjas |
| **Carpintería** | Produce **madera** de forma pasiva y mejora su extracción en el bucle |
| **Mina** | Igual que la carpintería, con **piedra** |
| **Almacén** | Más espacio para los objetos de la base (comida, muebles, joyas) |
| **Cocina** | Fabrica **ítems de comida** para la expedición |
| **Dormitorios** | Recuperación más rápida durante el bucle y al completar cada vuelta |
| **Librería** | Desarrolla libros mágicos, cartas mágicas y **hechizos** de un solo uso |
| **Taller** | Desarrolla **cartas de taller** |
| **Liceo** | Recompensas según el número de enemigos derrotados |
| **Puesto de guardia** | Da **misiones** para el bucle (p. ej. "derrota 30 Esqueletos") |
| **Taberna** | Cambiar de héroe, desbloquear nuevos tipos de héroe y **guardar o reiniciar el progreso de cada uno** |
| **Tienda de mascotas** | Comprar y entrenar **hasta 3 mascotas**; se lleva **una** a la vez |
| **Templo** | Cura cada día y da otros poderes; tiene **pantalla propia**, como el castillo |
| **Estatua** | Más **oro** |
| **Fuente** | Más **recursos** |

### 4.4 Mascotas

Van en el hueco de mascota, acompañan al héroe y luchan con él o le dan apoyo. La lista podrá crecer más adelante.

| Mascota               | Papel                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| **Chancho de combate** | Tanque: va delante del héroe y los enemigos lo atacan **a él primero** |
| **Lobo de caza**      | Reparte el combate: los enemigos atacan al lobo o al héroe **con la misma prioridad** |
| **Hada**              | Los enemigos **no la atacan**; **cura** al héroe                       |
| **Dragón de bolsillo** | Los enemigos **no lo atacan**; **dispara desde detrás** del héroe     |

### 4.5 Recursos (11)

**Tipos:**
- experiencia;
- oro;
- piedra;
- comida (carne o trigo);
- madera;
- metal;
- cuero;
- colmillos;
- sombra;
- planta;
- tela.

**Cómo se consiguen:**
- derrotando enemigos;
- completando misiones;
- con ítems del castillo;
- con edificios;
- colocando losetas en los bucles.

**Al morir:** los recursos **llevados** se pierden y los **depositados** en un campamento están a salvo (D4).
**Conversión:** 10 → 1 (D5). Falta decidir cómo encaja con los 11 tipos (D11).

---

## 5. Fases y pasos

Cada paso indica: **objetivo**, **agente**, **cómo se acepta** y **qué revisas tú**.

### Fase 0 — Base sólida

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 0.1 | Integrar la rama `senda-eterna` en `salon-recreativo` y cerrar la revisión pendiente del mazo completo | devops + code-reviewer | Pruebas en verde en el proyecto principal | Que el juego sigue igual |
| 0.2 | Separar el estado de **un bucle** del estado de **la partida** (`run` → `world` con lista de bucles; de momento 1) | gameplay-dev | Mismas pruebas en verde; sin cambios visibles | Resumen técnico |
| 0.3 | Renombrar a **Dungeons Loop** (título, carpeta, documentos) (D15) | gameplay-dev | Pruebas en verde con la ruta nueva | El título |

### Fase 1 — El mundo de 9 bucles

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 1.0 | Retirar la carta Torre de vigía del mazo (D14) | gameplay-dev | Test: el mazo tiene 18 cartas | La mano |
| 1.1 | Generar el mundo: 9 bucles de **16 × 25 casilleros 2×2**, cada uno con **camino de 40 + campamento** (D13) | gameplay-dev | Test con semillas 1–100 | Vista plana de depuración |
| 1.2 | Enlaces de **3 casilleros** de campamento a campamento según la regla de rutas (sin Guardián) | gameplay-dev | Test de enlaces i→j y vuelta al 1 | La misma vista con caminos |
| 1.3 | Dibujo 3D: cámara fija en el bucle actual + vista general + viaje animado (D1) | art-director + gameplay-dev | Se ve el bucle 1 como hoy y se abre la vista general | El mapa grande |
| 1.4 | Niebla negra sobre los bucles bloqueados | art-director | Bucles 2–9 tapados | La niebla |
| 1.5 | Contadores: días globales y vueltas por bucle | gameplay-dev | Test y HUD | La barra superior |

### Fase 2 — Salir del bucle y el Guardián

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 2.1 | Marcar "Salir hacia…" y elegir destino (D2) | gameplay-dev | Test de la regla de rutas | Cómo se elige |
| 2.2 | Recorrer el camino de enlace hasta la entrada del otro bucle | gameplay-dev + art-director | El héroe viaja y entra | El viaje |
| 2.3 | Un Guardián genérico con modo de pelea distinto; reaparece más fuerte (D3) | gameplay-dev + art-director | Test: sin vencerlo no se pasa | La pelea del jefe |
| 2.4 | Desbloqueo: quitar la niebla al vencerlo por primera vez | gameplay-dev | Test y animación | El desbloqueo |
| 2.5 | 9 Guardianes propios | game-designer + art-director | Fichas y 9 modelos | Cada jefe |

### Fase 3 — Héroe: 90 niveles y 6 habilidades

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 3.1 | Ficha del Guerrero: curva de experiencia a 90 niveles y números de las 6 habilidades por nivel (D10) | game-designer | Ficha aprobada | Tabla de niveles y habilidades |
| 3.2 | Niveles 1–90 y un punto cada 3 niveles con oferta de 3 (sustituye a los rasgos) | gameplay-dev | Test de la curva y de la oferta | El panel de subida de nivel |
| 3.3 | Las 2 pasivas y las 2 pasivas con probabilidad (incluido el aturdimiento) | gameplay-dev | Test de cada efecto | Peleas con Pisotón y Corte vertical |
| 3.4 | Las 2 activas con recarga, botón manual y modo automático | gameplay-dev | Test y e2e | Los botones de habilidad |
| 3.5 | Efectos visuales de las 6 habilidades | art-director | Se ven y se distinguen | Las animaciones |

### Fase 4 — Inventario, botín y cartas

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 4.1 | 10 huecos (dos anillos, collar y mascota vacía) y mochila de 20 (D12) | gameplay-dev | Test | El inventario |
| 4.2 | Mochila que rota: el ítem 21 descarta el 1 y lo convierte en **token de ítem** | gameplay-dev + art-director | Test y animación | La mochila en marcha |
| 4.3 | Inventario siempre visible y **equipar sin pausar** | gameplay-dev | e2e: equipar mientras el juego avanza; usable en móvil | Equipar corriendo |
| 4.4 | Botín por tipo: cartas de mapa y **hechizos** a la mano, **cartas de ítem** al inventario | gameplay-dev | Test del reparto | La mano y el inventario |
| 4.5 | Primeros 3 hechizos de un solo uso | game-designer + gameplay-dev | Ficha + test | Lanzar un hechizo |
| 4.6 | Al morir: conserva el equipo y pierde la mochila (D8) | gameplay-dev | Test | Morir y volver |

### Fase 5 — Climas y criaturas básicas

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 5.1 | Ficha de los 9 climas (D7): criatura básica, 2–4 cartas de clima y habilidad de clima | game-designer | Ficha aprobada | La lista |
| 5.2 | Criatura básica por bucle (sustituye a las Arañas salvajes) | gameplay-dev | Test | Las criaturas |
| 5.3 | Cartas de clima solo jugables en su bucle | gameplay-dev | Test de rechazo fuera de su bucle | La mano al cambiar de bucle |
| 5.4 | Habilidades de clima acumuladas de los bucles desbloqueados | gameplay-dev | Test | Estadísticas del héroe |
| 5.5 | Aspecto de cada clima | art-director | Los 9 se distinguen | El mundo |

### Fase 6 — Recursos

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 6.1 | Ficha de los 11 recursos: fuentes (enemigos, losetas, misiones, edificios, castillo) y relación con los bucles (D11) | game-designer | Ficha aprobada | La tabla |
| 6.2 | Ganar recursos **llevados** y **depositarlos** en el campamento; perder los llevados al morir (D4) | gameplay-dev | Test y HUD | El depósito |
| 6.3 | Conversión 10 → 1 (D5, D11) | gameplay-dev | Test | El botón |

### Fase 7 — Reiniciar un bucle

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 7.1 | Quitar todas las losetas del bucle salvo campamento, entrada y salida, junto con sus criaturas (D6, D9) | gameplay-dev | Test: el resto del mundo no cambia | Confirmación y resultado |

### Fase 8 — La base: estructura

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 8.1 | Ficha de la base: coste y forma de cada edificio, qué desbloquea cada uno | game-designer | Ficha aprobada | El plano |
| 8.2 | Vista 3D de la base: cuadrícula de 40 × 40 con el castillo 2×2 en el centro (D13) | art-director + gameplay-dev | Se abre y se cierra | El aspecto |
| 8.3 | Flujo base ↔ expedición: pausa en la base, botón "Iniciar expedición" con menú previo, vuelta al morir | gameplay-dev | e2e del ciclo completo | Ir y volver |
| 8.4 | Colocar edificios con formas 1×1, 2×2, 3×1, 1×3, L y T (girar y validar) | gameplay-dev | Test de formas y solapes | Construir |
| 8.5 | Guardar el progreso (mundo, base, recursos, héroe) en el navegador | gameplay-dev | Recargar conserva todo | Recargar y seguir |

### Fase 9 — Edificios (por grupos pequeños)

| Paso | Edificios | Agente | Tú revisas |
| --- | --- | --- | --- |
| 9.1 | Producción: granja, molino, carpintería, mina | gameplay-dev | Recursos que llegan solos |
| 9.2 | Estatua, fuente y almacén | gameplay-dev | Bonificaciones y espacio |
| 9.3 | Herrería: mejorar el ítem seleccionado con tokens | gameplay-dev | Mejorar un ítem |
| 9.4 | Cocina y dormitorios | gameplay-dev | Comida para la expedición y recuperación |
| 9.5 | Torres en las 4 esquinas de cada campamento: alcance 1 → 2 → 3 casilleros del camino (D14) | gameplay-dev + art-director | Torres disparando en el bucle |
| 9.6 | Librería y taller: nuevas cartas y hechizos | game-designer + gameplay-dev | Cartas desbloqueadas |
| 9.7 | Puesto de guardia (misiones) y liceo (recompensas por enemigos) | gameplay-dev | Cumplir una misión |
| 9.8 | Taberna: cambiar de héroe, guardar o reiniciar cada uno | gameplay-dev | Cambiar de héroe |

### Fase 10 — Castillo y templo (pantallas propias)

| Paso | Objetivo | Agente | Tú revisas |
| --- | --- | --- | --- |
| 10.1 | Pantalla del castillo: mejorar habilidades del héroe y del camino; colocar objetos de la base | gameplay-dev + art-director | El castillo |
| 10.2 | Pantalla del templo: curación diaria y poderes | gameplay-dev + art-director | El templo |

### Fase 11 — Mascotas

| Paso | Objetivo | Agente | Tú revisas |
| --- | --- | --- | --- |
| 11.1 | Ficha de las 4 mascotas y su entrenamiento | game-designer | Números |
| 11.2 | Prioridad de ataque de los enemigos (tanque, reparto, intocable) en la simulación | gameplay-dev | Peleas con mascota |
| 11.3 | Tienda de mascotas: comprar, entrenar (hasta 3) y llevar una | gameplay-dev | La tienda |
| 11.4 | Modelos y animaciones de las 4 mascotas | art-director | Cómo se ven |

### Fase 12 — Pulido y salón

Equilibrio general · rendimiento en móvil real · máquina de Senda Eterna 3D en el salón.

### Fase 13 — Después (sin detallar todavía)

Más clases de héroe (todas con 6 habilidades y el mismo inventario) · botín según los héroes presentes ·
multijugador de 1 a 4 · guardado y partidas online en el servidor.

---

## 6. Decisiones

### Respondidas (2026-12-07)

| Id | Paso | Decisión |
| --- | --- | --- |
| D1 | 1.3 | Cámara **fija sobre el bucle actual**, botón de **vista general fija** del mundo y **viaje animado** al cambiar de bucle |
| D2 | 2.1 | Se sale **cuando el jugador lo marca** ("Salir hacia…" + destino), al pasar por la salida; sin requisito de vueltas |
| D3 | 2.3 | El Guardián **reaparece más fuerte** cada vez, con buen botín |
| D4 | 6.2 | Al morir, el héroe **vuelve a la base** y **pierde los recursos que no depositó**; deposita al pasar por cualquier campamento |
| D5 | 6.3 | Conversión **10 → 1** al bucle siguiente |
| D6 | 7.1 | Reiniciar quita **todas las losetas** del bucle salvo **campamento, entrada y salida** |
| D7 | 5.1 | Climas: 1 Pradera, 2 Bosque, 3 Pantano, 4 Desierto, 5 Montaña, 6 Nieve, 7 Volcán, 8 Costa, 9 Abismo |
| D8 | 4.6 | Al morir **conserva el equipo** y **pierde la mochila** |
| D9 | 7.1 | Al reiniciar desaparecen las criaturas **de las losetas quitadas**; las básicas del camino se quedan |

### Respondidas (2026-12-07, segunda ronda)

| Id | Paso | Decisión |
| --- | --- | --- |
| D10 | 3.1 | **Un punto de habilidad cada 3 niveles** y el **nivel máximo sube a 90**: 30 puntos = 6 habilidades a nivel 5 |
| D11 | 6.1 | **Cada clima da más de ciertos recursos** (p. ej. Bosque → madera, Montaña → piedra). La conversión **10 → 1** sube un recurso básico a uno más raro (p. ej. 10 piedra → 1 metal) |
| D12 | 4.1 | **Dos huecos de anillo**: el equipo tiene **10 huecos** |
| D13 | 1.1 / 8.1 | **Medidas** (un casillero = **bloque de 2×2**, todo es 2×2 por ahora): el **mapa de cada bucle** mide **16 × 25 casilleros**; el **camino** tiene **40 casilleros + el del campamento**; el **enlace** al bucle siguiente son **3 casilleros** que llegan a su campamento, y así se encadenan del 1 al 9. La **base** es una cuadrícula de **40 × 40** con el **castillo de 2×2** en el centro |
| D14 | 9.5 | Por ahora **solo existen las torres del campamento**: una en **cada esquina del campamento**, disparan a **1, 2 y 3 casilleros del camino** a su alrededor (alcance mejorable). **Se retira la carta Torre de vigía** del mazo |
| D15 | 0.3 | El juego pasa a llamarse **Dungeons Loop** |

**Cambios que esto provoca en el plan:**

- §4.1: el héroe llega al **nivel 90** (no 60); un punto cada 3 niveles; oferta de 3 habilidades al
  gastar el punto.
- §4.2: equipo de **10 huecos** (casco, armadura, botas, guantes, arma, escudo, anillo 1, anillo 2,
  collar, mascota).
- §4.3: el castillo ocupa **2×2** (no 4×4) en una base de **40 × 40**.
- Fase 1: los bucles se generan con las medidas de D13. Los enlaces van de **campamento a campamento**.
- Nuevo **paso 0.3**: renombrar a **Dungeons Loop** (título, máquina, documentos; la carpeta
  `games/senda3d/` se renombra en ese paso).
- Nuevo **paso 1.0**: retirar la carta Torre de vigía (las torres vuelven en el paso 9.5 como torres de
  campamento).

---

## 7. Hitos de revisión contigo

- **Fin de fase 2:** mundo con 9 bucles, niebla, Guardián y desbloqueo del bucle 2.
- **Fin de fase 4:** Guerrero con 90 niveles y 6 habilidades; inventario de 10 huecos, mochila de 20, tokens y hechizos.
- **Fin de fase 7:** climas, recursos con depósito y conversión, reinicio de bucles.
- **Fin de fase 9:** base con edificios funcionando y progreso guardado.
- **Fin de fase 11:** castillo, templo y mascotas.
