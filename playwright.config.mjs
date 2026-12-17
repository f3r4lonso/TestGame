import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = Number(process.env.E2E_PORT || 4173);
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  workers: 2,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  expect: {
    timeout: 7_000,
  },
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'es-ES',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node server/chess.mjs',
      url: `http://localhost:${port}`,
      reuseExistingServer: !isCI && !process.env.E2E_PORT,
      env: {
        PORT: String(port),
        HOST: '127.0.0.1',
        // Base de datos temporal: los tests nunca tocan server/data/chess.sqlite
        CHESS_DB: join(tmpdir(), `testgame-e2e-${process.pid}.sqlite`),
      },
    },
    {
      // Dashboard de agentes con cliente simulado: no necesita OpenCode ni modelo
      command: 'node dashboard/dev-fake.mjs',
      url: 'http://127.0.0.1:4201',
      reuseExistingServer: false,
      env: { DASHBOARD_PORT: '4201' },
    },
  ],
});
