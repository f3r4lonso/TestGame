// Las ondas de los dos temas, una sobre otra. El ancho va en pulsos: si los golpes coinciden en
// vertical, los platos están cuadrados.
const BEATS = 10;
const COLUMN = 3; // ancho de cada barra, en píxeles

export function createWaves(canvas, decks, colors) {
  const pen = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  new ResizeObserver(([entry]) => {
    const scale = Math.min(2, devicePixelRatio || 1);
    ({ width, height } = entry.contentRect);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  }).observe(canvas);

  function drawDeck(deck, color, top, tall) {
    if (!deck.track) return;
    const beatSeconds = deck.beatSeconds();
    const now = deck.position();
    const secondsPerPixel = (BEATS * beatSeconds) / width;
    const from = now - (width / 2) * secondsPerPixel;
    const middle = top + tall / 2;

    const firstBeat = Math.ceil((from - deck.track.first) / beatSeconds);
    for (let beat = firstBeat; ; beat++) {
      const x = (deck.track.first + beat * beatSeconds - from) / secondsPerPixel;
      if (x > width) break;
      if (beat < 0) continue;
      const bar = beat % 4 === 0;
      pen.fillStyle = bar ? colors.bar : colors.beat;
      pen.fillRect(Math.round(x), top, bar ? 3 : 1, tall);
    }
    pen.fillStyle = color;
    // Barras pegadas al tema, no a la pantalla: así no tiemblan al pasar.
    const size = COLUMN * secondsPerPixel;
    for (let i = Math.floor(from / size); i * size < from + width * secondsPerPixel; i++) {
      if (i < 0 || i * size > deck.duration) continue;
      let peak = 0;
      for (let k = 0; k < 3; k++) peak = Math.max(peak, deck.peakAt((i + k / 3) * size));
      const tallBar = Math.max(2, peak ** 0.8 * tall * 0.94);
      pen.fillRect((i * size - from) / secondsPerPixel, middle - tallBar / 2, COLUMN - 1, tallBar);
    }
  }

  return function draw() {
    if (!width) return;
    pen.clearRect(0, 0, width, height);
    const tall = (height - 4) / 2;
    decks.forEach((deck, i) => drawDeck(deck, colors.decks[i], i * (tall + 4), tall));
    pen.fillStyle = colors.head;
    pen.fillRect(Math.round(width / 2) - 1.5, 0, 3, height);
  };
}
