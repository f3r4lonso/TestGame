import { expect } from '@playwright/test';

const IGNORED_CONSOLE_ERRORS = [/favicon/i];

export function collectErrors(page) {
  const errors = [];
  page.on('requestfailed', (request) => {
    if (!/favicon/i.test(request.url())) {
      errors.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`);
    }
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !/Failed to load resource/i.test(message.text()) &&
      !IGNORED_CONSOLE_ERRORS.some((pattern) => pattern.test(message.text()))
    ) {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

// Abre el portal como quien ya pasó por la entrada en esta pestaña.
export async function enterHall(page, name = 'Lola') {
  await page.addInitScript((value) => {
    localStorage.setItem('sma_player_name', value);
    sessionStorage.setItem('sma_portal_inside', '1');
  }, name);
  await page.goto('/');
}

export async function gotoGame(page, game) {
  const response = await page.goto(`/games/${game}/`);
  expect(response?.ok()).toBeTruthy();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('body')).toBeVisible();
}

export async function expectNoHorizontalOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    client: globalThis.document.documentElement.clientWidth,
    scroll: globalThis.document.documentElement.scrollWidth,
  }));
  expect(
    dimensions.scroll,
    `horizontal overflow: ${JSON.stringify(dimensions)}`,
  ).toBeLessThanOrEqual(dimensions.client + 1);
}

export async function clickCanvas(page, selector, xRatio, yRatio) {
  const canvas = page.locator(selector);
  const bounds = await canvas.boundingBox();
  expect(bounds, `canvas ${selector} should be visible`).not.toBeNull();
  await page.mouse.click(bounds.x + bounds.width * xRatio, bounds.y + bounds.height * yRatio);
}

export async function expectAccessibleName(locator) {
  await expect(locator).toHaveAttribute('aria-label', /.+/);
}

export async function attachScreenshot(page, testInfo, name) {
  await testInfo.attach(`${name}-screen`, {
    body: await page.screenshot({ animations: 'disabled' }),
    contentType: 'image/png',
  });
}
