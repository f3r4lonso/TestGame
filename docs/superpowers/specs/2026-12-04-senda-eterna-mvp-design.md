# Senda Eterna: MVP

> Nombre de trabajo. Juego **propio** del género "roguelite de bucle" (inspirado en mecánicas tipo Loop Hero),
> con criaturas, héroes, cartas, arte e historia originales. No se copia nombre, personajes, cartas concretas,
> arte, música ni historia de ningún juego existente.

## 1. Intención

Un roguelite donde el héroe recorre solo un camino en bucle y pelea en automático, mientras el jugador decide
qué losetas colocar y qué equipo usar. Queremos mejorar el género con **más criaturas, habilidades activas,
varios héroes con mecánicas propias y multijugador**, y que se juegue dentro del salón recreativo del portal
(escritorio y móvil, sin errores de consola).

**El MVP** sirve para responder una sola pregunta: *¿el núcleo engancha?* Todo lo que no ayude a responderla
queda fuera.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos del MVP**

- Una expedición completa jugable en solitario: bucle, losetas, combate automático, equipo, jefe, retirada.
- 2 héroes con mecánicas distintas y 1 habilidad activa cada uno.
- Simulación determinista (misma semilla + mismas acciones = mismo resultado), lista para que el servidor la
  arbitre más adelante.
- Ranking asíncrono con semilla diaria (multijugador fase 1).
- Arte provisional con las medidas definitivas (ver §7).

**No objetivos (después del MVP)**

- Campamento/base entre expediciones y desbloqueos persistentes.
- Cooperativo en tiempo real y versus (fase 2, ver §8).
- Más de un bioma, más de un jefe, más de 2 héroes.
- Arte final completo, música, historia.

**Anti-objetivos (sería un fracaso aunque funcione)**

- Que sea una copia reconocible de Loop Hero (nombres, cartas, Lich, pixel art parecido).
- Que el jugador no tenga nada que hacer: si la partida se juega sola, falla el MVP.
- Que el cliente decida resultados que cuentan para el ranking.

## 3. Bucle de juego

```
Elegir héroe → Expedición (vueltas al bucle) → Jefe → Victoria / Retirada / Muerte → Puntuación
```

### 3.1 El camino

- Cuadrícula de **21 × 12** casillas; el camino es un bucle generado con la semilla (~36–44 casillas).
- La casilla de inicio es la **hoguera**: al pasar, el héroe recupera un 20 % de vida y empieza una vuelta nueva.
- El héroe avanza solo, 1 casilla cada 0,5 s a velocidad normal. Velocidades: pausa, ×1, ×2.
- **La pausa es libre en solitario**: se puede colocar losetas y cambiar equipo en pausa.
- **Arranque**: la expedición empieza con una mano inicial (Nido de Polillas, Charca Turbia, Osario Hueco y
  Huerto Salvaje, en ese orden) y con **2 Polillas de Ceniza** en casillas del camino elegidas con el PRNG
  (nunca la hoguera ni la casilla siguiente; máx. 3 por casilla). Así toda partida recibe cartas y pelea.

### 3.2 Tiempo y escalado

- Cada **vuelta** sube el nivel de los enemigos: `vida y daño × (1 + 0,12 × vuelta)`.
- Cada día (cada 24 casillas recorridas) las losetas que generan enemigos lanzan su tirada de aparición.
- **Contador del jefe**: cada loseta colocada suma 1. Al llegar a **40**, el jefe aparece en la hoguera.
  Más losetas = más fuerza y botín, pero el jefe llega antes.
- **Polilla salvaje**: además, al empezar cada día hay un 60 % de que aparezca 1 Polilla de Ceniza en una
  casilla aleatoria del camino que no sea la hoguera ni la del héroe (si está llena —3 enemigos—, no aparece).
  Puede ser élite como cualquier aparición. Garantiza combates aunque el jugador no coloque generadores.

### 3.3 Cartas y losetas

Los enemigos derrotados sueltan cartas (mano máxima: 8; si se llena, la más vieja se convierte en
recursos). Tres tipos:

| Tipo        | Dónde se coloca              | Qué hace                                         |
| ----------- | ---------------------------- | ------------------------------------------------ |
| Camino      | Sobre una casilla del camino | Genera enemigos; da más botín                    |
| Paisaje     | Junto al camino              | Ventajas para el héroe o sinergias con vecinas   |
| Especial    | Reglas propias               | Efectos únicos (transformar, destruir, potenciar) |

**Mazo del MVP: 10 cartas originales**

| Carta               | Tipo     | Efecto                                                                      |
| ------------------- | -------- | --------------------------------------------------------------------------- |
| Nido de Polillas    | Camino   | Cada día, 40 %: aparece 1 Polilla de Ceniza                                 |
| Charca Turbia       | Camino   | Cada día, 30 %: aparece 1 Sapo Bilioso                                      |
| Osario Hueco        | Camino   | Cada 3 días: aparece 1 Esqueleto Errante                                    |
| Torre Rota          | Paisaje  | +1 armadura al héroe; las Polillas adyacentes al camino no aparecen          |
| Huerto Salvaje      | Paisaje  | +2 vida máx. por loseta; si toca agua, +4                                   |
| Lago Quieto         | Paisaje  | +1 % regeneración por vuelta; potencia Huerto y Charca                      |
| Faro de Ámbar       | Paisaje  | Enemigos en 1 casilla de distancia tienen −10 % daño                        |
| Campana de Alarma   | Especial | Todos los enemigos a 2 casillas se juntan en la siguiente pelea (+botín ×2) |
| Hoguera Menor       | Especial | Segunda hoguera: cura 10 %, no cuenta como vuelta                          |
| Olvido              | Especial | Destruye una loseta (no resta al contador del jefe)                          |

**Sinergia de ejemplo** (el MVP debe tener al menos 3): Huerto + Lago adyacentes → el Huerto da el doble.
3 Torres Rotas en línea → "Muralla": +3 armadura extra.

### 3.4 Combate

- Automático, por turnos simulados en tiempo: cada luchador ataca según su **velocidad** (ataques/s).
- Estadísticas: vida, daño, velocidad, armadura (resta daño plano), evasión (%), vampirismo (%).
- Peleas de hasta 5 enemigos a la vez (enemigos de la casilla + adyacentes al camino).
- Se muestra en una ventana superpuesta pequeña; con ×2 se resuelve más rápido.

### 3.5 Criaturas del MVP (5 + jefe)

| Criatura          | Rol                         | Rasgo                                          |
| ----------------- | --------------------------- | ---------------------------------------------- |
| Polilla de Ceniza | Débil y rápida              | Evasión 20 %                                   |
| Sapo Bilioso      | Tanque lento                | Al morir, envenena al héroe 3 s                |
| Esqueleto Errante | Daño medio                  | Revive una vez con 30 % de vida                |
| Lobo de Brea      | Aparece en Huerto (noche)   | Ataca primero                                  |
| Espectro de Faro  | Lo genera el Faro tras 5 días | Ignora armadura                              |
| **El Cosechador** | Jefe                        | Fase 2 al 50 %: invoca 2 Esqueletos            |

Modificador **élite** (5 % por aparición, sube con las vueltas): +50 % vida, suelta carta rara.

### 3.6 Héroes del MVP

| Héroe          | Mecánica propia                                                                       | Habilidad activa (recarga)                                   |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **Guardiana**  | Acumula **Firmeza** al recibir golpes (máx. 10); cada carga = +1 armadura             | *Contragolpe* (20 s): gasta Firmeza, devuelve daño × cargas  |
| **Invocador**  | Cada 3 enemigos derrotados levanta un **Espíritu** aliado (máx. 3) que pelea con él   | *Ofrenda* (25 s): sacrifica Espíritus, cura 15 % por cada uno |

La habilidad activa es la gran novedad frente al género: se pulsa durante el combate (o en pausa) y da al
jugador algo que hacer en las peleas.

### 3.7 Equipo

- 4 huecos: arma, armadura, escudo/foco, anillo.
- Los enemigos sueltan objetos con nivel = vuelta actual y 1–3 propiedades aleatorias.
- Inventario de 12; si se llena, el objeto más viejo se convierte en recursos.
- Comparación clara: flechas verdes/rojas por estadística al pasar por encima (o al tocar en móvil).

### 3.8 Fin de la expedición

| Final                      | Recursos que conserva |
| -------------------------- | --------------------- |
| Derrota al jefe            | 100 % + bonificación  |
| Retirada en la hoguera     | 100 %                 |
| Retirada fuera de hoguera  | 60 %                  |
| Muerte                     | 30 %                  |

En el MVP los recursos solo cuentan para la **puntuación** (el campamento llega después).
Puntuación = recursos conservados + 500 si derrota al jefe + 10 × vuelta alcanzada.

## 4. Multijugador

**Fase 1 (MVP): asíncrono.** *(Decisión provisional de game-lead: falta la confirmación del usuario.)*

- **Expedición diaria**: misma semilla para todo el mundo cada día (UTC).
- **Ranking diario** por héroe. Para entrar en el ranking, el cliente envía la **semilla + registro de
  acciones** (colocar loseta, equipar, habilidad, velocidad no importa); el servidor **vuelve a simular la
  partida** y calcula la puntuación él mismo. Así no se puede hacer trampa enviando una puntuación falsa.
- Fuera del ranking, el modo libre con semilla aleatoria se juega sin servidor.

**Fase 2 (después del MVP):** cooperativo en tiempo real de 2–4 héroes en el mismo bucle o versus de
bucles paralelos, como servicio aparte con WebSocket (mismo esquema que Element TD). La simulación
determinista del MVP es lo que hace posible esta fase sin reescribir el juego.
Problema conocido: en tiempo real nadie puede pausar solo. Opciones: pausa por votación o velocidad base
más lenta.

## 5. Arquitectura

- Carpeta: `games/senda/` → `index.html`, `game.js` (interfaz, canvas, entrada), `sim/` (simulación).
- **`sim/` es JS puro sin DOM**: semilla (PRNG propio, p. ej. mulberry32), estado, `step(estado, acción)`.
  El mismo módulo lo importan el navegador y el servidor.
- **Paso de tiempo fijo** (ticks de 100 ms) para que la simulación sea determinista; la velocidad de la
  interfaz solo cambia cuántos ticks se ejecutan por fotograma.
- Servidor: rutas nuevas en `server/` (p. ej. `server/senda.mjs`) montadas en el servidor actual:
  - `GET /api/senda/daily` → semilla del día.
  - `POST /api/senda/runs` → `{ seed, hero, actions[] }`; vuelve a simular, guarda en SQLite y responde la puntuación.
  - `GET /api/senda/ranking?day=&hero=` → top 50.
  - Límite de tamaño del registro de acciones (el `body()` actual corta en 4 KB: habrá que ampliarlo solo
    para esta ruta, p. ej. 64 KB) y de tiempo de simulación.
- Integración en el salón: entrada en `games/portal/catalog.js` (categoría `arcade`, `players: '1'`,
  `external: false`). Récord local con `window.Scores`.
- Móvil: arrastrar o tocar carta → tocar casilla; botones grandes de pausa/velocidad/habilidad.
- Sin dependencias nuevas.

## 6. Interfaz (boceto)

```
┌──────────────────────────────────────────┬──────────────┐
│ Vuelta 4 · Día 11 · Jefe ████████░░ 31/40 │  EQUIPO      │
│                                          │  [arma][arm] │
│      ·  ·  ▓▓▓▓▓▓▓▓▓▓▓  ·  ·              │  [escu][anil]│
│      ·  ▓▓        ♣  ▓▓  ·                │  Vida 84/120 │
│      ·  ▓▓  ♣ ≈   ♜  ▓▓                   │  Daño 9  Arm 3│
│      ·  ▓▓▓▓🔥▓▓▓▓▓▓▓▓                     │  INVENTARIO  │
│                                          │  ▢▢▢▢▢▢      │
├──────────────────────────────────────────┤  ▢▢▢▢▢▢      │
│ MANO: [Nido][Huerto][Lago][Torre][Olvido] │ [⏸][×1][×2] │
│                         [ HABILIDAD 12s ] │ [Retirarse]  │
└──────────────────────────────────────────┴──────────────┘
```

En móvil vertical: camino arriba, mano abajo, equipo en un panel desplegable.

## 7. Arte

**Orden: juego primero, dirección de arte desde el principio.**

- **Ahora (antes de programar):** hoja corta de dirección de arte en `docs/art/senda-eterna.md`:
  tamaño de loseta (propuesta: 32 × 32 px lógicos, escalado entero), paleta propia que encaje con
  `docs/art/style-guide.md`, estilo (a decidir: vector plano o pixel art propio, que no se parezca al de
  Loop Hero) y reglas de lectura (silueta por tipo de enemigo, borde dorado = élite, icono por tipo de loseta).
- **Prototipo:** formas y colores simples con esas medidas.
- **Cuando el núcleo divierta:** arte final de camino, losetas y los 2 héroes; luego criaturas.

## 8. Fases después del MVP

1. Campamento: recursos persistentes, edificios que desbloquean cartas y héroes.
2. Contenido: 4–6 héroes, ~30 criaturas, 2–3 biomas, más jefes, 30+ cartas con sinergias descubribles.
3. Multijugador fase 2 (cooperativo/versus en tiempo real).
4. Arte final completo, sonido.

## 9. Criterios de aceptación del MVP

- Expedición completa con ambos héroes, de la primera vuelta al jefe, en escritorio y móvil.
- Sin errores de consola; `npm run lint` y `npm test` en verde.
- Test unitario: misma semilla + mismas acciones → mismo estado final (determinismo).
- Test de servidor: el ranking rechaza un registro manipulado y calcula la puntuación él mismo.
- Test e2e de Playwright: abrir desde el salón, colocar una loseta, usar la habilidad, retirarse.
- Prueba de juego: una partida típica dura 15–25 min y el jefe se puede vencer en 1–3 intentos.

## 10. Equipo y reparto

| Agente          | Tarea                                                          |
| --------------- | -------------------------------------------------------------- |
| `game-designer` | Números de equilibrio, sinergias, hoja de balance en `docs/`   |
| `art-director`  | Hoja de dirección de arte y arte provisional                   |
| `gameplay-dev`  | `games/senda/` (simulación + interfaz) y entrada en el catálogo |
| `backend-dev`   | `server/senda.mjs`: semilla diaria, re-simulación y ranking     |
| `qa-tester`     | Tests de determinismo (e2e) y partidas manuales                |
| `code-reviewer` | Revisión antes de integrar                                     |

## 11. Pendiente de decidir (usuario)

1. **Multijugador**: confirmar asíncrono primero y cooperativo después (o cambiar a versus).
2. **Estilo de arte**: vector plano o pixel art propio.
3. **Nombre definitivo** del juego.
