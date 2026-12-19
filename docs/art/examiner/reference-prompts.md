# The Examiner: prompts de referencia (Nano Banana 3)

Modelo: `google/gemini-nano-banana-3`, aspecto 16:9, resolución 2K.
Salida: `docs/art/examiner/reference/<nombre>.png`.
Orden: primero estas seis; después los retratos, usando `steiner-sheet` como imagen de referencia.

## Estilo común (se añade al final de cada prompt)

> Style: dark moody 16-bit era pixel art (SNES/Genesis visual novel), crisp 1px pixel edges, limited palette of about 20
> colors, dark wood, deep ink-purple #201744 shadows, sickly green-amber lamplight, no gradients, no blur, no neon, no
> anti-aliasing smoothing.

## 1. `steiner-sheet`

Character reference sheet for a sinister satirical caricature of the historical educator Rudolf Steiner as a villain
teacher in a dark visual novel. Show the same character in three full-body views side by side on a flat dark
background: front, three-quarter and side profile. Tall, gaunt, stiff posture, dark swept-back hair, thick dark
moustache, deep-set cold dark eyes, round severe expression, long black frock coat, vest, white high collar, bow tie,
holding a long wooden ruler. Menacing, uncanny, aloof. Clean model-sheet layout, labeled-free.

## 2. `student-ref`

Reference sheet for a faceless student player character in a dark visual novel: only shown from behind and in close-up
of hands, shoulders and backpack, never the face. Views: back view of a small kid with a backpack, close-up of two
small hands on a wooden desk, a hand held out palm up, shoulders hunched in fear. Plain school sweater. Model-sheet
layout.

## 3. `classroom-ref`

Environment reference for a dark old Swiss alpine school classroom at night: dark wood paneling, tall windows showing
black mountains and snow, one hanging lamp casting greenish amber light on a single lonely desk in the center, a big
blackboard on the back wall, shelves with old books, wooden floor. Show the classroom wide, plus three small inset
variants of the blackboard wall: with math formulas, with physics diagrams (pendulum, inclined plane), with chemistry
molecules and test tubes.

## 4. `palette-style`

Palette and style guide sheet for a dark 16-bit pixel art game: a row of about 20 color swatches (deep ink purple
#201744, near black, dark wood browns, sickly green lamplight, amber lamp, dull red for danger, bone cream, muted
teal), and under it a small sample scene (a desk under a lamp in a dark classroom) painted with exactly those colors,
in crisp pixel art with no gradients. Neat design-board layout. No readable text.

## 5. `ui-kit`

UI kit sheet for a dark 16-bit visual novel, pixel art on a flat dark background: a wooden dialogue text box frame,
four answer buttons in states (normal, pressed, disabled), two health bars with pixel hearts (full and empty), small
subject icons (pi symbol, atom, chemistry flask), a small continue arrow, a cursor. Dark wood and ink purple with
amber accents. Neat grid layout. No readable text.

## 6. `props-ref`

Props reference sheet in dark 16-bit pixel art, items on a flat dark background in a neat grid: a long wooden
teacher's ruler, a huge heavy closed old book, a chalkboard eraser, a stick of chalk, a comical toupee wig, a wooden
chair, a messy chalk-and-crumb cake pie, a necktie, a pair of round glasses, an old brass desk lamp.

## Después (necesitan `steiner-sheet` como referencia)

- `steiner-expressions`: rejilla de 6 retratos de 96 x 96: neutral, cold smile, angry, furious, humiliated (wig
  crooked), broken (wild hair, shaking).
