# Librerías de terceros (IA de los juegos)

| Carpeta | Librería | Versión | Licencia | Uso |
|---|---|---|---|---|
| `stockfish/` | [Stockfish.js](https://github.com/nmrugg/stockfish.js) (`stockfish` en npm), build `lite-single` (WASM, 1 hilo) | 19.0.1 | GPL-3.0 (ver `stockfish/Copying.txt`) | IA del **ajedrez** |
| `rapid-draughts/` | [rapid-draughts](https://github.com/loks0n/rapid-draughts) | 1.0.6 | MIT (ver `rapid-draughts/LICENSE`) | Reglas e IA de las **damas** (inglesas) |
| `three/` | [three.js](https://threejs.org) (`three` en npm), `build/three.module.js` + `build/three.core.js` sin modificar | 0.187.0 | MIT (ver `three/LICENSE`) | Gráficos 3D de **Senda Eterna 3D** |

`rapid-draughts.iife.js` es el paquete npm original empaquetado con esbuild como script clásico
(`window.RapidDraughts`), para poder usarlo sin bundler en la página y dentro de un Worker.

## Go

No existe una IA de Go lista para navegador en npm, así que `games/go/engine.js` es un motor propio
(Monte Carlo Tree Search / UCT con simulaciones heurísticas), sin dependencias.

## Nota sobre Stockfish y la licencia GPL-3.0

Stockfish se distribuye bajo GPL-3.0. Si publicas el juego (por ejemplo en GitHub Pages) incluyes sus
binarios, así que conviene mantener `Copying.txt` junto a ellos y enlazar al código fuente
(<https://github.com/nmrugg/stockfish.js> y <https://github.com/official-stockfish/Stockfish>).

## Cómo ejecutar

Las IAs usan Web Workers, que los navegadores no permiten desde `file://`. Sirve la carpeta con
cualquier servidor estático, por ejemplo `npx serve .` desde la raíz del proyecto.
Si abres con `file://`, damas y Go calculan en el hilo principal (más lento) y el ajedrez usa un
minimax básico de respaldo.
