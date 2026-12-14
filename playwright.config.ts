import { defineConfig, devices } from '@playwright/test';

const port = 5179;

// ADR-0013, ADR-0019. During implementation E2E runs on Chromium; the full browser matrix is added in T-29.
// The real Node server runs from source with the test-only routes (P-13) and serves the built SPA
// (run `npm run build` first; `npm run test:e2e` does). E2E has its own data and log folders.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // The map pages use software WebGL in headless Chromium; too many at once makes timing-sensitive tests flaky.
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node --disable-warning=ExperimentalWarning src/server/main.ts migrate && node --disable-warning=ExperimentalWarning src/server/main.ts',
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      PORT: String(port),
      GEOASSETS_TEST_ROUTES: '1',
      DATA_DIR: 'test-results/e2e-data',
      LOG_DIR: 'test-results/e2e-logs',
    },
  },
});
