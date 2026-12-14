import { expect, test } from '@playwright/test';
import { createUser, PASSWORD, signedInAs } from './helpers.ts';

// T-07 FR-005 AC1/AC3–AC5, T-08 FR-006 AC1/AC3/AC4 + FR-009 AC1, T-09 FR-007 AC1/AC2/AC4 (SCR-09).
const NEW_PASSWORD = 'violet harbor lantern quietly';

test('FR-005 AC1 / AC3: edit name and role; the username is read-only', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId(`edit-${target.username}`).click();
  await expect(page.getByTestId('edit-username')).toHaveText(target.username);
  await expect(page.getByTestId('edit-form').locator('input')).toHaveCount(1); // only the full name is editable text
  await page.getByLabel('الاسم الكامل *').fill('  اسم جديد  ');
  await page.getByLabel('الدور').selectOption('ADMIN');
  await page.getByTestId('dialog-confirm').click();
  const row = page.getByTestId(`user-${target.username}`);
  await expect(row).toContainText('اسم جديد');
  await expect(row).toContainText('مدير النظام');
});

test('FR-005 AC5: 101 characters are refused with a message and the old value stays', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId(`edit-${target.username}`).click();
  await page.getByLabel('الاسم الكامل *').fill('ع'.repeat(101));
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#en-err')).toHaveText('الحد الأقصى 100 حرفًا.');
  await expect(page.getByLabel('الاسم الكامل *')).toBeFocused();
  await page.getByRole('button', { name: 'إلغاء' }).click();
  await expect(page.getByTestId(`user-${target.username}`)).toContainText(target.fullName);
});

test('FR-005 AC4 / FR-006 AC4 / FR-007 AC4: the own row has no role field, no deactivate, no reset', async ({ page }) => {
  const admin = await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await expect(page.getByTestId(`edit-${admin.username}`)).toBeVisible();
  await expect(page.getByTestId(`off-${admin.username}`)).toHaveCount(0);
  await expect(page.getByTestId(`pw-${admin.username}`)).toHaveCount(0);
  await page.getByTestId(`edit-${admin.username}`).click();
  await expect(page.getByTestId('edit-role-fixed')).toBeVisible();
  await expect(page.getByTestId('edit-form').locator('select')).toHaveCount(0);
  // the server refuses the same actions
  const me = await (await page.request.get('/api/me')).json();
  const list = (await (await page.request.get('/api/users')).json()) as { id: number; version: number }[];
  const mine = list.find((u) => u.id === me.id) ?? { version: 1 };
  expect((await page.request.post(`/api/users/${me.id}/active`, { data: { active: false, version: mine.version } })).status()).toBe(409);
  expect((await page.request.post(`/api/users/${me.id}/password`, { data: { password: NEW_PASSWORD, version: mine.version } })).status()).toBe(409);
});

test('FR-006 AC1 / AC3: deactivate (with confirmation) then reactivate; the old password works again', async ({ page, browser }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId(`off-${target.username}`).click();
  await expect(page.getByTestId('deactivate-dialog')).toContainText(target.fullName);
  await page.getByTestId('dialog-confirm').click();
  const row = page.getByTestId(`user-${target.username}`);
  await expect(row).toContainText('موقوف');

  const other = await browser.newContext();
  expect((await other.request.post('/api/session', { data: { username: target.username, password: PASSWORD } })).status()).toBe(401);

  await page.getByTestId(`on-${target.username}`).click();
  await expect(row).toContainText('نشط');
  expect((await other.request.post('/api/session', { data: { username: target.username, password: PASSWORD } })).status()).toBe(200);
  await other.close();
});

test('FR-009: there is no delete control for a user', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  const text = (await page.getByTestId('users-page').innerText()).toLowerCase();
  for (const word of ['delete', 'remove', 'حذف']) expect(text).not.toContain(word);
});

test('FR-007 AC1 / AC2: reset another user’s password; the old one fails and the new one works', async ({ page, browser }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId(`pw-${target.username}`).click();
  await page.getByLabel('كلمة المرور الجديدة *').fill('short');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#rp-err')).toHaveText('كلمة المرور يجب ألا تقل عن 15 حرفًا.');
  await page.getByLabel('كلمة المرور الجديدة *').fill(NEW_PASSWORD);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('users-notice')).toHaveText('تمت إعادة تعيين كلمة المرور.');

  const other = await browser.newContext();
  expect((await other.request.post('/api/session', { data: { username: target.username, password: PASSWORD } })).status()).toBe(401);
  expect((await other.request.post('/api/session', { data: { username: target.username, password: NEW_PASSWORD } })).status()).toBe(200);
  await other.close();
});

test('P-04: a user changed meanwhile → "someone else changed this", the list refreshes, nothing is overwritten', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId(`edit-${target.username}`).click();
  // another Admin saves first
  const list = (await (await page.request.get('/api/users')).json()) as { id: number; version: number }[];
  const current = list.find((u) => u.id === target.id) ?? { version: 0 };
  expect((await page.request.patch(`/api/users/${target.id}`, { data: { fullName: 'الأول', role: 'VIEWER', version: current.version } })).status()).toBe(200);
  await page.getByLabel('الاسم الكامل *').fill('الثاني');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('users-notice')).toContainText('تم تعديل هذا المستخدم من قبل شخص آخر');
  await expect(page.getByTestId(`user-${target.username}`)).toContainText('الأول');
});

test('a deactivated user’s open session ends at the next action (FR-006 AC2, via the screen)', async ({ page, browser }) => {
  await signedInAs(page, 'ADMIN');
  const target = await createUser(page.request, 'VIEWER');
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.request.post('/api/session', { data: { username: target.username, password: PASSWORD } });
  await otherPage.goto('/dashboard');
  await expect(otherPage.getByTestId('who')).toContainText(target.fullName);
  await page.goto('/users');
  await page.getByTestId(`off-${target.username}`).click();
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId(`user-${target.username}`)).toContainText('موقوف');
  expect((await otherPage.request.get('/api/me')).status()).toBe(401);
  await other.close();
});
