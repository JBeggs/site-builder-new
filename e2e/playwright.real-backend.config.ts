import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  testDir: path.join(__dirname),
  testMatch: 'real-backend-smoke.spec.ts',
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: 'http://127.0.0.1:3011',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `bash ${path.join(__dirname, 'start-server-real-backend.sh')}`,
    url: 'http://127.0.0.1:3011',
    reuseExistingServer: false,
    timeout: 600_000,
  },
});