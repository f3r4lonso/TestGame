import { expect, test } from '@playwright/test';

const local = '/games/chess/index.html';
const online = '/games/chess/online.html';
const style = (page) => page.getByLabel('Estilo de piezas');

for (const viewport of [
  { width: 360, height: 640 },
  { width: 667, height: 375 },
]) {
  test(`todas las casillas reciben toques a ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(local);
    const board = page.locator('#board');
    await expect(board).toBeVisible();
    const blocked = await board.evaluate((canvas) => {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      const squares = [];
      for (let rank = 0; rank < 8; rank++) {
        for (let file = 0; file < 8; file++) {
          const x = left + (width * (file + 0.5)) / 8;
          const y = top + (height * (rank + 0.5)) / 8;
          if (canvas.ownerDocument.elementFromPoint(x, y) !== canvas) {
            squares.push(`${'abcdefgh'[file]}${8 - rank}`);
          }
        }
      }
      return squares;
    });
    expect(blocked).toEqual([]);
  });
}

async function clickSquare(canvas, file, rank) {
  const { width, height } = await canvas.boundingBox();
  await canvas.click({
    position: { x: (width * (file + 0.5)) / 8, y: (height * (8.5 - rank)) / 8 },
  });
}

test('cambia el arte local con la partida en curso y recuerda el estilo', async ({ page }) => {
  await page.goto(local);
  const selector = style(page);
  await expect(selector).toHaveValue('clasico');
  await page.locator('#game-mode').selectOption('pvp');
  const board = page.locator('#board');
  await clickSquare(board, 4, 2);
  await clickSquare(board, 4, 4);
  await expect(page.locator('#turn-text')).toContainText('Negras');

  const readSquares = () =>
    board.evaluate((canvas) => {
      const ctx = canvas.getContext('2d');
      return [2, 4].map((rank) => {
        const pixels = ctx.getImageData(280, (8 - rank) * 70, 70, 70).data;
        const colors = new Set();
        let hash = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
          hash = (Math.imul(hash, 31) + pixels[i] + 3 * pixels[i + 1] + 7 * pixels[i + 2]) | 0;
        }
        return { colors: colors.size, hash };
      });
    });
  await expect.poll(async () => (await readSquares())[1].colors).toBeGreaterThan(30);
  const [empty, pawn] = await readSquares();
  const loaded = page.waitForResponse('**/assets/pieces/cielo-e-infierno/wp.png');
  await selector.selectOption('cielo-e-infierno');
  expect((await loaded).ok()).toBe(true);
  await expect.poll(async () => (await readSquares())[1].hash).not.toBe(pawn.hash);
  expect((await readSquares())[0]).toEqual(empty);
  await expect(page.locator('#turn-text')).toContainText('Negras');
  await page.reload();
  await expect(selector).toHaveValue('cielo-e-infierno');
});

test('el estilo online se puede elegir en la sala y no cambia el tablero del rival', async ({
  page,
  browser,
}) => {
  await page.goto(online);
  await style(page).selectOption('elfos-y-orcos');
  await page.getByRole('button', { name: 'Crear sala privada' }).click();
  const invite = page.getByLabel('Enlace para tu rival');
  await expect(invite).not.toHaveValue('');
  const rival = await browser.newContext();
  try {
    const black = await rival.newPage();
    await black.goto(await invite.inputValue());
    await expect(style(black)).toHaveValue('clasico');
    await black.getByRole('button', { name: 'Entrar a la partida' }).click();
    const whitePawn = page.getByRole('button', { name: 'e2: peón (Blancas)' });
    await expect(whitePawn.locator('img')).toHaveAttribute('src', /elfos-y-orcos\/wp\.png$/);
    await expect(page.getByRole('status').first()).toContainText('Es tu turno');
    await whitePawn.click();
    await style(page).selectOption('cielo-e-infierno');
    await page.getByRole('button', { name: 'e4: vacía' }).click();

    const movedPawn = 'e4: peón (Blancas)';
    await expect(page.getByRole('button', { name: movedPawn }).locator('img')).toHaveAttribute(
      'src',
      /cielo-e-infierno\/wp\.png$/,
    );
    const rivalPawn = black.getByRole('button', { name: movedPawn }).locator('img');
    await expect(rivalPawn).toHaveAttribute('src', /clasico\/wp\.png$/);
    await expect.poll(() => rivalPawn.evaluate((img) => img.naturalWidth)).toBe(192);
  } finally {
    await rival.close();
  }
});
