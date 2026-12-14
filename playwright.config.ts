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
  // T-29 / ADR-0013: Chromium is the default while building (fast). `E2E_MATRIX=1` runs every browser: Chromium, Firefox, WebKit
  // (the Safari stand-in, DEC-51) and the installed Chrome and Edge, on a desktop (1440 x 900) and a phone (390 x 844) viewport.
  projects: process.env.E2E_MATRIX
    ? [
        { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
        { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
        { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1440, height: 900 } } },
        { name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1440, height: 900 } } },
        // The phone viewport runs the responsive checks only: the other specs drive the desktop navigation.
        { name: 'chromium-phone', testMatch: /responsive\.spec/, use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
      ]
    : [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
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
