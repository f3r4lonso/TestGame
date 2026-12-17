# Alojamiento Node.js gratuito para el ajedrez online — Render, Koyeb y Railway

Documentación oficial consultada el **3 de diciembre de 2026**. No se crearon cuentas ni se desplegó la aplicación. **Railway Free es la única de las tres opciones que documenta un volumen persistente sin tarjeta**, pero no garantiza disponibilidad continua. Render Free y Koyeb Free sirven para una demostración desechable si no se cambia la capa de datos. [Railway Free](https://docs.railway.com/pricing/free-plan) · [Render Free](https://render.com/docs/free#local-files-lost-on-redeploy) · [Koyeb Free](https://www.koyeb.com/docs/reference/instances#free-instances)

**Qué necesita TestGame.** Es un único proceso HTTP Node.js que sirve portal, juego y API bajo el mismo origen. El proyecto declara Node `>=24`, arranca con `npm start`, escucha en `0.0.0.0` y usa el `PORT` del alojamiento. La base predeterminada es `server/data/chess.sqlite`; `CHESS_DB` permite cambiarla. Usa SQLite en modo WAL y la misma base guarda partidas y chat, así que, si hay volumen, hay que montar el **directorio** de la base, no solo el fichero. [Configuración del proyecto](../../package.json#L5-L10) · [Servidor y SQLite](../../server/chess.mjs#L102-L132) · [Arranque](../../server/chess.mjs#L272-L277) · [Tabla de chat](../../server/room-chat.mjs#L1-L18)

**Cómo funcionan las invitaciones.** El juego construye `https://<dominio>/games/chess/online.html?sala=<id>` a partir del origen visitado. El rival solo necesita ese enlace, no una cuenta del proveedor. El enlace contiene el identificador de sala, no el token de asiento; el navegador guarda el token en `localStorage` del origen. Tablero y chat usan consultas HTTP periódicas, no WebSockets; el cliente aborta cada petición a los 6 s y consulta el tablero aproximadamente cada 900 ms mientras la partida sigue abierta y conectada. Sin la fila SQLite, cambiar de subdominio o compartir de nuevo el enlace no recupera la sala perdida; cambiar de origen aunque la base sobreviva tampoco transfiere los asientos guardados en el navegador. [Cliente y enlace](../../games/chess/online.js#L9-L85) · [Entrada del rival](../../games/chess/online.js#L235-L259) · [Sondeo del tablero](../../games/chess/online.js#L171-L183) · [Sondeo del chat](../../games/online/room-chat.js#L62-L78) · [Búsqueda de sala y asientos](../../server/chess.mjs#L134-L165)

## 1. Render: ¿demostración gratuita sin tarjeta?

### Conclusión

Sí para una demostración en vivo, no para conservar partidas. Tras 15 min sin tráfico entrante, el servicio duerme y se pierde SQLite; el arranque en frío anunciado es de aproximadamente un minuto. [Render Free](https://render.com/docs/free#free-web-services)

### Hallazgos citados

- Web Service Free: 0,1 CPU, 512 MB, una instancia; 750 horas gratuitas por espacio de trabajo y mes natural, compartidas entre servicios Free. Las horas dormidas no cuentan; al agotarlas, se suspenden los servicios Free hasta el mes siguiente. El espacio Hobby incluye 5 GB/mes de tráfico saliente y 500 min/mes de compilación. [Instancias y cuotas](https://render.com/docs/free#monthly-usage-limits) · [Tráfico](https://render.com/docs/outbound-bandwidth) · [Compilación](https://render.com/docs/build-pipeline#pipeline-minutes)
- Puede operar sin método de pago: si supera el tráfico incluido, se suspenden los servicios gratuitos ese mes; si supera los minutos de compilación, se bloquean las compilaciones nuevas, pero pueden continuar los despliegues existentes. Con método de pago, el exceso puede facturarse. [Cuotas y facturación](https://render.com/docs/free#bandwidth-and-build-pipeline)
- **No hay disco persistente en Free.** Se pierden los cambios del sistema de archivos en suspensión, reinicio y redespliegue; Render puede reiniciar el servicio. Render Postgres Free es otra tecnología y expira a los 30 días; no conserva el archivo SQLite ni es un reemplazo directo para este servidor. [Disco efímero](https://render.com/docs/free#local-files-lost-on-redeploy) · [Caducidad de Postgres](https://render.com/docs/free#30-day-limit) · [SQLite del proyecto](../../server/chess.mjs#L102-L119)
- El servicio tiene una URL pública `*.onrender.com`, TLS gestionado y admite Node nativo; se puede fijar Node 24 y usar el `PORT` inyectado. Tras suspenderse, una petición HTTP despierta el servicio y Render muestra una pantalla de espera al navegador. [Servicios web](https://render.com/docs/web-services) · [Versión de Node](https://render.com/docs/node-version) · [Arranque en frío](https://render.com/docs/free#spinning-down-on-idle)

### Inferencias

- Para jugar una sola sesión, abrir primero la URL pública, crear una sala cuando cargue y compartir el enlace generado. El sondeo activo normalmente evita la inactividad, pero no protege contra reinicios ni contra la pérdida de la fila una vez dormida la instancia; si una llamada llega en frío, los 6 s del cliente son mucho menos que el minuto anunciado. [Sondeo y tiempo límite](../../games/chess/online.js#L50-L59) · [Sondeo del tablero](../../games/chess/online.js#L171-L183) · [Suspensión y reinicios](https://render.com/docs/free#free-web-services)

### Pendiente de verificar

- No se midió el arranque real de TestGame ni el efecto de los recursos estáticos del portal sobre los 5 GB.

## 2. Koyeb: ¿aporta persistencia o evita pedir tarjeta?

### Conclusión

No. El plan permite una demo con una ventana de inactividad más larga, pero Free no admite volúmenes y Koyeb documenta que exige tarjeta. [Instancia Free](https://www.koyeb.com/docs/reference/instances#free-instances) · [FAQ de facturación](https://www.koyeb.com/docs/faqs/pricing)

### Hallazgos citados

- Una instancia web gratuita por organización, en Fráncfort o Washington D. C.: 0,1 vCPU, 512 MB RAM y 2 GB SSD **local efímero**, sin volúmenes ni escalado configurable. El proveedor advierte que los datos locales pueden perderse en cualquier momento, por ejemplo si se reubica la instancia. [Instancias Free](https://www.koyeb.com/docs/reference/instances#free-instances) · [Disco local](https://www.koyeb.com/docs/reference/storage#local-storage-is-ephemeral)
- Escala a cero tras **1 hora** sin tráfico; no se puede desactivar ni cambiar el intervalo en Free. La guía estima 1–5 s para arranque desde suspensión profunda y advierte que una petición HTTP/2 no puede despertar un servicio dormido. No es una medición ni una garantía para este juego. [Scale-to-Zero](https://www.koyeb.com/docs/run-and-scale/scale-to-zero)
- La FAQ documenta una **preautorización de USD 29**, cancelada inmediatamente por Koyeb, con posible demora bancaria de 7 a 21 días, y distingue esa retención del cobro prorrateado del plan seleccionado (pone Pro como ejemplo del alta). Para buscar coste cero hay que comprobar que se selecciona Starter y solo se usa la instancia Free, no confundir «instancia gratuita» con «alta sin tarjeta». La FAQ indica 100 GB/mes de salida incluidos y que, al consultarla, todavía no se facturaba el tráfico; anuncia USD 0,04/GB de exceso cuando comience a cobrarse. [FAQ de facturación](https://www.koyeb.com/docs/faqs/pricing)
- Koyeb genera un subdominio `*.koyeb.app` con HTTPS; para conservar las rutas relativas de juego y API, exponer el servicio HTTP en `/`. El buildpack admite Node 24 y usa `engines.node`; si no se fija `PORT`, Koyeb lo establece con el menor puerto expuesto. [Dominios](https://www.koyeb.com/docs/run-and-scale/domains) · [HTTPS](https://www.koyeb.com/docs/reference/edge-network) · [Puerto y rutas](https://www.koyeb.com/docs/build-and-deploy/exposing-your-service) · [Node.js](https://www.koyeb.com/docs/build-and-deploy/build-from-git/nodejs)

### Inferencias

- La hora de inactividad facilita que otra persona se incorpore tarde en una demo, pero no hace fiables los enlaces para retomar partidas días después. Con el código actual, ese enlace solo funciona mientras exista su sala en SQLite; incluso si se llega a tiempo, una reubicación puede vaciar la base. [Disco local](https://www.koyeb.com/docs/reference/storage#local-storage-is-ephemeral) · [Escalado a cero](https://www.koyeb.com/docs/run-and-scale/scale-to-zero) · [Entrada a sala](../../server/chess.mjs#L143-L165)

### Pendiente de verificar

- Sin alta ni despliegue no se verificó la secuencia exacta de selección de Starter, la validación de una tarjeta concreta ni el primer acceso al subdominio en navegadores que negocian HTTP/2.

## 3. Railway: ¿permite un piloto gratuito con SQLite persistente?

### Conclusión

Sí, según la documentación vigente: Free incluye un volumen de **0,5 GB** y **USD 5 de uso por ciclo mensual**, sin tarjeta. Es el candidato para probar invitaciones reutilizables con SQLite sin cambiar el código, no una promesa de disponibilidad continua. [Railway Free](https://docs.railway.com/pricing/free-plan) · [Precios](https://railway.com/pricing)

### Hallazgos citados

- **Free y Trial no son lo mismo.** Free cuesta USD 0, no caduca y renueva USD 5 de crédito no acumulable por ciclo. Admite un proyecto, hasta 3 servicios, 1 réplica por servicio, hasta 1 vCPU y 0,5 GB RAM por servicio, y un volumen de 0,5 GB. Trial tiene USD 5 una sola vez (hasta 30 días) y límites más altos. Al acabar Trial, sus servicios paran: la instrucción explícita es cambiar a Free en Plans y redesplegar. La verificación con GitHub afecta las restricciones de red de Trial; la documentación también advierte que borra volúmenes de cuentas Trial 30 días después de caducar sus créditos. No dejar datos importantes en una prueba sin comprobar la transición. [Free, Trial y retención](https://docs.railway.com/pricing/free-plan) · [Límites de recursos](https://docs.railway.com/pricing/plans#default-plan-resources)
- Los USD 5 cubren el uso combinado de CPU, RAM, tráfico saliente y almacenamiento de volumen; no son USD 5 por recurso. Tarifas publicadas: USD 20/vCPU-mes, USD 10/GB-mes de RAM, USD 0,05/GB de salida y USD 0,15/GB-mes de volumen utilizado. Al agotar el crédito, el servicio para hasta el siguiente ciclo o hasta subir de plan; los datos del volumen se conservan según la guía Free. [Crédito y agotamiento](https://docs.railway.com/pricing/free-plan#free-plan) · [Tarifas](https://docs.railway.com/pricing/plans#resource-usage-pricing) · [Medición del volumen](https://docs.railway.com/volumes/reference#pricing)
- En Free es obligatorio el modo de suspensión: duerme tras **5–10 min sin paquetes salientes** y lo despierta la siguiente petición. Importa el tráfico **saliente**, incluidas las respuestas HTTP y la red privada, no solo la llegada de peticiones. Dormido no consume cómputo; la primera petición puede tardar o devolver `502` según la guía. [Free](https://docs.railway.com/pricing/free-plan#free-plan) · [Serverless](https://docs.railway.com/deployments/serverless)
- El volumen es persistente en la ruta montada; con volumen no hay réplicas y el redespliegue provoca una interrupción breve. Para el piloto: montar el volumen, p. ej., en `/data`, fijar `CHESS_DB=/data/chess.sqlite` en el servicio, arrancar con `npm start` y apuntar el dominio generado `*.up.railway.app` al puerto HTTP del servicio. Railway documenta TLS automático; Railpack lee `engines.node` o puede fijarse con `RAILPACK_NODE_VERSION`. Free ofrece el dominio de Railway; para dominio propio la guía remite a Hobby. [Montaje y limitaciones](https://docs.railway.com/volumes/reference) · [Dominio público y TLS](https://docs.railway.com/networking/public-networking) · [Free y dominios](https://docs.railway.com/pricing/free-plan) · [Railpack Node](https://railpack.com/languages/node) · [Arranque de TestGame](../../server/chess.mjs#L272-L277)

### Inferencias

- Es la primera opción para un uso esporádico. El sondeo de una sala abierta puede mantener despierto el proceso aunque nadie mueva; conviene medir el consumo de una partida real y no suponer que el crédito cubre un mes encendido. Si el primer acceso falla con `502`, esperar, recargar el enlace y volver a entrar; con el mismo origen y la base intacta debería poder retomarse la partida. [Sondeo](../../games/chess/online.js#L171-L183) · [Token por navegador](../../games/chess/online.js#L24-L40) · [Serverless](https://docs.railway.com/deployments/serverless)
- Antes de recomendarlo a jugadores, probar dos navegadores en redes distintas: crear sala, abrir invitación, jugar y chatear; cerrar ambos, esperar la suspensión y reabrir el mismo enlace; luego redesplegar y comprobar que siguen el tablero y el chat con el volumen montado. Probar también el primer acceso en frío y observar uso de recursos, sin asumir que Railway conserva los datos si se borra el volumen o se abandona la cuenta. [API de salas](../../server/chess.mjs#L134-L165) · [Montaje](https://docs.railway.com/volumes/reference) · [Retención](https://docs.railway.com/pricing/plans#faqs)

### Pendiente de verificar

- No se midió cuánto dura el crédito con el uso real del portal, el tiempo de arranque, ni el traspaso de un volumen de Trial a Free. La documentación describe seguir en Free tras Trial, pero pide cambiar de plan y redesplegar y no demuestra por sí sola el destino de un volumen concreto creado en Trial.
