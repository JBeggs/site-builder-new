import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  testDir: path.join(__dirname),
  testMatch: 'real-backend-owner-flows.spec.ts',
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 60_000 },
  use: {
    baseURL: 'http://127.0.0.1:3012',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `bash ${path.join(__dirname, 'start-server-real-backend.sh')}`,
    url: 'http://127.0.0.1:3012',
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      E2E_SITE_CONFIG_FIXTURE: 'e2e/fixtures/site-config-real-backend-company.json',
      PORT: '3012',
    },
  },
});