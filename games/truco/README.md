# Truco contra el jefe

La mesa en `index.html` usa las 40 cartas de `assets/cards/cartas-espanolas/`
del proyecto `cartas-espanolas`. Conserva los valores de `data/deck.json`
y el dorso anterior. `preview.html` muestra la baraja pixel art de referencia.
El [motor y el bot](truquito/README.md) proceden de Truquito.

## Baraja de referencia

Assets de la baraja para el **Truco** argentino (40 cartas: 1–7 y 10–12 de
oros, copas, espadas y bastos).

## Contenido

```
games/truco/
  assets/
    cards/
      pixel-wikimedia/       48 cartas + back + blank (73×113, 1x)
      pixel-wikimedia@4x/    mismas cartas a 292×452 (4x, nearest)
      jcanabal/              pack externo (ver instrucciones abajo)
    _src/                    material de origen y descargas temporales
    CREDITS.md               licencias y atribución
  data/
    deck.json                datos de las 48 cartas + orden de Truco + envido
  tools/
    build_deck.py            regenera pixel-wikimedia desde el PNG original
    import_jcanabal.py       importa y renombra el ZIP de jcanabal
    make_preview.py          genera preview.html
  preview.html               vista previa visual de la baraja
```

## Regenerar la baraja de Wikimedia

```bash
python tools/build_deck.py
```

Descarga el origen (si no lo tienes):

```bash
curl -L -o assets/_src/baraja_completa.png \
  "https://upload.wikimedia.org/wikipedia/commons/e/e0/Baraja_espa%C3%B1ola_completa.png"
```

Salida: 48 cartas (1–12 de cada palo) + `back.png` + `blank.png` + un
spritesheet `deck.png`. El Truco usa solo 40; las 8 y 9 quedan marcadas con
`"inTrucoDeck": false` en `data/deck.json`.

## Baraja de jcanabal

El pack es gratis, pero este entorno **no puede descargarlo** porque la red
bloquea el CDN de itch.io. Para incorporarlo:

1. Abre <https://jcanabal.itch.io/spanish-deck-pixel-art>.
2. Pulsa **Download Now → No thanks, just take me to the downloads**.
3. Descarga **Spanish Deck - Free Edition**.
4. Guarda el ZIP como `assets/_src/jcanabal_free.zip`.
5. Ejecuta:

```bash
python tools/import_jcanabal.py
```

El script descomprime, detecta palo y rango por el nombre del archivo y deja
las cartas como `assets/cards/jcanabal/{palo}_{rango}.png`. Si algún archivo
no se puede mapear, lo reporta para ajustarlo a mano.

## Uso en web

```html
<img
  src="assets/cards/pixel-wikimedia/oros_01.png"
  alt="As de oros"
  style="image-rendering: pixelated; width: 146px;"
/>
```

`image-rendering: pixelated` mantiene los píxeles nítidos al escalar.

## Orden de fuerza en Truco (mayor → menor)

1. 1 de espadas
2. 1 de bastos
3. 7 de espadas
4. 7 de oros
5. 3
6. 2
7. 1 de oros / 1 de copas (empatan)
8. 12 (rey)
9. 11 (caballo)
10. 10 (sota)
11. 7 de copas / 7 de bastos (empatan)
12. 6
13. 5
14. 4

## Licencias

Ver `assets/CREDITS.md`. Resumen:

| Baraja            | Licencia         | Atribución     | ShareAlike        |
| ----------------- | ---------------- | -------------- | ----------------- |
| `pixel-wikimedia` | CC BY-SA 3.0     | Sí             | Sí (solo el arte) |
| `jcanabal`        | Gratis + crédito | Sí (comercial) | No                |
