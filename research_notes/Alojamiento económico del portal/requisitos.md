# Requisitos reales del portal y del ajedrez online

## ¿Qué hay que alojar y qué archivos se publican?

### Takeaway

Para conservar el ajedrez 1 vs 1 con chat, el despliegue más directo es **un proceso Node.js 24+ con HTTPS público y un volumen persistente para SQLite**, sirviendo portal y API bajo el mismo origen. Un alojamiento estático sí puede servir los juegos locales, pero no sustituye al servidor para partidas por enlace ni para chat.

### Cited Findings

- En la raíz no hay paso de compilación declarado: `npm ci` instala `chess.js` 1.4.0, `npm test` comprueba el servidor y `npm start` ejecuta `node server/chess.mjs`. `node:sqlite` es parte de Node, no un servicio externo; el README pide Node 24 o posterior. — [package.json:1–13](../../package.json#L1-L13), [server/README.md:3–18](../../server/README.md#L3-L18), [server/chess.mjs:1–9](../../server/chess.mjs#L1-L9).
- `PORT` predeterminado `8080`, `HOST` predeterminado `0.0.0.0`, `CHESS_DB` predeterminada `server/data/chess.sqlite`. El proceso crea el directorio si hace falta y abre SQLite en modo WAL; almacena tablero, jugadas, resultado, credenciales de los asientos e historial del chat. El servidor escucha HTTP, no termina TLS por sí mismo. — [server/chess.mjs:75–94, 187–193](../../server/chess.mjs#L75-L94), [arranque](../../server/chess.mjs#L187-L193), [server/room-chat.mjs:4–16](../../server/room-chat.mjs#L4-L16).
- El portal incrusta 13 juegos locales y dos sitios externos de GitHub Pages (Mago Infinito y Monstruomemo); la opción online del ajedrez sale del iframe mediante `target="_top"`. El cliente de ajedrez y el chat piden rutas absolutas `/api/...` en el mismo origen, y el enlace de sala se genera desde la dirección que está abierta. `pokedex/` es un proyecto aparte, no el destino de la tarjeta Monstruomemo. El portal también carga tipografías de Google Fonts. — [main.js:5–79, 110–133](../../main.js#L5-L79), [iframe](../../main.js#L110-L133), [games/chess/index.html:245](../../games/chess/index.html#L245), [games/chess/online.js:12–27, 44–50](../../games/chess/online.js#L12-L27), [enlace](../../games/chess/online.js#L44-L50), [games/online/room-chat.js:1–3](../../games/online/room-chat.js#L1-L3), [pokedex/README.md](../../pokedex/README.md), [index.html:7–8](../../index.html#L7-L8).
- Superficie estática de Node: `/index.html` (incluido `/`), `/style.css`, `/main.js`, `/dota2_chess_pieces.json` y archivos de `/games/` con extensión de la lista permitida, incluidos JavaScript y WASM, por GET/HEAD. No se sirve todo el repositorio: `.md` y archivos sin extensión no están en la lista, y `server/`, `node_modules/`, `pokedex/`, notas y manifiestos no son rutas estáticas. Todo estático retorna `Cache-Control: no-cache` y el código no genera ETag ni Last-Modified; JSON de API retorna `no-store`. — [server/chess.mjs:14–25, 154–181](../../server/chess.mjs#L14-L25), [enrutamiento y encabezados](../../server/chess.mjs#L154-L181).
- El inventario físico de esos cuatro archivos y todo `games/` dio **151 archivos, 4.454.015 bytes** (~4,25 MiB); es un agregado bruto, no lo que descarga cada visita ni el conjunto exacto de archivos permitidos. El WASM de Stockfish ocupa **1.845.971 bytes** y se sirve como `application/wasm`; Stockfish y otros motores funcionan en el navegador (Web Workers), no son procesos de IA que haya que pagar en el servidor. — [inventario y prueba local de este estudio](#registro-de-verificación-local), [games/chess/game.js:611](../../games/chess/game.js#L611), [games/vendor/README.md:1–27](../../games/vendor/README.md#L1-L27).

### Inferences

- Preferir un servicio web de **una sola instancia** con HTTPS terminado en proxy/plataforma, puerto inyectado y `CHESS_DB` apuntando a una carpeta escribible del volumen. Debe sobrevivir tanto al reinicio como a la sustitución del proceso o imagen. No dar por válidos disco efímero, funciones sin disco local persistente ni escalado horizontal con SQLite independientes. Separar CDN y origen Node es opcional, pero conservar `/api/*` bajo el mismo origen por proxy y no cachearlo; dos dominios independientes no son un reemplazo directo.
- En alojamiento exclusivamente estático, publicar un directorio de distribución que contenga solo el portal/juegos y sus recursos públicos deliberados; no usar la raíz completa como directorio público. Revisar también `games/` antes de publicar: Node admite por tipo incluso juegos, vistas previas y arte que no aparezcan en las tarjetas. Conservar avisos y revisar la distribución GPL del Stockfish que se entrega al navegador.

### Gaps

- No se ha medido peso de una visita fría real por juego ni el efecto de compresión, CDN o caché del proveedor. Tampoco se verificó la disponibilidad ni las políticas de incrustación de los dos sitios externos.

## ¿Cuánto tráfico genera el polling y qué riesgos operativos importan?

### Takeaway

Una partida con dos pestañas visibles se aproxima a **12.000 GET/hora** antes de añadir jugadas, envíos de chat y archivos. Al terminar la partida se apaga el sondeo de tablero, pero el chat sigue consultando mientras la pantalla permanezca abierta y descarga otra vez todo el historial reciente.

### Cited Findings

- El tablero empieza a consultar al ocupar un asiento: siguiente GET a los **900 ms** tras cada respuesta, **2.300 ms** tras error, para al detectar resultado; no diferencia pestaña oculta en su código. Chat: primer GET inmediato, siguiente **1.800 ms** si visible o **6.000 ms** si oculta, incluidos errores. Ambas rutas usan el mismo `fetch` con timeout de **6.000 ms** y `cache: 'no-store'`. Son retrasos tras respuesta, no intervalos fijos: latencia, errores lentos y limitación de temporizadores de los navegadores reducen la frecuencia efectiva. — [games/chess/online.js:21–27, 69–74, 107–115](../../games/chess/online.js#L21-L27), [montaje](../../games/chess/online.js#L69-L74), [sondeo del tablero](../../games/chess/online.js#L107-L115), [games/online/room-chat.js:58–89](../../games/online/room-chat.js#L58-L89).
- Chat limitado a **50 mensajes por sala**, **240 unidades de longitud JS** por mensaje y **1 POST/s por asiento**. Cada GET de chat, y cada POST aceptado, lee y devuelve hasta los 50 mensajes, aunque no haya novedades; solo los nuevos se añaden a la interfaz, como texto. El polling de tablero lee la sala y analiza todo el historial de jugadas, aunque solo incluya la última junto al estado en la respuesta; al jugar se reconstruye el tablero desde todo el historial y se vuelve a guardar. SQLite es síncrono. — [server/room-chat.mjs:1–19, 21–47](../../server/room-chat.mjs#L1-L19), [manejo del chat](../../server/room-chat.mjs#L21-L47), [games/online/room-chat.js:27–52](../../games/online/room-chat.js#L27-L52), [server/chess.mjs:57–63, 75–86, 107–112, 140–151](../../server/chess.mjs#L57-L63), [SQLite](../../server/chess.mjs#L75-L86), [GET](../../server/chess.mjs#L107-L112), [jugadas](../../server/chess.mjs#L140-L151).
- El alta de salas no requiere cuenta ni tiene límite global en la aplicación; no hay expiración o limpieza de salas, y aplicar el tope de chat por sala no limita la cantidad total de salas. El rival que primero usa el enlace puede tomar negras. Las credenciales aleatorias se guardan en localStorage por origen y en SQLite como texto; perder ese almacenamiento o cambiar hostname no transfiere el asiento. El cuerpo JSON se limita a 4.096 bytes; el servicio en sí no incorpora métricas de operación ni una ruta dedicada de salud. — [server/chess.mjs:23–54, 75–125, 154–193](../../server/chess.mjs#L23-L54), [esquema, alta y acceso](../../server/chess.mjs#L75-L125), [enrutamiento](../../server/chess.mjs#L154-L193), [games/chess/online.js:12–16, 149–176](../../games/chess/online.js#L12-L16), [recuperación](../../games/chess/online.js#L149-L176), [server/README.md:14–18](../../server/README.md#L14-L18).

### Inferences

- Estimación sin latencia, temporizadores ideales, una sola pestaña por jugador: `3600 / intervalo_en_segundos` por flujo. GET sostenidos, sin POST, carga inicial ni archivos:

  | Estado | Tablero por usuario/h | Chat por usuario/h | Total por usuario/h | Dos usuarios/h |
  |---|---:|---:|---:|---:|
  | Partida abierta y visible | 4.000 | 2.000 | 6.000 | 12.000 |
  | Partida abierta y pestaña oculta | 4.000 | 600 | 4.600 | 9.200 |
  | Resultado, pestaña visible | 0 | 2.000 | 2.000 | 4.000 |
  | Resultado, pestaña oculta | 0 | 600 | 600 | 1.200 |

- En concreto, 1 sala de dos jugadores visibles ≈ **12.000 GET/h** (3,33 GET/s), 10 salas ≈ **33,3 GET/s**, y una sola sala visible 2 h/día por 30 días ≈ **720.000 GET/mes**; 5 salas en ese patrón ≈ **3,6 millones GET/mes**. La sala esperando rival cuenta como un usuario; varias pestañas cuentan por separado. Un plan con cuotas de peticiones, ejecución o transferencia debe evaluarse con concurrencia y horas reales, no solo con visitas a la portada.
- Ejemplo de transferencia, **solo cuerpo JSON**: la comprobación local obtuvo 174 bytes para tablero inicial y 15 para chat vacío; 50 mensajes de 240 caracteres ASCII modelados ~14.505 bytes por respuesta y 50 de 240 caracteres `€` ~38.505 bytes (ejemplos, no límites exactos). Con 8.000 GET del tablero inicial y 4.000 GET del chat/h en una sala de dos jugadores visibles: **~1,45 MB/h** con chat vacío, **~59,4 MB/h** con el historial ASCII y **~155,4 MB/h** con el historial `€`. Excluye cabeceras, TLS, compresión, archivos, POST y evolución del tablero; el crecimiento del historial y repetirlo a cada consulta importa más que el número de mensajes nuevos. — [prueba local](#registro-de-verificación-local), [formato del JSON](../../server/room-chat.mjs#L44-L47).
- Si el proveedor suspende el proceso por inactividad, el polling normal puede mantenerlo activo; tras inactividad, un arranque frío de más de 6 s puede hacer fallar la primera operación y forzar reintentar. Antes de exposición pública, valorar límites de alta y peticiones en proxy (por encima del polling legítimo de redes compartidas), expiración/retención, alertas y respaldo de la base. Medir latencia p95, CPU/RAM, tamaño de SQLite/WAL, reinicios y 4xx/5xx. No registrar `Authorization` ni mensajes completos; proteger copias como datos de usuarios. Para respaldar en WAL usar una copia consistente de SQLite o una ventana de mantenimiento con el proceso detenido y verificar una restauración; no asumir que copiar el `.sqlite` en caliente preserva las escrituras recientes.

### Gaps

- Sin demanda conocida ni prueba sostenida no se puede recomendar RAM, vCPU o IOPS mínimos a partir del código. No se midió cuánto se mantiene el proceso despierto en un proveedor concreto, latencia bajo carga ni egreso facturable. Probar con dos jugadores por sala, chat lleno y partidas largas antes de fijar presupuesto público.

## ¿Cómo verificar el despliegue sin confundir versión estática con servicio online?

### Takeaway

La suite pasa en Node 24, y el servidor local de prueba sirve la portada, la pantalla online y el WASM con MIME correcto. En el proveedor, la aceptación debe incluir dos navegadores bajo el dominio HTTPS definitivo y recuperación real tras reiniciar o renovar la instancia.

### Cited Findings

- Los tres tests prueban dos asientos y disputa por el segundo asiento, validación de jugadas y versiones, jaque mate y restauración en SQLite, triple repetición, y chat autenticado aislado por sala con validación, límite temporal y restauración. El README recomienda dos perfiles/ventana privada y originalmente documenta una prueba LAN usando la IP del servidor, no `localhost` en el enlace compartido. — [server/chess.test.mjs:26–112](../../server/chess.test.mjs#L26-L112), [server/README.md:5–18](../../server/README.md#L5-L18).

#### Registro de verificación local

- `node --version` → `v24.20.0`; `npm.cmd --version` → `11.19.0`; `npm.cmd test` → **3 pasados, 0 fallados**. No reinstalé dependencias. — [script de prueba](../../package.json#L5-L12), [suite ejecutada](../../server/chess.test.mjs).
- Comprobación ad hoc ejecutada en memoria con `makeChessServer({dbPath: ':memory:'})`, `127.0.0.1` y puerto efímero. `HEAD /` y `HEAD /games/chess/online.html` → 200; `HEAD /games/vendor/stockfish/stockfish-19-lite-single.wasm` → 200 `application/wasm`, longitud 1.845.971. Los tres `no-cache`. `HEAD /pokedex/`, `/package.json` y `/server/README.md` → 404. Tras un alta normal, GET autenticados de tablero inicial y chat vacío → 200 `no-store`, 174 y 15 bytes respectivamente. Para los ejemplos de chat lleno se reprodujo el formato observado del mensaje devuelto por un POST normal y se serializaron 50 mensajes sintéticos localmente con `Buffer.byteLength` UTF-8. — [servidor llamado](../../server/chess.mjs#L75-L112), [rutas estáticas](../../server/chess.mjs#L154-L184), [chat llamado](../../server/room-chat.mjs#L21-L47).
- Inventario local en PowerShell: `Get-Item -Path index.html, style.css, main.js, dota2_chess_pieces.json` más `Get-ChildItem games -Recurse -File` y `Measure-Object -Property Length -Sum` sobre ambos conjuntos → 151 archivos, 4.454.015 bytes, antes del filtro de extensiones. — [regla de rutas](../../server/chess.mjs#L161-L176).

### Inferences

1. En un checkout limpio previo al despliegue: `node --version`, `npm ci`, `npm test`. Configurar `npm start`, `PORT` del servicio, `HOST` si corresponde y una ruta absoluta de `CHESS_DB` bajo un volumen escribible por el usuario del proceso; probar que la ruta queda fuera de lo público. Confirmar certificado HTTPS y que el proxy preserva `Authorization` y enruta tanto `/games/*` como `/api/*`.
2. Desde el dominio final: abrir `/`, un juego estático y «Ajedrez → 1 vs 1 por enlace». Probar ajedrez contra IA y comprobar en Red que el Worker y el WASM cargan; revisar también ambos juegos externos. Verificar que la API no recibe HTML de un fallback ni respuestas cacheadas y que los archivos internos siguen devolviendo 404.
3. En dos perfiles (o dispositivos), crear sala, abrir el enlace HTTPS dado por la app, hacer jugadas alternas y enviar mensajes en ambos sentidos con sincronización; confirmar rechazo del tercer jugador, acceso no autenticado rechazado y que al terminar se detiene el GET de tablero, no el chat. Recargar con ambos perfiles y verificar recuperación de asiento. Si hay suspensión, repetir después de superar la ventana de inactividad del proveedor.
4. Con sala y chat de prueba guardados, reiniciar y, por separado, reemplazar la instancia o hacer un despliegue de prueba conservando el volumen. Volver a abrir los enlaces con las sesiones originales y comprobar jugadores, última jugada, resultado e historial. Verificar una restauración de respaldo en un volumen distinto. Para monitorizar sin acumular salas, `/` sirve de comprobación básica HTTP, no prueba SQLite; usar una sala de prueba preexistente para comprobar la API con una lectura autenticada, sin exponer la credencial.

### Gaps

- No se arrancó un servicio público, no se cambió código, no se hicieron pruebas de navegador ni se midió el rendimiento sobre un proveedor. La persistencia local está cubierta por los tests, no la persistencia de un volumen externo ni la recuperación de sus copias.
