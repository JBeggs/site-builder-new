import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const root = path.join(__dirname, '..');

export default defineConfig({
  testDir: path.join(__dirname),
  testMatch: '**/*.spec.ts',
  testIgnore: '**/real-backend-*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  globalSetup: path.join(__dirname, 'global-setup.ts'),
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3010',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `bash ${path.join(__dirname, 'start-server.sh')}`,
    url: 'http://127.0.0.1:3010',
    reuseExistingServer: !!process.env.PLAYWRIGHT_REUSE_SERVER,
    timeout: 600_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});