# Herramientas del salón

## `build-pokedex.mjs`

Genera los datos estáticos de la Pokédex de Pablo (la que se abre desde la caja de objetos perdidos) en
`games/portal/pokedex/data/`:

- `index.json`: total, los 18 tipos con su nombre en español y, por especie, número, nombre, tipos y
  generación.
- `gen-1.json` … `gen-9.json`: ficha por especie (categoría, altura en metros, peso en kilos,
  descripción, habilidades y evoluciones por etapas).

Se ejecuta con `npm run pokedex:build`. Solo consulta `https://pokeapi.co/api/v2` (nunca imágenes), con
8 peticiones a la vez como máximo y reintentos con espera creciente. Guarda cada respuesta en
`salon-pokedex-cache`, dentro del directorio temporal del sistema, así que repetirlo no hace peticiones.
Borra esa carpeta para forzar datos nuevos. No envía datos personales.

Todo se escribe al final y de golpe. Si falta una especie o un dato no cuadra, sale con código 1 y no
toca los archivos ya versionados. Si falta un texto en español se omite ese dato, sin mezclar idiomas
(el nombre propio cae al inglés oficial). La salida es estable: repetirlo con los mismos datos no
cambia nada.

**Cuándo repetirlo:** cuando salgan especies nuevas. Hay que subir `TOTAL` y los números por generación
en `tests/portal/pokedex.test.mjs`.

**Origen de los datos:** [PokéAPI](https://pokeapi.co).

**Derechos:** Pokémon es marca de Nintendo, Creatures y GAME FREAK. Esta función es un añadido de
aficionados, sin carácter oficial. Publicarla es decisión de la persona propietaria del sitio.
