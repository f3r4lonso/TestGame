# Ajedrez 1 vs 1 por enlace

El servidor sirve el portal y la API desde el mismo origen. Requiere Node.js 24 o posterior.

```sh
npm ci
npm test
npm start
```

En `http://localhost:8080/`, abre **Ajedrez → 1 vs 1 por enlace → Crear sala privada**.
Para probar desde dos dispositivos en la misma red, **abre el portal usando la IP local del equipo servidor desde el inicio** (por ejemplo, `http://192.168.1.20:8080/`), no `localhost`. Ambos dispositivos deben poder conectarse a ese puerto. Comparte el enlace que genera la sala. Para probar en un solo equipo, usa dos perfiles de navegador o una ventana privada para el segundo jugador.

El creador juega con blancas. El primer invitado ocupa negras. Cada navegador conserva su asiento mientras tenga sus datos locales. El enlace no contiene la credencial del jugador, pero quien lo reciba puede ocupar el asiento libre. No hay cuentas ni clasificación global todavía. Las tablas por triple repetición o cincuenta movimientos se declaran automáticamente.

`PORT` (por defecto `8080`), `HOST` (por defecto `0.0.0.0`) y `CHESS_DB` permiten configurar el servicio. Las jugadas y el resultado se guardan en `server/data/chess.sqlite` por defecto. Conserva ese archivo en un volumen persistente y haz copias de seguridad si lo alojas en un servidor.

GitHub Pages solo sirve archivos estáticos. Para jugar por internet hace falta desplegar este servidor en un alojamiento compatible con Node.js, con HTTPS y almacenamiento persistente. El piloto usa una sola instancia y consultas periódicas para sincronizar. Antes de abrirlo al público, conviene añadir monitorización.

## Límites y caducidad

- **Salas nuevas:** 30 por cliente y hora; la siguiente responde 429. El cliente es la IP de la conexión; en Railway, `X-Real-IP` o, si falta, la última de `X-Forwarded-For`. El contador vive en memoria y se reinicia con el servidor.
- **Direcciones inválidas:** pedir `//` responde 400.
- **Salas sin rival:** caducan a las 24 horas de crearse.
- **Salas inactivas:** caducan tras 30 días sin que nadie se una, mueva, abandone o escriba en el chat. Consultar la sala no cuenta como actividad.

Las salas caducadas se borran, con su chat, al arrancar y después una vez al día, así que pueden durar hasta un día más.

## Activar el chat en otro juego

1. Añade el CSS `games/online/room-chat.css` y un contenedor `.room-chat` en la pantalla online del juego.
2. Desde el módulo del juego, importa `mountRoomChat` de `games/online/room-chat.js`. Una vez recuperado el asiento, llama a `mountRoomChat(contenedor, { request, game, room })`. `request(path, method?, data?)` debe incluir la credencial de la sesión y devolver el JSON; la función de montaje devuelve una limpieza para cuando se abandona la pantalla.
3. En el servidor, registra el identificador de juego en el mapa `games` de `createRoomChat`. Dale una función que reciba `(req, room)` y verifique el asiento de ese jugador; debe devolver `{ id, label }` o `null`. Los juegos no registrados no tienen chat.

El historial se limita a 50 mensajes por sala, con 240 caracteres por mensaje y un máximo de uno por segundo por asiento. Se guarda en la misma base que las partidas y se puede seguir conversando después de terminarlas. El panel no contiene reglas ni credenciales de Ajedrez.
