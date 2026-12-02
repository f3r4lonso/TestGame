import { test, expect } from '@playwright/test';

// El dashboard se prueba contra el cliente simulado (puerto 4201): no consume modelo.
// Un solo servidor con estado compartido, así que solo corre en el proyecto de escritorio, en serie.
test.use({ baseURL: 'http://127.0.0.1:4201' });
test.describe.configure({ mode: 'serial' });
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'solo escritorio');
  void page;
});

test('muestra el equipo y habla con game-lead viendo el trabajo en vivo', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/');
  await expect(page.locator('#conn')).toHaveText('conectado');
  await expect(page.locator('#team li')).toHaveCount(3);
  await expect(page.locator('#agent-pick')).toHaveValue('game-lead');

  await page.locator('#prompt').fill('crea un pong');
  await page.keyboard.press('Enter');

  await expect(page.locator('.msg.user')).toHaveText('crea un pong');
  await expect(page.locator('.msg.assistant')).toContainText('Hecho: crea un pong');
  await expect(page.locator('#activity')).toContainText('@game-lead');
  await expect(page.locator('#activity')).toContainText('@game-designer');
  await expect(page.locator('#sessions li.child')).toContainText('game-designer');
  await expect(page.locator('#chat-state')).toHaveText('en reposo');
  expect(errors).toEqual([]);
});

test('permite aprobar o rechazar un permiso pendiente', async ({ page }) => {
  await page.goto('/');
  await page.locator('#new-session').click();
  await page.locator('#prompt').fill('necesito permiso para push');
  await page.locator('#send').click();

  const box = page.locator('#perms li');
  await expect(box).toContainText('git push origin main');
  await box.getByRole('button', { name: 'Rechazar' }).click();
  await expect(page.locator('#perm-box')).toBeHidden();
  await expect(page.locator('.msg.assistant').last()).toContainText('no hago push');
});

test('muestra los errores de ejecución sin romperse', async ({ page }) => {
  await page.goto('/');
  await page.locator('#new-session').click();
  await page.locator('#prompt').fill('esto va a fallar');
  await page.locator('#send').click();
  await expect(page.locator('.msg.error')).toContainText('El modelo no respondió.');
});

test('el texto de los agentes nunca se interpreta como HTML', async ({ page }) => {
  await page.goto('/');
  await page.locator('#new-session').click();
  await page.locator('#prompt').fill('<img src=x onerror=window.__pwned=1>');
  await page.locator('#send').click();
  await expect(page.locator('.msg.assistant')).toContainText('<img src=x');
  expect(await page.evaluate(() => globalThis.__pwned)).toBeUndefined();
});
