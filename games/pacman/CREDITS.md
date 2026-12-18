# Créditos: Pac-Man

- **Autor original:** Haole Zheng (mumuy)
- **Repositorio:** https://github.com/mumuy/pacman
- **Licencia:** MIT, © 2016 Haole Zheng (texto completo en `LICENSE`, en esta carpeta)

El README original pide citar al autor: la página del juego muestra el crédito y el enlace.

## Archivos de terceros

- `game.js`: motor de juego original (cabecera de copyright conservada).
- `index.js`: mapas (12 niveles) y lógica originales (cabecera de copyright conservada).
- `eat.mp3`, `die.mp3`: sonidos del repositorio original.
- `font.js`: fuente _Press Start 2P_ (© 2012 The Press Start 2P Project Authors, cody@zone38.net; licencia SIL OFL 1.1, aviso y texto íntegro en [`OFL.txt`](OFL.txt), en esta carpeta), tomada de `static/font/PressStart2P.ttf` del repositorio original e incrustada en base64 (el servidor estático no sirve `.ttf`).

## Modificaciones respecto al original

- `index.html` nuevo y propio. Se descartó el original: redirigía a otro sitio y cargaba CSS, scripts, imágenes y estadísticas externos. Ahora todo es autoalojado y no hay peticiones a otros dominios.
- Textos del juego traducidos al español (puntos, nivel, tiempo, pausa, fin del juego, instrucciones).
- Controles táctiles: gesto de deslizar sobre el tablero, cruceta en pantalla, botones de pausa y reinicio. Tecla `P` para pausar.
- El teclado ya no se captura cuando el foco está en un campo de texto o un botón.
- Pausa automática al ocultar la pestaña o abrir el ranking.
- Variables globales implícitas declaradas con `var`; marcador duplicado en HTML para pantallas estrechas.
- Puntuaciones locales con `Scores` (clave `pacman`) y pantalla final con ranking.
- Se quitó el enlace del título a `passer-by.com`.
