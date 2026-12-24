# Publicar el portal estático en GitHub Pages

El workflow `.github/workflows/pages.yml` prepara una distribución deliberada y la publica en GitHub Pages. Publica el portal y recursos de `games/`; excluye documentación Markdown, herramientas y previews. El servidor, la base SQLite, tests, informes, notas y dependencias quedan fuera porque no se copian al artefacto. Los datos públicos que necesitan los juegos (por ejemplo, la Pokédex) sí se incluyen. El repositorio debe ser público para Pages gratuito.

## Activación

1. Revisa el contenido público que se va a publicar. En particular `games/` contiene juegos, recursos de terceros y sus licencias; el artefacto conserva los archivos de juego y sus avisos que no sean Markdown.
2. En GitHub, abre **Settings → Pages** y elige **GitHub Actions** como *Build and deployment source*. No selecciones una rama como fuente.
3. Envía los cambios a la rama del repositorio. Cada push crea y publica el artefacto; los pull requests solo lo construyen. También se puede iniciar `Publish static portal` manualmente desde **Actions**.
4. Comprueba el enlace que muestra el job de despliegue. Para un repositorio llamado `TestGame` será normalmente `https://<usuario>.github.io/TestGame/`.

El sitio usa rutas relativas para servir bajo el prefijo `/<repositorio>/`; el workflow no publica el repositorio completo. Antes de compartir el enlace, comprueba portada, juego en iframe y acceso directo a `/TestGame/games/chess/index.html`, además de los módulos del portal y el WASM de Stockfish en las herramientas de red del navegador.

## Alcance y limitaciones

Pages solo sirve archivos estáticos: no ejecuta Node ni proporciona `PORT`, `HOST` o `CHESS_DB`, almacenamiento SQLite, API, polling, WebSockets o copias restaurables. Por ello, **el ajedrez online por enlace y el chat no funcionan en Pages**; el ajedrez local y contra IA se ejecuta en el navegador. Habilitar la función online requiere alojar el backend Node y su SQLite persistente en otro servicio, además de adaptar el cliente/origen y CORS o usar un proxy. No hay persistencia de servidor en este despliegue; los datos guardados localmente permanecen en el navegador del usuario.

El artefacto incluye Stockfish WASM (~1,8 MB), pero el motor se carga al usar esa función; el usuario lo descarga desde el mismo origen. Las respuestas estáticas de Pages se entregan por CDN con compresión y caché administradas por GitHub; no se puede establecer reglas `Cache-Control` personalizadas desde este workflow. Se recomienda probar Lighthouse en móvil tras publicar, verificando primero la carga inicial del salón y luego medir por separado los juegos pesados.

## Ajedrez online en Railway

El servidor Node (`npm start`, `server/chess.mjs`) sirve el portal completo, la API del ajedrez y el chat
desde el mismo origen, que es lo que exige el cliente (`games/chess/online.js` usa rutas relativas y guarda el
token de asiento en ese origen). `railway.json` fija el arranque, una sola réplica y la comprobación de salud
en `/`.

1. En Railway (plan Free, sin tarjeta): **New Project → Deploy from GitHub repo → `TestGame`**. Rama `main`.
   Limita el acceso de la integración de GitHub a este repositorio.
2. En el servicio, **Settings → Volumes → New Volume**, punto de montaje `/data`.
3. **Variables**: `CHESS_DB=/data/chess.sqlite`. `PORT` lo inyecta Railway; no lo fijes.
4. **Settings → Networking → Generate Domain**. Railway da una URL `https://<algo>.up.railway.app`.
5. Comprueba `https://<url>/games/chess/online.html` en dos navegadores: crear sala, abrir la invitación,
   mover, escribir en el chat y recargar ambos.

Limitaciones del plan Free: 5 USD de uso al mes, no acumulables; al agotarse el servicio se para hasta el
siguiente ciclo, pero no cobra y conserva el volumen. El proceso duerme tras 5-10 minutos sin tráfico, así que
la primera visita puede tardar. SQLite usa WAL: el volumen guarda todo el directorio, con los archivos `-wal`
y `-shm`.

Para revertir, usa **Deployments → Redeploy** sobre un despliegue anterior. Para copiar la base, descarga
`/data` desde el volumen antes de cambios grandes.

## Servidor del hacker en Cloudflare Workers

Los niveles 4 y 5 de Morry (`games/hacker/`) llaman a una API de mentira que se publica aparte, desde
`server/hack/`. No usa base de datos. Hasta completar estos pasos, en la web publicada dicen «El servidor está
apagado». En local no hace falta nada: `npm start` monta `/api/hack/` con una clave de prueba.

1. Crea una cuenta gratuita en <https://dash.cloudflare.com/sign-up> (no pide tarjeta) y confirma el correo.
2. Desde la raíz del repositorio, inicia sesión. Se abre el navegador para autorizar a Wrangler; `npx` pide
   permiso para descargarlo la primera vez y no lo añade a `package.json`.

   ```sh
   cd server/hack
   npx wrangler login
   ```

3. En `server/hack/wrangler.toml`, descomenta `[vars]` y `ORIGINS` con el dominio de Railway: con `https://`, sin
   ruta y sin barra final. Varios dominios van separados por comas.

   ```toml
   [vars]
   ORIGINS = "https://<tu-app>.up.railway.app"
   ```

   GitHub Pages (`https://f3r4lonso.github.io`) y `sorrymyaididit.com` (con y sin `www`) ya están permitidos en
   `worker.mjs`.
4. Publica el Worker (sigue en `server/hack`):

   ```sh
   npx wrangler deploy
   ```

   La primera vez puede pedirte que elijas tu subdominio `workers.dev`. Al terminar muestra la URL, del tipo
   `https://salon-hack.<subdominio>.workers.dev`.
5. Guarda la clave final, la que ve quien abre la caja fuerte. Escríbela cuando la pida, **no** en el comando ni
   en ningún archivo:

   ```sh
   npx wrangler secret put HACK_FINAL
   ```

   Se aplica en el momento, sin volver a desplegar. Para cambiarla, repite el comando.
6. Pega la URL, sin ruta, en `games/hacker/config.js`:

   ```js
   export const WORKER_URL = 'https://salon-hack.<subdominio>.workers.dev';
   ```

7. Haz commit de `config.js` y `wrangler.toml` y lleva los cambios a `main`: así se actualizan Pages y Railway.
   No incluyas `server/hack/.wrangler/`, la carpeta temporal que crea Wrangler.

### Cómo verificarlo

En PowerShell usa `curl.exe` (en otras terminales, `curl`), con la URL de tu Worker:

```sh
curl.exe -i -H "Origin: https://f3r4lonso.github.io" https://salon-hack.<subdominio>.workers.dev/api/hack/pase
curl.exe -i "https://salon-hack.<subdominio>.workers.dev/api/hack/caja/abrir?codigo=0"
```

- La primera responde 200, con `{"pase":"..."}` y `Access-Control-Allow-Origin` igual al origen enviado. Repítela
  con el dominio de Railway.
- La segunda responde 403 («Combinación incorrecta»). Si responde 503, falta `HACK_FINAL`.
- Por último, juega los niveles 4 y 5 en Pages y en Railway, con la consola del navegador abierta: no debe haber
  errores de CORS. La clave final solo aparece al resolver el nivel 5.

El plan Free admite 100.000 peticiones al día (se renuevan a las 00:00 UTC); al superarlas, la API falla hasta
entonces y los niveles 1 a 3 siguen funcionando. Para volver a la versión anterior del Worker, ejecuta
`npx wrangler rollback` en `server/hack`; para apagarlo en el portal, deja `WORKER_URL` vacía y publica.

## Validación, seguridad y rollback

Localmente se puede reproducir la selección de archivos desde la raíz:

```bash
mkdir -p dist
cp index.html main.js style.css dota2_chess_pieces.json dist/
cp -R games dist/games
find dist/games -type f \( -name '*.md' -o -name '*.py' -o -name 'preview.html' \) -delete
find dist/games -type d -name tools -prune -exec rm -rf {} +
```

Inspecciona `dist/` antes de exponerlo; no pongas credenciales, secretos ni datos de usuarios en archivos estáticos. No se requieren secretos de GitHub para este flujo. Para revertir una publicación, revierte el commit y publícalo: el siguiente push reemplaza el sitio con el artefacto de la versión anterior. También puedes volver a ejecutar el workflow desde un commit anterior; no se modifica remotamente la configuración del repositorio.

El coste de Pages para repositorio público puede ser cero, sujeto a límites de ancho de banda/uso y términos de GitHub; no es una garantía de servicio ni sustituye un backend persistente.
