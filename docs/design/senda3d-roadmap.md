# Senda Eterna 3D — Hoja de ruta

Plan para llevar Senda Eterna 3D de **un bucle** a **un mundo de 9 bucles conectados**, en **pasos
pequeños** que se revisan uno a uno. Contenido actual del juego: `docs/design/senda3d-contenido.md`.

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

| Agente          | Qué hace en esta hoja de ruta                                       |
| --------------- | ------------------------------------------------------------------- |
| `game-designer` | Fichas de paso, números y equilibrio, mantener `senda3d-contenido.md` |
| `gameplay-dev`  | Simulación (`games/senda3d/sim/`) y lógica de pantallas             |
| `art-director`  | Modelos 3D, niebla, climas, aspecto del mapa del mundo y de la ciudad |
| `backend-dev`   | Guardado en servidor y online (fase 9)                               |
| `qa-tester`     | e2e de cada paso y partidas manuales de fin de fase                  |
| `code-reviewer` | Revisión de cada paso y de cada fase                                 |

> Los agentes de equipo tienen permisos por zona **dentro del proyecto principal**. En el worktree
> aparte no podían escribir y tuvimos que usar `general`. Por eso el **paso 0.1** integra la rama en
> el proyecto principal antes de empezar.

---

## 2. Glosario

| Término                   | Significado                                                                     |
| ------------------------- | ------------------------------------------------------------------------------- |
| **Mundo**                 | El mapa grande que contiene los 9 bucles                                         |
| **Bucle** (loop)          | Un circuito como el actual, con su clima, su criatura básica y sus recursos      |
| **Campamento**            | La hoguera de cada bucle (curación y contador de vueltas)                        |
| **Entrada / salida**      | Bloques del bucle donde llega el camino de enlace y desde donde sale             |
| **Camino de enlace**      | Tramo que une la salida de un bucle con la entrada de otro                       |
| **Guardián**              | Jefe que vigila un camino de enlace; hay que vencerlo para pasar                 |
| **Clima**                 | Tema de un bucle (p. ej. bosque, desierto, nieve…) con cartas propias            |
| **Cartas de clima**       | Solo se juegan en el bucle de su clima                                           |
| **Cartas compartidas**    | Se juegan en cualquier bucle; se desbloquean con edificios de la ciudad          |
| **Criatura básica**       | Criatura que aparece sola en el camino de cada bucle (distinta en cada uno)      |
| **Días**                  | Tiempo total que el héroe lleva corriendo (global)                               |
| **Vueltas**               | Se cuentan **por bucle**                                                         |
| **Ciudad**                | Vista aparte, un mapa grande donde se construyen edificios                       |

---

## 3. Regla de rutas

- Desde la **salida** de un bucle se puede ir a **cualquier bucle desbloqueado con número mayor**:
  1→2, 1→3, 1→9…
- Desde el bucle más alto que se puede alcanzar, el camino **vuelve al bucle 1** y el orden empieza de
  nuevo. Así son válidos 1→2→1, 1→2→3, 1→3, 1→9, 1→2→…→9 o 1→3→5→6→7→8→9.
- Nunca se baja de número salvo para volver al principio del ciclo.
- Cada camino de enlace tiene un **Guardián**. Al vencerlo **por primera vez** se desbloquea el bucle
  de destino, que deja de estar bajo la niebla. Las siguientes veces el Guardián vuelve a aparecer
  (*decisión abierta D3*).

---

## 4. Fases y pasos

Cada paso indica: **objetivo**, **zona/agente**, **cómo se acepta** y **qué revisas tú**.

### Fase 0 — Base sólida

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 0.1 | Integrar la rama `senda-eterna` en `salon-recreativo` y cerrar la revisión pendiente del mazo completo | devops + code-reviewer | Pruebas en verde en el proyecto principal; hallazgos de la revisión resueltos o anotados | Que el juego actual sigue igual |
| 0.2 | Separar el estado de **un bucle** del estado de **la partida** en la simulación (`run` → `world` con una lista de bucles; de momento solo 1) | gameplay-dev | Mismas pruebas en verde y el mismo juego; sin cambios visibles | Nada visible: solo un resumen técnico |

### Fase 1 — El mundo grande y sus bucles

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 1.1 | **Generar el mundo**: 9 bucles colocados en un mapa grande sin solaparse, cada uno con campamento, entrada y salida | gameplay-dev | Test: 9 bucles válidos con semillas 1–100; entrada y salida en el borde del bucle | Una imagen del mundo generado (vista plana de depuración) |
| 1.2 | **Caminos de enlace** entre bucles según la regla de rutas (sin Guardián todavía) | gameplay-dev | Test: existen los enlaces i→j (j > i) y el de vuelta al 1; no cruzan bucles | La misma vista con los caminos |
| 1.3 | **Dibujo 3D del mundo**: cámara del bucle actual + vista general del mundo (*D1*) | art-director + gameplay-dev | Se ve el bucle 1 como hoy y se puede abrir la vista general | Cómo se ve el mapa grande |
| 1.4 | **Niebla**: los bucles bloqueados quedan tapados por una niebla negra | art-director | Los bucles 2–9 no se ven; el 1 sí | La niebla |
| 1.5 | **Contadores**: días globales y vueltas por bucle en la interfaz | gameplay-dev | Test y HUD con ambos contadores | La barra superior |

### Fase 2 — Salir del bucle y el Guardián

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 2.1 | **Elegir la salida**: el jugador decide cuándo salir y a qué bucle ir (*D2*) | gameplay-dev | Test de la regla de rutas; botón o acción "Salir hacia…" | Cómo se elige el destino |
| 2.2 | **Recorrer el camino de enlace** y llegar a la entrada del otro bucle | gameplay-dev + render | El héroe corre por el enlace y entra en el bucle de destino | Que el viaje se ve bien |
| 2.3 | **Un Guardián genérico** en el enlace, con su modo de pelea distinto (*D3*) | gameplay-dev + art-director | Test: sin vencerlo no se pasa; al morir el héroe, se aplica *D4* | La pelea del jefe |
| 2.4 | **Desbloqueo**: vencer al Guardián por primera vez quita la niebla del bucle de destino | gameplay-dev | Test y animación de la niebla que se retira | El momento del desbloqueo |
| 2.5 | **9 Guardianes** propios (uno por enlace de llegada), con números y modelos | game-designer + art-director | Fichas con números y 9 modelos | Cada jefe |

### Fase 3 — Climas y criaturas básicas

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 3.1 | **Ficha de los 9 climas**: nombre, aspecto, criatura básica, 2–4 cartas de clima y la habilidad que da al héroe | game-designer | Ficha aprobada por ti | La lista completa de climas |
| 3.2 | **Criatura básica por bucle**: aparece sola en el camino (sustituye a las Arañas salvajes) | gameplay-dev | Test de aparición por bucle | Las criaturas de cada clima |
| 3.3 | **Cartas de clima**: solo se pueden jugar en su bucle | gameplay-dev | Test: una carta de clima se rechaza fuera de su bucle | La mano al cambiar de bucle |
| 3.4 | **Habilidades de clima**: el héroe tiene las de todos los bucles desbloqueados | gameplay-dev | Test: desbloquear un bucle suma su habilidad | Las estadísticas del héroe |
| 3.5 | **Aspecto de cada clima** (suelo, decoración, luz) | art-director | Los 9 bucles se distinguen a simple vista | El mundo completo |

### Fase 4 — Recursos

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 4.1 | **Ficha de recursos**: un recurso por bucle y cómo se obtiene (criaturas, losetas, vueltas…) | game-designer | Ficha aprobada | La tabla de recursos |
| 4.2 | **Ganar recursos** en cada bucle y verlos en la interfaz | gameplay-dev | Test y contador en el HUD | Cómo se ganan |
| 4.3 | **Conversión**: 10 recursos de un bucle se convierten en recursos del siguiente (*D5*) | gameplay-dev | Test de la conversión | El botón y el resultado |

### Fase 5 — Reiniciar un bucle

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 5.1 | **Reiniciar** un bucle: se quitan sus cartas colocadas, sus criaturas y sus vueltas, y empieza desde 0 (*D6*) | gameplay-dev | Test: el bucle queda como recién creado y el resto del mundo no cambia | Confirmación y resultado |

### Fase 6 — Inventario sin pausa

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 6.1 | **Mochila que rota**: los ítems nuevos entran por un lado y los más viejos salen por el otro, a la vista | gameplay-dev + art-director | Test y animación | La mochila en marcha |
| 6.2 | **Inventario siempre visible** y **equipar sin pausar**: un clic selecciona y muestra las características, otro equipa; el héroe sigue corriendo | gameplay-dev | e2e: equipar mientras `tick` avanza; móvil usable | Equipar en plena carrera |

### Fase 7 — La ciudad

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 7.1 | **Ficha de la ciudad**: edificios, coste en recursos, qué carta compartida desbloquea cada uno | game-designer | Ficha aprobada | La lista de edificios |
| 7.2 | **Vista de la ciudad**: mapa grande en 3D que se amplía al desbloquear mundos | art-director + gameplay-dev | Se abre y se cierra; muestra las zonas bloqueadas | El aspecto |
| 7.3 | **Construir edificios** con recursos | gameplay-dev | Test: coste, construcción y guardado | Construir uno |
| 7.4 | **Desbloquear cartas compartidas** con los edificios | gameplay-dev | Test: una carta aparece en el mazo al construir su edificio | El mazo antes y después |
| 7.5 | **Guardar el progreso** (mundo, ciudad, recursos) en el navegador | gameplay-dev | Recargar la página conserva todo | Recargar y seguir |

### Fase 8 — Pulido y salón

| Paso | Objetivo | Agente | Se acepta cuando | Tú revisas |
| --- | --- | --- | --- | --- |
| 8.1 | Equilibrio con los puntos abiertos de `senda3d-contenido.md` §11 | game-designer | Ficha de cambios aprobada y aplicada | Una partida larga |
| 8.2 | Rendimiento en móvil real (decoración, sombras, triángulos) | art-director + qa-tester | Fluido en un móvil medio | Probarlo en tu móvil |
| 8.3 | Máquina de Senda Eterna 3D en el salón | gameplay-dev + art-director | Pruebas del portal en verde | El salón |

### Fase 9 — Después (no se planifica en detalle todavía)

Lobby (equipar y mazo antes de salir) · 4 clases de héroe con ítems propios · botín según los héroes
presentes · multijugador de 1 a 4 · guardado y partidas online en el servidor.

---

## 5. Decisiones (respondidas por el usuario el 2026-12-07)

| Id | Paso | Pregunta | Decisión |
| --- | --- | --- | --- |
| D1 | 1.3 | Cámara del mundo | **Fija sobre el bucle actual**, con un botón para una **vista general fija** del mundo y un **viaje animado** de la cámara al cambiar de bucle |
| D2 | 2.1 | Cuándo se sale de un bucle | **Cuando el jugador lo marca**: elige "Salir hacia…" y el destino; el héroe sale la próxima vez que pasa por la salida. Sin requisito de vueltas |
| D3 | 2.3 | El Guardián tras vencerlo | **Reaparece más fuerte** cada vez que se cruza el enlace, con buen botín |
| D4 | 2.3 / 4.2 | Muerte del héroe | **Vuelve al mapa** y **pierde los recursos que no pudo depositar**. El héroe **deposita** los recursos que lleva **cada vez que pasa por un campamento**. Hasta que exista la ciudad (fase 7), "el mapa" es la vista general del mundo |
| D5 | 4.3 | Conversión de recursos | **10 del bucle *n* → 1 del bucle *n+1*** |
| D6 | 5.1 | Reiniciar un bucle | Se quitan **todas las losetas colocadas en ese bucle**, salvo el **campamento**, la **entrada** y la **salida** |
| D7 | 3.1 | Los 9 climas | 1 Pradera, 2 Bosque, 3 Pantano, 4 Desierto, 5 Montaña, 6 Nieve, 7 Volcán, 8 Costa, 9 Abismo |

**Consecuencia de D4 en la fase 4:** los recursos tienen dos estados, **llevados** (los gana el héroe y
se pierden si muere) y **depositados** (seguros). El paso 4.2 incluye el depósito al pasar por un
campamento y el HUD muestra ambos.

| Id | Paso | Pregunta | Decisión |
| --- | --- | --- | --- |
| D8 | 4.1 | Objetos al morir | **Conserva el equipo** puesto (8 huecos) y **pierde la mochila** |
| D9 | 5.1 | Criaturas al reiniciar un bucle | **Desaparecen las que estaban sobre las losetas quitadas**; las criaturas básicas del camino se quedan |

---

## 6. Hitos de revisión contigo

- **Fin de fase 1:** ves el mundo con 9 bucles, la niebla y los contadores (aún se juega solo en el 1).
- **Fin de fase 2:** cruzas un enlace, vences al Guardián y desbloqueas el bucle 2.
- **Fin de fase 3:** cada bucle tiene su clima, su criatura y sus cartas.
- **Fin de fase 5:** recursos con conversión y reinicio de bucles.
- **Fin de fase 7:** la ciudad desbloquea cartas compartidas y el progreso se guarda.
