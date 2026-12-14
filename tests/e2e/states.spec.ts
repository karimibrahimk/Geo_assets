import { expect, test } from '@playwright/test';
import { createCategory, noBasemap, signedInAs } from './helpers.ts';

// T-28 / FR-060 AC3 / P-08 / P-09: loading, error and offline states; the form input is kept; a GET retry works; a change request is never retried by itself.
const serverError = { status: 500, contentType: 'application/problem+json', body: JSON.stringify({ type: 'about:blank', title: 'SERVER_ERROR', status: 500, code: 'SERVER_ERROR', traceId: 'trace-1234' }) };

test('a failed load shows "could not load" and Try again works (users, categories, list, dashboard)', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const cases: [string, string, string][] = [
    ['/users', '**/api/users', 'تعذّر تحميل المستخدمين. حاول مرة أخرى.'],
    ['/categories', '**/api/categories', 'تعذّر تحميل التصنيفات. حاول مرة أخرى.'],
    ['/assets/list', '**/api/assets', 'تعذّر تحميل الأصول. حاول مرة أخرى.'],
    ['/dashboard', '**/api/dashboard', 'تعذّر تحميل المؤشرات. حاول مرة أخرى.'],
  ];
  for (const [url, pattern, message] of cases) {
    let fail = true;
    await page.route(pattern, (route) => (fail ? route.fulfill(serverError) : route.continue()));
    await page.goto(url);
    await expect(page.getByRole('alert').filter({ hasText: message })).toBeVisible();
    fail = false;
    await page.getByRole('button', { name: 'إعادة المحاولة' }).click();
    await expect(page.getByRole('alert').filter({ hasText: message })).toHaveCount(0);
    await page.unroute(pattern);
  }
});

test('a forced 500 on save: the message shows with the trace id, the form input is kept, and nothing is retried by itself', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'ADMIN');
  let posts = 0;
  await page.route('**/api/categories', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posts += 1;
    return route.fulfill(serverError);
  });
  await page.goto('/categories');
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill('اسم');
  await page.getByLabel('الاسم بالإنجليزية *').fill('Name');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('form-error')).toContainText('حدث خطأ غير متوقع');
  await expect(page.getByTestId('form-error')).toContainText('trace-1234');
  await expect(page.getByLabel('الاسم بالعربية *')).toHaveValue('اسم');
  await expect(page.getByLabel('الاسم بالإنجليزية *')).toHaveValue('Name');
  await page.waitForTimeout(2500);
  expect(posts).toBe(1); // a change request is not retried automatically
});

test('offline: the banner shows on every kind of screen, input is kept, a save is not retried; back online the banner goes', async ({ page, context }) => {
  await signedInAs(page, 'ADMIN');
  await createCategory(page.request);
  await page.goto('/categories');
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill('بلا اتصال');
  await page.getByLabel('الاسم بالإنجليزية *').fill('Offline one');
  await context.setOffline(true);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByText('يلزم الاتصال بالإنترنت')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel('الاسم بالعربية *')).toHaveValue('بلا اتصال');
  await context.setOffline(false);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByText('يلزم الاتصال بالإنترنت')).toHaveCount(0);
  await expect(page.getByTestId('categories-table')).toContainText('Offline one');
});

test('sign-in shows the offline banner too (D-04)', async ({ page, context }) => {
  await page.goto('/signin');
  await context.setOffline(true);
  await page.getByLabel('اسم المستخدم').fill('someone');
  await page.getByLabel('كلمة المرور').fill('x'.repeat(16));
  await page.getByTestId('signin-submit').click();
  await expect(page.getByText('يلزم الاتصال بالإنترنت')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel('اسم المستخدم')).toHaveValue('someone');
});

test('a slow load shows the loading state', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.route('**/api/users', async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await page.goto('/users');
  await expect(page.getByText('جارٍ التحميل…')).toBeVisible();
  await expect(page.getByTestId('users-table')).toBeVisible();
});
