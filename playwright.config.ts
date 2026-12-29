import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  forbidOnly: isCI,
  // One retry in CI only; a test that passes on retry is still marked "flaky" in the report.
  retries: isCI ? 1 : 0,
  fullyParallel: true,
  reporter: [
    ['list'],
    ...(isCI ? [['github'] as const] : []),
    ['html', { open: 'never' }],
    // Machine-readable results, used by scripts/ci-summary.mjs for the GitHub job summary.
    ['json', { outputFile: 'reports/results.json' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://www.saucedemo.com',
        // Sauce Demo exposes stable `data-test` attributes, used through getByTestId().
        testIdAttribute: 'data-test',
      },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: 'https://restful-booker.herokuapp.com',
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
