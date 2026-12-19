import { test, expect } from '@playwright/test';

// Variables disponibles dentro de page.evaluate en la página del juego.
/* global document, PointerEvent, canvas, ctx, W, H, DPR, STEP, FRUITS, fruits, score,
          draw, updateFruits, updateTrail, trail:writable */
test('Fruit Ninja: la cola queda detrás y solo corta el movimiento nuevo', async ({ page }) => {
  await page.goto('/games/fruitninja/index.html');
  const result = await page.evaluate(() => {
    // Un único turno de JS: ningún frame externo envejece la estela.
    document.querySelector('#btn-play').click();
    fruits.length = 0;
    const rect = canvas.getBoundingClientRect();
    const pointer = (type, x) => canvas.dispatchEvent(new PointerEvent(type, {
      pointerId: 1, buttons: 1,
      clientX: rect.left + x * rect.width / W,
      clientY: rect.top + 200 * rect.height / H,
    }));
    const pixel = () => [...ctx.getImageData(200 * DPR, 200 * DPR, 1, 1).data];
    draw();
    const backgroundPixel = pixel();
    pointer('pointerdown', 100);
    pointer('pointermove', 200);
    pointer('pointermove', 300);
    pointer('pointermove', 600);
    updateFruits(STEP);
    updateTrail();
    draw();
    const tail = pixel();

    const type = FRUITS.find(f => f.key === 'manzana');
    const apple = { type, x: 200, y: 200, radius: 30, vx: 0, vy: 0, angle: 0, spin: 0 };
    fruits.push(apple);
    draw();
    const overlap = pixel();
    const saved = trail;
    trail = [];
    draw();
    const alone = pixel();
    trail = saved;

    const state = () => ({ intact: fruits.includes(apple), score });
    updateFruits(STEP);
    const before = state();
    pointer('pointermove', 100);
    updateFruits(STEP);
    return { backgroundPixel, tail, overlap, alone, before, after: state(), points: type.points };
  });
  expect(result.tail).not.toEqual(result.backgroundPixel);
  expect.soft(result.overlap, 'La fruta tapa la estela').toEqual(result.alone);
  expect.soft(result.before, 'La cola no corta').toEqual({ intact: true, score: 0 });
  expect(result.after.score - result.before.score, 'El tajo directo puntúa').toBe(result.points);
  expect(result.after.intact).toBe(false);
});
