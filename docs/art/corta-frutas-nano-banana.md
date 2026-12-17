# Corta Frutas — prompts para Gemini (Nano Banana)

Brief de arte para reemplazar los emojis de `games/fruitninja/game.js` por sprites dibujados.
Tres imágenes: hoja de frutas, hoja de efectos y portada.

## Cómo usarlo

1. Abre Gemini con generación de imágenes (Nano Banana / Gemini 2.5 Flash Image).
2. Pega un prompt, elige la proporción que indica cada bloque y genera.
3. Itera en la misma conversación: «mantén exactamente el estilo, sube el grosor del contorno», «haz la sandía más legible a tamaño pequeño».
4. Nano Banana no entrega alfa fiable: los prompts piden **fondo magenta puro `#FF00FF`** para recortarlo después (ver postproceso).
5. Genera primero la hoja de frutas y úsala como **imagen de referencia** para la de efectos y la portada, así se mantiene el estilo.

---

## 1. Hoja de frutas (proporción 2:3)

```text
Genera una hoja de sprites para un juego arcade de cortar frutas, con estética de cartel de salón recreativo pintado a mano.

FONDO: magenta puro #FF00FF, plano y uniforme, sin degradados ni sombras; se usará para recortar. No dibujes cuadrícula, marcos, etiquetas ni texto.

ESTILO: ilustración vectorial plana y serigráfica. Formas gordas, simples y legibles; contorno uniforme de color tinta #201744 de unos 6–8 px; rellenos sólidos de un solo tono por zona. Sin degradados, sin brillos, sin neón, sin glow, sin 3D, sin fotorrealismo y sin aspecto de emoji. Iluminación frontal plana. Cada pieza debe reconocerse a 48 px por su silueta y su color.

PALETA: tinta #201744, crema #fff1d2, mostaza #f7c23c, tomate #e9472f, pared #1b8487, moqueta #33246b, más el color natural de cada fruta. Máximo 5 tintas por sprite, como un cartel de feria.

COMPOSICIÓN: lienzo vertical 2:3 (1024 × 1536 px). Cuadrícula regular de 4 columnas × 6 filas, celdas de 256 × 256 px, cada sprite centrado y con margen transparente. No dibujes las líneas de la cuadrícula.

FILAS, una fruta por fila:
1. Manzana roja con hoja verde y tallo grueso.
2. Pera verde-amarilla pálida.
3. Naranja con gajos insinuados.
4. Sandía: corteza verde, pulpa roja y pepitas negras.
5. Racimo de uvas moradas.
6. Bomba: esfera negra, mecha de cuerda y chispa mostaza.

COLUMNAS:
1. Pieza entera, de frente.
2. Mitad izquierda con la cara del corte visible: pulpa, semillas y borde.
3. Mitad derecha con la cara del corte visible.
4. Salpicadura de jugo de esa fruta: 4–6 gotas planas, mismas reglas de estilo.

BOMBA: columna 1 entera; columna 2 con la mecha encendida; columna 3 con una explosión simple de 6–8 puntas; columna 4 con una nube de humo redonda.

RESTRICCIONES: sin texto, números, logotipos ni marcas de agua. Mismo grosor de línea, misma paleta y mismo nivel de detalle en todas las piezas. Exagera hojas, tallos y semillas para que parezcan de cartel, no frutas genéricas.
```

---

## 2. Hoja de efectos (proporción 1:1)

```text
Genera una hoja de efectos para el mismo juego arcade de cortar frutas y en exactamente el mismo estilo de cartel serigráfico plano que la hoja de frutas de referencia.

FONDO: magenta puro #FF00FF, plano y uniforme, sin degradados ni sombras. Sin cuadrícula visible, sin marcos, sin texto.

ESTILO: contorno uniforme tinta #201744, rellenos sólidos, sin degradados, sin brillos, sin neón, sin glow, sin 3D, sin desenfoque. Paleta: tinta #201744, crema #fff1d2, mostaza #f7c23c, tomate #e9472f, pared #1b8487, moqueta #33246b.

COMPOSICIÓN: lienzo cuadrado 1:1 (1024 × 1024 px), cuadrícula de 4 columnas × 4 filas, celdas de 256 × 256 px, cada pieza centrada.

16 PIEZAS:
- 3 estelas de corte curvas: cuerpo blanco hueso #fff1d2 con borde tinta, extremos afilados, forma irregular de pincel, sin desenfoque. Tres curvaturas distintas.
- 4 gotas de jugo: dos pequeñas, una mediana y una grande, con brillo plano opcional.
- 3 destellos de impacto de 6–8 puntas, mostaza y crema.
- 3 chispas de mecha, mostaza y tomate.
- 3 salpicaduras pequeñas de jugo, en racimo.

Sin texto, números, logotipos ni marcas de agua. Todas las piezas con el mismo grosor de línea y el mismo nivel de detalle.
```

---

## 3. Portada del juego (proporción 3:2)

```text
Genera una portada para "Corta Frutas", un arcade de cortar frutas, en el mismo estilo de cartel serigráfico plano que la hoja de sprites de referencia.

ESCENA: manzana, pera, naranja, sandía y racimo de uvas volando en arco por la parte central, una estela de corte blanca hueso #fff1d2 con borde tinta cruzando la escena de izquierda a derecha, y una bomba negra con mecha encendida en un lateral. Algunas gotas de jugo salpicando.

FONDO: moqueta #33246b con patrón geométrico plano de rombos, y una franja de pared #1b8487 arriba. Sin degradados decorativos ni neón.

ESTILO: vectorial plano, contorno grueso tinta #201744, paleta limitada, iluminación frontal, sin 3D, sin fotorrealismo, sin sombras difusas. Composición dinámica y legible en miniatura.

FORMATO: 3:2 (1536 × 1024 px). Sin texto, letras, logotipos ni marcas de agua.
```

---

## 4. Plan B: una fruta por imagen (proporción 1:1)

Si la hoja de 24 sprites sale desordenada, genera cada fruta por separado y mantén la referencia de estilo:

```text
Genera una hoja de 4 sprites de [MANZANA / PERA / NARANJA / SANDÍA / UVAS / BOMBA] para un juego arcade de cortar frutas, en el mismo estilo de cartel serigráfico plano que la imagen de referencia.

FONDO: magenta puro #FF00FF, plano, sin sombras. Sin cuadrícula, sin texto.

COMPOSICIÓN: lienzo cuadrado 1:1, cuadrícula de 2 × 2, celdas de 512 × 512 px:
1. Pieza entera, de frente.
2. Mitad izquierda con la cara del corte visible.
3. Mitad derecha con la cara del corte visible.
4. Salpicadura de jugo de esa fruta, 4–6 gotas planas.

ESTILO: contorno uniforme tinta #201744 de 6–8 px, rellenos sólidos, sin degradados, sin brillos, sin neón, sin 3D, sin emoji. Paleta limitada a tinta #201744, crema #fff1d2, mostaza #f7c23c, tomate #e9472f y el color natural de la fruta. Legible a 48 px.
```

Cambia `[MANZANA / PERA / ...]` por la fruta de cada iteración.

---

## 5. Versión en inglés (si Nano Banana se lía con el español)

```text
Generate a sprite sheet for a fruit-slicing arcade game, styled like a hand-painted neighbourhood arcade poster.

BACKGROUND: solid pure magenta #FF00FF, flat and even, no gradients or shadows; it will be keyed out. Do not draw grid lines, frames, labels or text.

STYLE: flat screen-printed vector illustration. Chunky, simple, readable shapes with a uniform ink outline #201744 about 6–8 px thick and solid single-tone fills. No gradients, gloss, neon, glow, 3D, photorealism or emoji look. Flat front lighting. Every piece must read at 48 px by silhouette and colour alone.

PALETTE: ink #201744, cream #fff1d2, mustard #f7c23c, tomato #e9472f, wall #1b8487, carpet #33246b, plus each fruit's natural colour. Max 5 inks per sprite.

LAYOUT: 2:3 portrait canvas (1024 × 1536 px), regular 4-column × 6-row grid, 256 × 256 px cells, each sprite centred with padding. Do not draw the grid lines.

ROWS, one fruit per row: red apple with green leaf and thick stem; pale yellow-green pear; orange with hinted segments; watermelon with green rind, red flesh and black seeds; bunch of purple grapes; black bomb with rope fuse and mustard spark.

COLUMNS: whole piece front view; left half showing the cut face; right half showing the cut face; juice splash with 4–6 flat droplets.

BOMB: column 1 whole, column 2 lit fuse, column 3 simple 6–8-point explosion, column 4 round smoke puff.

No text, numbers, logos or watermarks. Same line weight, palette and detail level across every piece. Exaggerate leaves, stems and seeds so they look like poster art, not generic fruit.
```

---

## 6. Postproceso

### Quitar el magenta

Con ImageMagick:

```powershell
magick hoja.png -fuzz 8% -transparent "#FF00FF" hoja-alfa.png
```

Si quedan bordes rosados, sube el `-fuzz` poco a poco o usa el descontaminado de Photopea/GIMP.

### Cortar la cuadrícula

Hoja de frutas (4 × 6):

```powershell
magick hoja-alfa.png -crop 4x6@ +repage +adjoin fruta_%d.png
```

Hoja de efectos (4 × 4):

```powershell
magick efectos-alfa.png -crop 4x4@ +repage +adjoin efecto_%d.png
```

### Nombres recomendados

```text
games/fruitninja/assets/sprites/
  manzana_entera.png      manzana_mitad_a.png      manzana_mitad_b.png      manzana_jugo.png
  pera_entera.png         pera_mitad_a.png         pera_mitad_b.png         pera_jugo.png
  naranja_entera.png      naranja_mitad_a.png      naranja_mitad_b.png      naranja_jugo.png
  sandia_entera.png       sandia_mitad_a.png       sandia_mitad_b.png       sandia_jugo.png
  uvas_entera.png         uvas_mitad_a.png         uvas_mitad_b.png         uvas_jugo.png
  bomba_entera.png        bomba_mecha.png          bomba_explosion.png      bomba_humo.png
  estela_a.png            estela_b.png             estela_c.png
  gota_s.png              gota_m.png               gota_l.png
  destello.png            chispa.png               salpicadura.png
```

Exporta también una versión a la mitad de resolución si el canvas va justo de memoria.

---

## 7. Integración en el juego

- En `games/fruitninja/game.js`, cambia `ctx.fillText(f.name, 0, 0)` por `ctx.drawImage(...)` con el sprite correspondiente, manteniendo `f.angle` y `f.radius`.
- Añade `sprite`, `halfA`, `halfB` y `juice` a cada entrada de `FRUITS` y elimina los emojis.
- Al cortar, en lugar de borrar la fruta, crea dos mitades que salen despedidas y se desvanecen.
- Usa las gotas de la hoja de efectos en `createParticles`.
- La estela actual se puede mantener dibujada por código, pero con color crema `#fff1d2` y borde tinta; si usas sprite, alterna `estela_a/b/c`.

## 8. Checklist antes de dar el arte por bueno

- [ ] Sin emojis, sin texto y sin fondo tras el recorte.
- [ ] Contorno tinta uniforme y paleta limitada en todas las piezas.
- [ ] Cada fruta se distingue a 48 px por silueta y color.
- [ ] Mitades con cara de corte creíble (pulpa, semillas, borde).
- [ ] La bomba se lee como peligro y no como fruta.
- [ ] Estela y salpicaduras funcionan sobre fondo oscuro.
- [ ] Assets con nombres estables y sin duplicados.
