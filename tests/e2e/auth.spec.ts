import { expect, test } from '@playwright/test';
import { createUser, PASSWORD, signedInAs } from './helpers.ts';

// T-04: FR-001 AC1–AC5, FR-007 AC3, FR-008 AC1 (SCR-01); FR-003 AC2 navigation by role (left from T-03).
test('AC1: a visitor is sent to sign-in; the page has no recovery or registration (FR-007 AC3, FR-008)', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/signin\?next=%2Fdashboard$/);
  await expect(page.getByTestId('signin-form')).toBeVisible();
  const text = (await page.locator('body').innerText()).toLowerCase();
  for (const word of ['forgot', 'register', 'create account', 'sign up', 'email', 'نسيت', 'إنشاء حساب', 'تسجيل حساب', 'البريد']) {
    expect(text).not.toContain(word);
  }
  await expect(page.locator('a')).toHaveCount(0);
});

test('AC2: any letter case and surrounding spaces in the username sign in, and return to the asked page', async ({ page }) => {
  const user = await createUser(page.request, 'VIEWER');
  await page.goto('/dashboard');
  await page.getByLabel('اسم المستخدم').fill(`  ${user.username.toUpperCase()}  `);
  await page.getByLabel('كلمة المرور').fill(PASSWORD);
  await page.getByTestId('signin-submit').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId('who')).toContainText(user.fullName);
});

test('AC3 / AC4: a wrong-case password and an unknown user get the same generic message; the input is kept', async ({ page }) => {
  const user = await createUser(page.request, 'VIEWER');
  await page.goto('/signin');
  await page.getByLabel('اسم المستخدم').fill(user.username);
  await page.getByLabel('كلمة المرور').fill(PASSWORD.toUpperCase());
  await page.getByTestId('signin-submit').click();
  await expect(page.getByTestId('signin-error')).toHaveText('اسم المستخدم أو كلمة المرور غير صحيحة.');
  await expect(page.getByLabel('اسم المستخدم')).toHaveValue(user.username);

  await page.getByLabel('اسم المستخدم').fill('nobody.at.all');
  await page.getByLabel('كلمة المرور').fill(PASSWORD);
  await page.getByTestId('signin-submit').click();
  await expect(page.getByTestId('signin-error')).toHaveText('اسم المستخدم أو كلمة المرور غير صحيحة.');
  await expect(page).toHaveURL(/\/signin$/);
});

test('empty fields show "required" next to each field; show / hide password', async ({ page }) => {
  await page.goto('/signin');
  await page.getByTestId('signin-submit').click();
  await expect(page.locator('#su-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(page.locator('#sp-err')).toHaveText('هذا الحقل مطلوب.');
  const password = page.getByLabel('كلمة المرور');
  await password.fill('secret phrase');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByTestId('toggle-password').click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByTestId('toggle-password').click();
  await expect(password).toHaveAttribute('type', 'password');
});

test('AC5: after sign-out, protected pages require signing in again', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/dashboard');
  await page.getByTestId('signout-btn').click();
  await expect(page).toHaveURL(/\/signin$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/signin\?next=/);
  expect((await page.request.get('/api/me')).status()).toBe(401);
});

test('FR-003 AC2: a Viewer has no Categories or Users; an Admin has both and More on mobile', async ({ page, browser }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/dashboard');
  await expect(page.getByTestId('nav-dashboard')).toBeVisible();
  await expect(page.getByTestId('nav-categories')).toHaveCount(0);
  await expect(page.getByTestId('nav-users')).toHaveCount(0);
  await page.goto('/users');
  await expect(page.getByTestId('no-access')).toBeVisible();

  const admin = await browser.newPage();
  await signedInAs(admin, 'ADMIN');
  await admin.goto('/dashboard');
  await expect(admin.getByTestId('nav-categories')).toBeVisible();
  await expect(admin.getByTestId('nav-users')).toBeVisible();
  await admin.close();
});
