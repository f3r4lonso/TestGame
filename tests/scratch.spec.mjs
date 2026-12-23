import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers.mjs';

test('prueba de scratch: el disco suena, sigue la mano hacia atrás y se suelta', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/games/scratch/');
  const speed = () => page.evaluate(() => globalThis.state.v);
  await page.getByRole('button', { name: 'Pinchar' }).click();
  await expect.poll(speed).toBeGreaterThan(0.9);

  const box = await page.locator('#disc').boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const at = (a) =>
    page.mouse.move(x + box.width * 0.36 * Math.cos(a), y + box.width * 0.36 * Math.sin(a));
  await at(0);
  await page.mouse.down();
  await expect.poll(async () => Math.abs(await speed())).toBeLessThan(0.05);
  const before = await page.evaluate(() => globalThis.state.pos);
  for (let i = 1; i <= 20; i++) await at(-i * 0.06);
  await expect.poll(() => page.evaluate(() => globalThis.state.pos)).toBeLessThan(before - 4000);
  await page.mouse.up();
  await expect.poll(speed).toBeGreaterThan(0.9);
  expect(errors).toEqual([]);
});
