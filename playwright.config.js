import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * LogCore end-to-end runner.
 *
 * UI specs drive the Vite app. API specs call the Laravel server directly
 * with Playwright's request client, so they do not depend on the browser.
 *
 * Install and run (from vite-project):
 *   npm install
 *   npx playwright install chromium
 *   npm run test:e2e
 *
 * The config starts both dev servers when they are not already running.
 * Override addresses with E2E_BASE_URL and E2E_API_URL.
 */

const frontendURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:5173';
const apiURL = process.env.E2E_API_URL || 'http://127.0.0.1:8000';
const configDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(configDir, '../../Backend/my-app');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'ui',
      testMatch: /ui\/.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: frontendURL,
      },
    },
    {
      name: 'api',
      testMatch: /api\/.*\.spec\.js/,
      use: {
        baseURL: apiURL,
      },
    },
  ],
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5173',
      url: frontendURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'php artisan serve --host=127.0.0.1 --port=8000',
      cwd: backendDir,
      url: `${apiURL}/up`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
