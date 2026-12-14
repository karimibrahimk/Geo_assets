import { defineConfig, devices } from '@playwright/test';

const port = 5179;
const project = 'src/GeoAssets.Api';
// E2E has its own LocalDB database; test data comes from the test-only seeding routes (P-13).
const connection = String.raw`Server=(localdb)\MSSQLLocalDB;Database=GeoAssets_E2E;Trusted_Connection=True`;

// ADR-0013. During implementation E2E runs on Chromium; the full browser matrix is added in T-29.
// The app is the real ASP.NET Core process serving the built SPA (run `npm run build` first; `npm run test:e2e` does).
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `dotnet run --project ${project} --no-launch-profile -- migrate && dotnet run --project ${project} --no-launch-profile --no-build`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ASPNETCORE_ENVIRONMENT: 'Testing',
      ASPNETCORE_URLS: `http://localhost:${port}`,
      ConnectionStrings__Main: connection,
    },
  },
});
