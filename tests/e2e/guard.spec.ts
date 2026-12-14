import { expect, test } from '@playwright/test';
import { changeUser, PASSWORD, signedInAs } from './helpers.ts';

// T-05, UF-02: the server reads the current role and status on every request (BR-02); the SPA follows at the next action.

test('FR-006 AC2: a deactivated user\'s next action ends the session and shows "session ended" on sign-in', async ({ page }) => {
  const user = await signedInAs(page, 'VIEWER');
  await page.goto('/dashboard');
  await expect(page.getByTestId('who')).toBeVisible();

  await changeUser(page.request, user.id, { active: false });
  await page.getByTestId('nav-assets').click();

  await expect(page).toHaveURL(/\/signin\?next=%2Fassets$/);
  await expect(page.getByTestId('session-ended')).toBeVisible();
  expect((await page.request.get('/api/me')).status()).toBe(401);

  // Reactivated (FR-006 AC3), they sign in again with the same password and return to the page they asked for.
  await changeUser(page.request, user.id, { active: true });
  await page.locator('#su').fill(user.username);
  await page.locator('#sp').fill(PASSWORD);
  await page.getByTestId('signin-submit').click();
  await expect(page).toHaveURL(/\/assets$/);
});

test('FR-005 AC2: a role change shows at the next action — management appears for a new Admin, and goes again', async ({ page }) => {
  const user = await signedInAs(page, 'VIEWER');
  await page.goto('/dashboard');
  await expect(page.getByTestId('nav-users')).toHaveCount(0);

  await changeUser(page.request, user.id, { role: 'ADMIN' });
  await page.getByTestId('nav-assets').click();
  await page.getByTestId('menu-btn').click();
  await expect(page.getByTestId('drawer').getByTestId('nav-users')).toBeVisible();

  await changeUser(page.request, user.id, { role: 'VIEWER' });
  await page.getByTestId('drawer').getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('nav-dashboard')).toBeVisible();
  await expect(page.getByTestId('nav-users')).toHaveCount(0);
  await page.goto('/users');
  await expect(page.getByTestId('no-access')).toBeVisible();
});
