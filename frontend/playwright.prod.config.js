import { defineConfig, devices } from '@playwright/test';

/** Config for running smoke tests against the Docker deployment (http://localhost) */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'smoke.spec.js',
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // No webServer — assumes Docker deployment is already running
});
