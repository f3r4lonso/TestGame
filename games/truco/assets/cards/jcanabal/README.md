# Baraja de jcanabal (pack externo)

Esta carpeta está reservada para el pack **«Spanish Deck - Pixel Art»** de
**jcanabal**: <https://jcanabal.itch.io/spanish-deck-pixel-art>

## Por qué está vacía

El pack es gratis, pero su descarga pasa por el CDN de itch.io y **la red de
este entorno lo bloquea** (tanto el shell como el navegador integrado). No se
ha podido bajar automáticamente.

## Cómo completarla

1. Abre el enlace de arriba en tu navegador normal.
2. **Download Now → No thanks, just take me to the downloads**.
3. Descarga **Spanish Deck - Free Edition** (107 kB).
4. Guarda el ZIP como:

   ```
   games/truco/assets/_src/jcanabal_free.zip
   ```

5. Ejecuta:

   ```bash
   python tools/import_jcanabal.py
   ```

El importador descomprime el pack, detecta palo y rango por el nombre del
archivo y deja las cartas como `{palo}_{rango:02d}.png`. Si algo no se puede
identificar, lo lista para renombrarlo a mano.

## Licencia

Gratis para usar y modificar en proyectos digitales (comerciales o no).
**Crédito obligatorio en proyectos comerciales.** No se puede redistribuir el
arte como pack independiente. Ver `../CREDITS.md`.
