import { defineConfig, devices } from '@playwright/test';
import { settings } from './test-setup/settings';

// Locally, two workers on this machine.
// GitHub Actions has three workflows, each started on its own:
// smoke, regression, and full. Full runs smoke first and starts
// regression only after smoke passes.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: process.env.CI ? 'blob' : 'html',
  use: {
    baseURL: settings.websiteUrl,
    // Practice Software Testing marks elements with data-test, not data-testid.
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // Suites. Both run in Chromium. A full local run includes both, so each test
  // still runs once.
  // The pattern matches a whole tag, so @api-ui is not treated as @api.
  projects: [
    {
      name: 'smoke',
      grep: /@smoke(?=\s|$)/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'regression',
      grep: /@regression(?=\s|$)/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
