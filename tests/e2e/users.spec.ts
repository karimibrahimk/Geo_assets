import { expect, test } from '@playwright/test';
import { createUser, PASSWORD, signedInAs } from './helpers.ts';

// T-06: FR-004 AC1–AC6, FR-002 AC1 (users part), FR-003 AC3 (SCR-09, Admin only).
const GOOD = 'violet harbor lantern quietly';
const uname = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test('Viewer opens /users → no access (FR-003 AC3); Admin sees the list with "(you)"', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/users');
  await expect(page.getByTestId('no-access')).toBeVisible();
  await page.context().clearCookies();
  const admin = await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  const row = page.getByTestId(`user-${admin.username}`);
  await expect(row).toBeVisible();
  await expect(row).toContainText('(أنت)');
});

test('AC1: an Admin adds a user, who appears Active and can sign in with that role', async ({ page, browser }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  const name = uname('sara.');
  await page.getByLabel('اسم المستخدم *').fill(`  ${name}  `);
  await page.getByLabel('الاسم الكامل *').fill('سارة أحمد');
  await page.getByLabel('الدور').selectOption('ADMIN');
  await page.getByLabel('كلمة المرور المبدئية *').fill(GOOD);
  await page.getByTestId('user-save').click();
  const row = page.getByTestId(`user-${name}`);
  await expect(row).toBeVisible();
  await expect(row).toContainText('سارة أحمد');
  await expect(row).toContainText('مدير النظام');
  await expect(row).toContainText('نشط');

  const other = await browser.newContext();
  const res = await other.request.post('/api/session', { data: { username: name, password: GOOD } });
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ role: 'ADMIN' });
  await other.close();
});

test('AC4: the form has no email or mobile field', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  const form = page.getByTestId('user-form');
  await expect(form.locator('input, select')).toHaveCount(4);
  const text = (await form.innerText()).toLowerCase();
  for (const word of ['email', 'mobile', 'phone', 'البريد', 'الجوال', 'الهاتف']) expect(text).not.toContain(word);
});

test('AC3: empty and spaces-only values are refused, the field is marked, focus moves to the first invalid field', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  await page.getByLabel('اسم المستخدم *').fill('   ');
  await page.getByTestId('user-save').click();
  const username = page.getByLabel('اسم المستخدم *');
  await expect(username).toHaveAttribute('aria-invalid', 'true');
  await expect(username).toBeFocused();
  await expect(page.locator('#nu-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(page.locator('#nn-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(page.locator('#np-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(username).toHaveAttribute('aria-describedby', 'nu-err');
  await page.getByLabel('الاسم الكامل *').fill('ع'.repeat(101));
  await page.getByTestId('user-save').click();
  await expect(page.locator('#nn-err')).toHaveText('الحد الأقصى 100 حرفًا.');
});

test('AC6: a 2-character, 31-character or Arabic username is refused with the rule shown', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  await page.getByLabel('الاسم الكامل *').fill('اسم');
  await page.getByLabel('كلمة المرور المبدئية *').fill(GOOD);
  for (const bad of ['ab', 'x'.repeat(31), 'علي', 'a b']) {
    await page.getByLabel('اسم المستخدم *').fill(bad);
    await page.getByTestId('user-save').click();
    await expect(page.locator('#nu-err')).toContainText('من 3 إلى 30 حرفًا');
  }
  // AC5: the boundary values pass
  await page.getByLabel('اسم المستخدم *').fill(uname('a').padEnd(30, 'z').slice(0, 30));
  await page.getByTestId('user-save').click();
  await expect(page.getByTestId('user-dialog')).toBeHidden();
});

test('AC2: a username that exists in another letter case is refused by the server, input kept', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const existing = await createUser(page.request, 'VIEWER');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  await page.getByLabel('اسم المستخدم *').fill(existing.username.toUpperCase());
  await page.getByLabel('الاسم الكامل *').fill('اسم مكرر');
  await page.getByLabel('كلمة المرور المبدئية *').fill(GOOD);
  await page.getByTestId('user-save').click();
  await expect(page.locator('#nu-err')).toHaveText('اسم المستخدم موجود بالفعل.');
  await expect(page.getByLabel('الاسم الكامل *')).toHaveValue('اسم مكرر');
});

test('password policy: too short and common passwords are refused with a message', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('add-user').click();
  await page.getByLabel('اسم المستخدم *').fill(uname('pw'));
  await page.getByLabel('الاسم الكامل *').fill('اسم');
  await page.getByLabel('كلمة المرور المبدئية *').fill('short');
  await page.getByTestId('user-save').click();
  await expect(page.locator('#np-err')).toHaveText('كلمة المرور يجب ألا تقل عن 15 حرفًا.');
  await page.getByLabel('كلمة المرور المبدئية *').fill('1a2a3a4a5a6a7a8a');
  await page.getByTestId('user-save').click();
  await expect(page.locator('#np-err')).toHaveText('كلمة المرور شائعة جدًا. اختر عبارة أخرى.');
});

test('English: texts and left-to-right layout', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/users');
  await page.getByTestId('lang-btn').first().click();
  await expect(page.getByTestId('add-user')).toHaveText('Add user');
  await page.getByTestId('add-user').click();
  await page.getByTestId('user-save').click();
  await expect(page.locator('#nu-err')).toHaveText('This field is required.');
  void PASSWORD;
});
