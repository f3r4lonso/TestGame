const WARNING_MS = 150;
const STEP_MS = 240;
const STRIKE_MS = 320;
const RINGS = 6;
const LAG_MS = 32;

// Cada tramo ondula perpendicularmente al avance y termina en el centro exacto.
function course(cells) {
  const [origin, ...steps] = cells.map((cell) => cell.getBoundingClientRect());
  const frames = [{ transform: 'translate(0px, 0px)' }];
  let x = 0;
  let y = 0;
  for (const step of steps) {
    const dx = step.left - origin.left - x;
    const dy = step.top - origin.top - y;
    for (const [t, bend] of [[0.25, 0.08], [0.5, 0], [0.75, -0.08], [1, 0]]) {
      frames.push({ transform: `translate(${x + dx * t - dy * bend}px, ${y + dy * t + dx * bend}px)` });
    }
    x += dx;
    y += dy;
  }
  return frames;
}

export async function animateWorm(board, preview, signal) {
  const { worm, path, captured } = preview;
  if (!path.length || signal?.aborted || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tiles = board.querySelectorAll('.board-tile');
  const cells = [worm, ...path].map((cell) => tiles[cell]);
  const head = cells[0]?.querySelector('.worm-marker');
  if (!head?.animate || cells.some((cell) => !cell)) return;

  const frames = course(cells);
  const travel = path.length * STEP_MS;
  const arrival = WARNING_MS + travel;
  const animations = [];
  const effects = [];
  function play(element, keyframes, duration, delay = 0) {
    animations.push(element.animate(keyframes, { duration, delay, fill: 'both' }));
  }
  function effect(cell, size, layer, background) {
    const node = document.createElement('span');
    node.setAttribute('aria-hidden', 'true');
    Object.assign(node.style, {
      position: 'absolute', inset: '0', margin: 'auto', pointerEvents: 'none',
      width: `${size}%`, height: `${size}%`, zIndex: layer, background,
      imageRendering: 'pixelated', borderRadius: '50%',
    });
    cell.append(node);
    effects.push(node);
    return node;
  }
  function sprite(name) {
    return `center / contain no-repeat url("./assets/worm/${name}.png")`;
  }
  function cancel() {
    for (const animation of animations) animation.cancel();
  }

  signal?.addEventListener('abort', cancel, { once: true });
  try {
    play(head, { scale: [1, 0.85, 1.06, 1], zIndex: ['10', '10'] }, WARNING_MS);
    play(head, frames, travel, WARNING_MS);
    for (let i = 1; i <= RINGS; i++) {
      const ring = effect(cells[0], 76 - i * 6, 10 - i,
        'radial-gradient(circle at 42% 35%, #f5bc63, #a7582e 48%, #53291e 55%, #dc9149 64%, #371e1c 68%)');
      play(ring, frames, travel, WARNING_MS + i * LAG_MS);
    }
    cells.forEach((cell, index) => {
      const wave = effect(cell, 130, 3, sprite('sand-wave'));
      play(wave, { opacity: [0, 1, 0], scale: [0.5, 1, 1.3] }, STEP_MS + WARNING_MS, index * STEP_MS);
    });
    if (captured !== null) {
      const target = cells.at(-1);
      const burst = effect(target, 155, 11, sprite('sand-burst'));
      const strike = effect(target, 115, 12, sprite('worm-strike'));
      play(burst, { opacity: [0, 1, 0], scale: [0.5, 1, 1.4] }, STRIKE_MS, arrival);
      play(strike, { opacity: [0, 1, 1, 1], scale: [0.7, 1.3, 1.1, 1] }, STRIKE_MS, arrival);
      const pawn = target.querySelector(`.piece[data-player="${captured}"]`);
      if (pawn) play(pawn, { scale: [1, 1.2, 0], opacity: [1, 1, 0] }, STRIKE_MS, arrival);
    }
    await Promise.allSettled(animations.map((animation) => animation.finished));
  } finally {
    signal?.removeEventListener('abort', cancel);
    cancel();
    for (const node of effects) node.remove();
  }
}
