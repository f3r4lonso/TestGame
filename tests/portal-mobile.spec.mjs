/* global innerHeight -- dentro de evaluate */
// Salón en móvil con el teclado virtual abierto. Con `interactive-widget=resizes-content` el teclado
// encoge la ventana: un móvil en vertical puede quedar más ancho que alto y caer en las reglas de
// apaisado de style.css.
import { test, expect } from '@playwright/test';
import { enterHall, expectNoHorizontalOverflow } from './helpers.mjs';

test.use({ hasTouch: true });

const bell = (page) => page.getByRole('button', { name: 'Tocar el timbre' });
const nameField = (page) => page.getByLabel('Tu nombre');
const giveName = (page) => page.getByRole('button', { name: 'Dar nombre' });

// Alto que queda con el teclado abierto en iPhone SE, en un Android de 360 px y en iPhone 14.
for (const size of [
  { width: 375, height: 367 },
  { width: 360, height: 340 },
  { width: 390, height: 380 },
]) {
  test(`con el teclado, el campo del nombre se ve entero en ${size.width}x${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height + 300 });
    await page.goto('/');
    await bell(page).tap();
    await bell(page).tap();
    await expect(nameField(page)).toBeFocused();
    await page.setViewportSize(size); // se abre el teclado
    await nameField(page).fill('Ana María Fern');
    const [field, button] = await Promise.all([
      nameField(page).boundingBox(),
      giveName(page).boundingBox(),
    ]);
    // Se puede leer lo escrito: el campo tiene sitio y el botón no lo tapa.
    expect(field.width).toBeGreaterThanOrEqual(120);
    const sameRow = button.y < field.y + field.height && field.y < button.y + button.height;
    if (sameRow) expect(button.x).toBeGreaterThanOrEqual(field.x + field.width);
    await expectNoHorizontalOverflow(page);
  });
}

test('con el teclado abierto, buscar en el plano deja ver algún resultado', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await enterHall(page);
  await page.getByRole('button', { name: 'Plano', exact: true }).tap();
  await expect(page.locator('#floor-plan')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 367 }); // se abre el teclado
  await page.locator('.search-input').tap();
  await page.locator('.search-input').fill('ajedrez');
  await expect(page.locator('.plan-game')).toHaveCount(1);
  const visible = await page.locator('.plan-game').evaluate((row) => {
    const box = row.getBoundingClientRect();
    return Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
  });
  // Al menos el nombre del juego (unos 40 px) asoma sin desplazar nada.
  expect(visible).toBeGreaterThanOrEqual(40);
});
