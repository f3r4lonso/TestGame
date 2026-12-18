# Créditos y licencias — Truco

La mesa usa los **40 frentes del proyecto `cartas-espanolas`**, copiados de
`salida/cartas/` a `cards/cartas-espanolas/`, excepto el 3 de copas, sustituido
por la imagen aportada con tres copas en vertical y ajustado a 638 × 928.
Los 40 frentes llevan un marco exterior continuo con esquinas transparentes.
El marco interior tiene pintas arriba y abajo: oros sin cortes, copas con uno,
espadas con dos y bastos con tres. El dorso procede
de `pixel-wikimedia`. Las licencias de los otros paquetes que se describen
a continuación no se aplican a los 40 frentes.

---

## 1. `pixel-wikimedia` (generada en este repo)

- **Obra original:** «Baraja española completa», de **Basquetteur**, a partir
  del trabajo de **Germarquezm**.
- **Fuente:** Wikimedia Commons
  <https://commons.wikimedia.org/wiki/File:Baraja_espa%C3%B1ola_completa.png>
- **Licencia:** **CC BY-SA 3.0**
  <https://creativecommons.org/licenses/by-sa/3.0/>
- **Modificaciones:** recorte de la hoja original, reducción a 73×113 px y
  paleta de 32 colores (ver `tools/build_deck.py`).
- **Licencia de esta adaptación:** **CC BY-SA 3.0** (ShareAlike).

Texto de atribución listo para copiar:

```
Naipes: adaptación pixel art de «Baraja española completa» de Basquetteur,
a partir del trabajo de Germarquezm (Wikimedia Commons).
Licencia: CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
Modificaciones: recorte, reducción a 73×113 px y paleta de 32 colores.
```

> Si distribuyes el juego, las cartas de `pixel-wikimedia` deben seguir
> siendo CC BY-SA 3.0. Esto **no** obliga a abrir el código del juego, solo
> el arte derivado de estas cartas.

---

## 2. `jcanabal` (pack externo)

- **Obra:** «Spanish Deck - Pixel Art», de **jcanabal**
  <https://jcanabal.itch.io/spanish-deck-pixel-art>
- **Licencia:** gratuita para usar y modificar en proyectos digitales
  (comerciales o no). **Crédito obligatorio en proyectos comerciales.**
- **Restricción:** no se puede redistribuir ni vender el arte (original o
  modificado) como pack de assets independiente.
- La **Free Edition** trae 40 cartas + reverso. La *Complete Edition* (1 USD)
  añade 8s, 9s, joker y reversos extra.

Texto de atribución:

```
Naipes: "Spanish Deck - Pixel Art" de jcanabal (itch.io).
https://jcanabal.itch.io/spanish-deck-pixel-art
```

---

## Código

El código del juego y las herramientas de este repositorio son del proyecto
(`TestGame`). No están cubiertos por las licencias del arte.
