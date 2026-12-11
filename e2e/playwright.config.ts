import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const isCI = !!process.env.CI;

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
  webServer: [
    {
      command: `bash ${path.join(__dirname, 'start-server.sh')}`,
      url: 'http://127.0.0.1:3010',
      reuseExistingServer: !isCI,
      timeout: 600_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `bash ${path.join(__dirname, 'start-server-placeholders.sh')}`,
      url: 'http://127.0.0.1:3014',
      reuseExistingServer: !isCI,
      timeout: 600_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
  projects: [
    {
      name: 'chromium',
      testIgnore: ['**/real-backend-*.spec.ts', '**/storefront-image-placeholders.spec.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'placeholders',
      testMatch: '**/storefront-image-placeholders.spec.ts',
      use: {
        baseURL: 'http://127.0.0.1:3014',
        ...devices['Desktop Chrome'],
      },
    },
  ],
});