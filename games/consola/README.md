# La consola de DJ Gengis

Se abre con «Tocar la consola», en la cabina de DJ Gengis del salón. Dos platos con los temas de Ariel, mezclador y una
banda de cuatro instrumentos que se toca, se graba y se repite. Sin dependencias.

| Archivo                             | Qué hace                                                  |
| ----------------------------------- | --------------------------------------------------------- |
| `main.js`                           | Monta los mandos y los conecta                            |
| `deck.js`                           | Un plato: carga, Play, Cue, Sync, Loop, saltos y scratch  |
| `deck-core.js`, `deck-worklet.js`   | El plato muestra a muestra, en el hilo de audio           |
| `clock.js`                          | El pulso común y cómo casan dos temas de tempo distinto   |
| `mixer.js`                          | Ecualizador, filtro, volumen, eco, crossfader y limitador |
| `instruments.js`                    | Batería, bajo, teclas y efectos, sintetizados             |
| `rhythms.js`, `band.js`             | Los ritmos de la casa y la grabadora de dos compases      |
| `controls.js`, `waves.js`, `art.js` | Ruedas y reguladores, ondas y dibujos                     |
| `tracks.js`                         | Tempo, primer pulso y tonalidad de cada tema              |

- **Pulso:** el primer plato que suena marca el tempo. Con Sync, el otro entra en el compás y se corrige solo. Un ritmo sin
  platos sonando pone su propio tempo.
- **Afinación:** bajo y teclas usan la escala menor del tema que más se oye, a su velocidad.
- **Teclado:** Q W E R A S D F son los pads, 1 a 4 eligen instrumento, Z y M son los Play.
- **Un tema nuevo** necesita, además de lo que pide `games/portal/README.md`, sus medidas en `tracks.js`.
