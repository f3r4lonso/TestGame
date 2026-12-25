# El hacker del salón

Fecha: 2026-12-24 · Estado: borrador para aprobar

## Intención

Un personaje nuevo, un friki pseudohacker pegado a su ordenador, reta a quien visita el salón a hackear la galería.
El dueño quiere que la invitación sea de verdad: que la gente busque claves y secretos en su código usando fallos
reales de funcionamiento, y que el propio hacker ayude cuando se atasquen.

## Objetivos

- Cinco niveles de dificultad creciente, cada uno con una clave que se descubre.
- Los fallos se explotan de verdad (no es un guion que acepta cualquier comando).
- Jugable en escritorio y móvil, sin saber programar de antemano: las pistas llevan de la mano.
- Ningún nivel puede dañar el portal, ver datos de otras personas ni generar costes.

## No objetivos

- Invitar a atacar el servidor real, las salas de ajedrez, el chat, el panel de agentes o GitHub.
- Ranking, cuentas, premios o verificación a prueba de trampas. Falsear el progreso es parte de la gracia.
- Una IA conversacional: las ayudas están escritas de antemano.

## Antiobjetivos (fracaso aunque "funcione")

- Que en móvil no se pueda resolver un nivel.
- Que un nivel rompa los récords o ajustes reales de quien juega.
- Que el salón cargue más lento o que sin el servidor de mentira fallen los niveles 1 a 3.

## El personaje

Nombre propuesto: **Morry**. Dibujo original en el estilo del salón: gorra negra con las gafas de sol encima, perilla, monitor de
tubo y su gato (caricatura del dueño del portal, dibujada a partir de fotos que no se publican). Presume mucho y sabe lo justo, pero sus pistas son buenas. Está en el pasillo en su rincón, como
DJ Gengis, con bocadillos propios y el botón «Aceptar el reto». El jefe protesta porque le están hackeando el local.

## Cómo se juega

El botón abre `games/hacker/` en la capa de juego, como la consola. Es **su ordenador**: el reto actual, una
terminal y el botón «Pista».

La terminal trae lo que en un navegador de escritorio se haría con las herramientas de desarrollo, porque en el móvil
no las hay: `ayuda`, `ls`, `cat`, `storage` (ver y cambiar), `decodificar` y `curl` (solo hacia `/api/hack/`). Cada
comando tiene también un botón. Quien use las herramientas reales del navegador puede hacerlo en los niveles 1 y 2.

Los niveles se abren en orden. El progreso se guarda en el dispositivo.

| Nivel | Reto | Qué se aprende | Cómo se gana |
| --- | --- | --- | --- |
| 1. El récord imposible | Superar el récord de Morry | El navegador guarda datos que puedes cambiar | Editar su récord, en una clave propia (`sma_hack_*`), nunca los récords reales |
| 2. La clave olvidada | Entrar en su carpeta | El código que llega al navegador se puede leer | Encontrar en los archivos del nivel una clave partida y en Base64 |
| 3. El mensaje de la galería | Leer una nota cifrada | Codificar no es cifrar | Descifrar Base64 y César; el desplazamiento está escondido en el salón |
| 4. Pase de administrador | Pasar el control de acceso | El servidor no debe fiarse de lo que le manda el cliente | Cambiar `admin:false` por `true` en un pase sin firma |
| 5. La caja fuerte del jefe | Abrirla | Comprobar quién puede pedir cada documento | Pedir un documento que la lista no muestra y usar lo que dice |

**Ayudas:** tres pistas por nivel, de vaga a casi la solución, sin coste ni penalización.

**Premio:** al abrir la caja, pantalla de «Salón hackeado» con el nombre de quien juega, el jefe indignado y una
frase de Morry. La caja devuelve la clave final.

## El servidor de mentira

Atiende solo los niveles 4 y 5, en `/api/hack/`.

- La lógica es un módulo puro (petición → respuesta) sin base de datos, sin estado y sin nada de nadie dentro.
- En producción se publica como **Worker de Cloudflare** (plan gratuito sin tarjeta: al llegar al límite se corta, no
  cobra), aparte del portal y del servidor de ajedrez. Funciona desde GitHub Pages.
- En local y en los tests lo monta `server/chess.mjs`, así `npm start` sirve el juego entero sin red.
- La clave final es un secreto del Worker y **no está en el repositorio**. En local hay una de prueba.
- Todas las copias públicas (GitHub Pages, Railway y el dominio propio cuando exista) llaman al Worker, y el CORS
  admite solo esos orígenes. El módulo local se usa en `localhost` y en los tests; en Railway no se monta.
- El código del fallo puede ser público: leerlo es una forma legítima de resolverlo.
- Si no responde, los niveles 4 y 5 dicen «El servidor está apagado» y lo demás sigue funcionando.
- El dueño crea la cuenta, despliega el Worker y pone el secreto, siguiendo una guía en `docs/deploy/README.md`.

## Arreglos aparte

Se hacen haya o no juego, en `server/chess.mjs`, con su test:

1. Hoy se pueden crear salas de ajedrez sin límite (300 seguidas en la prueba local). Poner un límite por cliente y
   borrar, junto con su chat, las salas que nadie llegó a aceptar en 24 horas y las que lleven 30 días sin actividad.
   Las salas que ya existen empiezan a contar el día del cambio.
2. Pedir `//` devuelve 500. Debe devolver 400 o 404.

## Enfoques

| Enfoque | A favor | En contra |
| --- | --- | --- |
| A. Todo en el navegador | Funciona en Pages sin nada más | Con el repositorio público, todas las claves se leen |
| **B. Navegador y servidor de mentira** (elegido) | Se hackea de verdad sin tocar datos reales; la clave final no está en el código | Hay que publicar el servidor aparte |
| C. Atacar el servidor real | Lo más auténtico | Expone partidas y chats ajenos y puede tumbar el portal |

El dueño eligió **B**. Cambio propuesto sobre lo hablado: el servidor de mentira va en un Worker y no en Railway,
porque en Railway un aluvión de intentos gasta el crédito y apaga el servicio (es la razón por la que el diseño de
visitas y ranking ya lo descartó).

## Restricciones

- JS vanilla sin build y sin dependencias nuevas. Interfaz en español.
- La primera carga del salón sigue por debajo de 300 KB: en ella solo entran el dibujo, las frases y el botón.
- Sin errores de consola. Lo que escriba quien juega se pinta con `textContent` y la terminal no usa `eval`.
- Pruebas: unitarias del servidor de mentira y de los niveles, y una e2e que recorra los cinco en escritorio y móvil.

## Queda a criterio del builder

Textos de retos, pistas y bocadillos (con su documento en `docs/design/`), punto exacto del pasillo, claves de los
niveles 1 a 4, mecanismo del límite de salas y orden de las tareas.
