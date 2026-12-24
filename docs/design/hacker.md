# El hacker del salón: Morry

Autoría de diseño de juego. Diseño aprobado: `docs/superpowers/specs/2026-12-24-hacker-design.md`. Los textos salen
tal cual en `games/portal/hacker-lines.js` (bocadillos) y `games/hacker/levels.js` (retos). Si cambia uno, cambia el
otro. Las frases del jefe (fuente `hack`) están en `docs/design/jefe.md`.

**Fantasía del jugador:** colarte en el ordenador de un fanfarrón y demostrarle que hackeas mejor que él, sin saber
programar.

## Voz de Morry

- Friki pseudohacker. Presume muchísimo, sabe lo justo y lo admite sin querer. Sus pistas son siempre buenas.
- Se mete consigo mismo sin darse cuenta. Nunca insulta ni menosprecia a quien juega.
- Sin grupos ni personas reales, sin burlas sobre el físico. Sin emojis ni onomatopeyas deletreables.
- De tú, en español. Frases de 80 caracteres como máximo.

## Bocadillos en el salón

Mismas reglas de tiempo que los del salón: unos 3 s visibles y no repite hasta agotar el grupo.

`idle` (al tocarlo):

1. Soy Morry. Hacker. Leyenda. Del rincón, por ahora.
2. He hackeado tres tostadoras. Una era mía.
3. Mi cortafuegos es invencible. Es una toalla mojada.
4. Tecleo tan rápido que a veces acierto.
5. Navego de incógnito. Hasta mi madre me encuentra.
6. Mi contraseña es secreta. Empieza por «contra».
7. Domino quince lenguajes. Saludo en todos.
8. ¿Hackear esta galería? Imposible. La protejo yo.

`accept` (al pulsar «Aceptar el reto» sin progreso):

1. ¿Aceptas? Valiente. Pasa a mi ordenador, no despiertes al gato.
2. Cinco niveles. Yo tardé nada en inventarlos.

`back` (al pulsarlo con progreso guardado, completo o no):

1. Has vuelto. Sabía que volverías. Lo calculé. Casi.
2. Te guardé el sitio. Y las migas del teclado.

Botón: **Aceptar el reto**. Junto a Morry, una pegatina que dice **ROT 7**.

## Reglas comunes del ordenador

**Bucle:** leer el reto → mirar archivos → usar un comando → conseguir la clave → siguiente nivel. No hay derrota, ni
tiempo, ni intentos, ni puntos.

**Controles**

- Cada comando tiene botón. Los que necesitan argumentos solo rellenan la entrada: `cat `, `decodificar base64 `,
  `decodificar rot ` (el número lo pone quien juega), `codificar base64 ` y `curl /api/hack/`.
- `cat` ofrece además un botón por cada archivo del nivel.
- Intro o el botón **Ejecutar** lanzan el comando. **Pista** muestra la siguiente.
- Ratón y táctil: botones de al menos 44 px (`TOUCH_MIN_PX`).
- Todo texto codificado que salga en la terminal (archivos o respuestas) se puede **tocar para pegarlo** al final de
  la entrada. Sin esto, en móvil los niveles 2 a 5 no son razonables.
- La entrada lleva `autocapitalize="off"`, `autocorrect="off"` y `spellcheck="false"`. La terminal convierte las
  comillas tipográficas (“ ” ‘ ’) en rectas. El nombre del comando no distingue mayúsculas; los argumentos sí.
- En `storage` solo se escriben claves que empiecen por `sma_hack_`.

**Superar un nivel:** no hay comando ni casilla para entregar la clave.

| Nivel | Condición                                                                  |
| ----- | -------------------------------------------------------------------------- |
| 1     | `sma_hack_record` es un entero mayor que 999999 (`NULO_RECORD`)            |
| 2 y 3 | La salida de `decodificar` contiene la clave exacta del nivel              |
| 4     | `/api/hack/panel` devuelve `clave`                                         |
| 5     | `/api/hack/caja/abrir` devuelve `final`                                    |

Al superarlo: línea de éxito, clave a la vista y botón **Siguiente nivel**.

**Pistas:** tres por nivel, en orden, sin coste. Tras la tercera, el botón repite la tercera. Cambiar de nivel reinicia
la cuenta.

**Constantes:** `NULO_RECORD = 999999`, `ROT_SHIFT = 7`, `HINTS_PER_LEVEL = 3`, `TOUCH_MIN_PX = 44`.

## Game feel

- Texto de Morry y salidas: aparecen línea a línea, 30 ms por línea (`LINE_REVEAL_MS`).
- Comando erróneo: la entrada tiembla 4 px durante 150 ms (`SHAKE_PX`, `SHAKE_MS`) y un pitido grave de 80 ms.
- Nivel superado: destello verde de 250 ms (`FLASH_MS`), tres notas ascendentes y la clave aparece letra a letra.
- Final: lluvia de caracteres durante 2 s (`RAIN_MS`) detrás de la tarjeta, sin tapar el texto.
- Con `prefers-reduced-motion`: sin temblor, lluvia ni revelado. Sonido solo tras una acción de quien juega.

## Nivel 1: El récord imposible

**Reto:** «Mi récord es 999999. Nadie lo supera. Nadie. Bueno, inténtalo.»

**Archivos**

`leeme.txt`:

```
Aquí guardo mi récord, a salvo en tu navegador.
Se llama sma_hack_record.
Con "storage" veo lo que guardo. No lo toques.
```

`trofeo.txt`:

```
RÉCORD DE MORRY: 999999
Certificado por Morry. Testigo: Morry.
```

**Pistas**

1. No hace falta jugar. Mi récord es solo un dato guardado. Lee leeme.txt.
2. Escribe storage a secas. Verás mi récord y cómo se llama.
3. Escribe: storage sma_hack_record 1000000

**Éxito:** «¿Un millón? Eso es trampa. Trampa de la buena. Toma: SALON{record_falso}»

## Nivel 2: La clave olvidada

**Reto:** «Partí mi clave en dos y la disfracé. Ni yo sé recomponerla.»

**Archivos**

`leeme.txt`:

```
Clave de mi carpeta, en dos trozos.
Van en Base64: mi disfraz favorito.
Primero parte1.txt y justo detrás parte2.txt, sin espacio.
```

`parte1.txt`:

```
U0FMT057Y2FycGV0
```

`parte2.txt`:

```
YV9hYmllcnRhfQ==
```

**Clave:** `SALON{carpeta_abierta}` (Base64 completo: `U0FMT057Y2FycGV0YV9hYmllcnRhfQ==`).

**Pistas**

1. Lo que llega a tu navegador se puede leer. Abre todos mis archivos.
2. Junta los dos trozos, sin espacio, y usa decodificar base64.
3. Escribe: decodificar base64 U0FMT057Y2FycGV0YV9hYmllcnRhfQ==

**Éxito:** «Has entrado en mi carpeta. No mires la subcarpeta de los poemas.»

## Nivel 3: El mensaje de la galería

**Reto:** «Te dejo una nota con doble cifrado. Militar. De la mili de mi primo.»

**Archivos**

`leeme.txt`:

```
Primero pasé la nota a Base64.
Después giré las letras con ROT. El número está a la vista en el salón.
Para leerla, deshaz los pasos al revés.
```

`nota.txt`:

```
At90FZIrGZIUi3QflZ4nANLnF2eoktBnGETnB0MTA057G2MzGEQwFC9qhDGfFDYomX==
```

**Texto al descifrar:** `Nota de Morry. La clave es SALON{galeria_cifrada}`

**Codificación:** texto → Base64 → ROT 7 (cada letra avanza 7; cifras y signos no cambian).
`decodificar rot 7` retrocede 7. Los textos codificados no llevan tildes.

**Pistas**

1. Codificar no es cifrar. Lee leeme.txt y fíjate en la pegatina de mi rincón.
2. Deshaz al revés: primero decodificar rot 7 y luego decodificar base64.
3. Pon decodificar rot 7 y toca la nota. Lo que salga, a decodificar base64.

**Éxito:** «Has roto mi cifrado militar. Mi primo va a estar muy disgustado.»

## Nivel 4: Pase de administrador

**Reto:** «Mi panel solo deja pasar a administradores. Tú eres invitado. Fin.»

**Archivos**

`leeme.txt`:

```
Pide tu pase:   curl /api/hack/pase
Enseña el pase: curl /api/hack/panel?pase=TU_PASE
El pase no va firmado. Firmar cansa.
```

**Datos:** pase de invitado `eyJ1c3VhcmlvIjoiaW52aXRhZG8iLCJhZG1pbiI6ZmFsc2V9`; pase válido
`eyJ1c3VhcmlvIjoiaW52aXRhZG8iLCJhZG1pbiI6dHJ1ZX0=`. La clave la da el servidor (`SALON{nunca_te_fies_del_cliente}`).

**Pistas**

1. El servidor se fía de lo que le enseñas. Pide un pase y mira qué lleva.
2. Decodifica el pase. Cambia false por true y vuelve a codificarlo en Base64.
3. codificar base64 {"usuario":"invitado","admin":true} y úsalo en panel?pase=

**Éxito:** «¿Administrador? Has ascendido más rápido que yo en toda mi vida.»

## Nivel 5: La caja fuerte del jefe

**Reto:** «La caja del jefe. Pide combinación. Yo nunca la abrí. Por respeto.»

**Archivos**

`leeme.txt`:

```
Documentos del jefe: curl /api/hack/caja/documentos
Leer uno:            curl /api/hack/caja/documentos?id=1
Abrir la caja:       curl /api/hack/caja/abrir?codigo=NUMERO
```

El texto de los documentos y la combinación los escribe el servidor; aquí no se repiten.

**Pistas**

1. Que la lista no enseñe algo no significa que no puedas pedirlo.
2. Los números de la lista empiezan en 1. Prueba con uno que no salga.
3. curl /api/hack/caja/documentos?id=0 y haz justo lo que dice.

**Éxito:** «La has abierto. El jefe va a despertarse. Yo no estaba aquí.»

## Pantalla final

Título: **Salón hackeado**

```
{nombre}, has abierto la caja fuerte del jefe.
Clave final: {final}
El jefe: «¿Mi caja? Ahora tendré que cerrarla. Qué pereza.»
Morry: «Te enseñé todo lo que sabes. Bueno, todo lo que sé yo.»
```

Sin botón propio: se cierra con «Volver», del portal. `{nombre}` sale de `sma_player_name`; vacío o ausente, «Visitante».

## Casos límite

- `storage` sin argumentos lista solo `sma_hack_record` y `sma_hack_progress`. Si no hay récord, se crea con 999999.
- `sma_hack_record` no entero (texto, vacío, decimal): no gana; Morry dice «Eso no es un número. Creo.».
- `storage` sobre otra clave: «Eso no es mío. No lo toco.» No se lee ni se escribe.
- `sma_hack_progress` dañado o fuera de 0 a 5: se trata como 0. Con 5 se abre en la pantalla final, sin clave y con un
  botón para jugar de nuevo (pone el progreso a 0 y el récord a 999999).
- `localStorage` no disponible: se juega en memoria, sin errores.
- Base64 inválido: «Eso no es Base64. Cópialo entero.» ROT sin número o no entero: mostrar el uso correcto.
- Pegar al tocar respeta lo ya escrito y no añade espacios entre dos trozos Base64.
- `+` y `=` en `?pase=` llegan intactos al servidor (la terminal los codifica en la URL).
- Comando desconocido o `cat` de un archivo que no existe: mensaje y sugerencia de `ayuda` o `ls`.
- Sin servidor: «El servidor está apagado» en niveles 4 y 5; los niveles 1 a 3 funcionan igual.
- Todo lo escrito por quien juega se pinta con `textContent`.

## Criterios de aceptación

- [ ] En móvil se superan los cinco niveles sin teclado físico ni herramientas del navegador.
- [ ] Siguiendo solo la tercera pista de cada nivel se supera (en el 5, con lo que diga el documento).
- [ ] Ningún nivel se supera antes de cumplir su condición de la tabla.
- [ ] `decodificar rot 7` y después `decodificar base64` sobre `nota.txt` dan el texto del nivel 3.
- [ ] Ningún bocadillo ni frase del jefe pasa de 80 caracteres.
- [ ] Ninguna clave `sma_*` ajena cambia al jugar; no hay errores de consola.
