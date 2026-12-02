import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = 4173;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node server/chess.mjs',
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: String(port),
      HOST: '127.0.0.1',
      // Base de datos temporal: los tests nunca tocan server/data/chess.sqlite
      CHESS_DB: join(tmpdir(), `testgame-e2e-${process.pid}.sqlite`),
    },
  },
});
