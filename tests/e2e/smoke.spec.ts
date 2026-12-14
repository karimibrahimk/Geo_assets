import { expect, test } from '@playwright/test';
import { signedInAs } from './helpers.ts';

// T-01: the server process serves the built SPA and the API from one origin (ADR-0001).
test('app serves the SPA and the health route', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByTestId('app-root')).toBeVisible();
  await expect(page).toHaveTitle('GeoAssets');

  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
});

test('a deep link falls back to the SPA', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/assets/123');
  await expect(page.getByTestId('app-root')).toBeVisible();
});
