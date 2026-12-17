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
