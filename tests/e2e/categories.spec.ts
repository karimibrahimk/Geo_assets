import { expect, test } from '@playwright/test';
import { createAsset, createCategory, signedInAs } from './helpers.ts';

// T-10 FR-020 AC1–AC6, FR-024 AC1, T-11 FR-022 AC1–AC4, T-12 FR-023 AC1–AC2 (SCR-08).
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test('Viewer opens /categories → no access; Admin sees the list with the active-asset count', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/categories');
  await expect(page.getByTestId('no-access')).toBeVisible();
  await page.context().clearCookies();
  await signedInAs(page, 'ADMIN');
  const c = await createCategory(page.request);
  await createAsset(page.request, c.id);
  await createAsset(page.request, c.id, { archived: true });
  await page.goto('/categories');
  const row = page.getByTestId(`category-${c.id}`);
  await expect(row).toContainText(c.nameAr);
  await expect(row).toContainText(c.nameEn);
  await expect(row.locator('td').nth(2)).toHaveText('1'); // active only
});

test('AC1 / AC5 / BR-17: add with surrounding spaces; أ and ا are different names', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/categories');
  const s = stamp();
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill(` أعمدة${s} `);
  await page.getByLabel('الاسم بالإنجليزية *').fill(` Poles${s}`);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('categories-table')).toContainText(`Poles${s}`);
  await expect(page.getByTestId('categories-notice')).toHaveText('تم حفظ التصنيف.');
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill(`اعمدة${s}`);
  await page.getByLabel('الاسم بالإنجليزية *').fill(`Other${s}`);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('categories-table')).toContainText(`Other${s}`);
});

test('AC2 / AC6: empty, spaces-only and 51 characters are refused with the rule; 50 is accepted', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/categories');
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill('   ');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(page.locator('#cn-en-err')).toHaveText('هذا الحقل مطلوب.');
  await expect(page.getByLabel('الاسم بالعربية *')).toBeFocused();
  await expect(page.getByLabel('الاسم بالعربية *')).toHaveAttribute('aria-describedby', 'cn-ar-err');
  await page.getByLabel('الاسم بالعربية *').fill('ع'.repeat(51));
  await page.getByLabel('الاسم بالإنجليزية *').fill('x'.repeat(50));
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('الحد الأقصى 50 حرفًا.');
  const unique50 = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.padStart(10, '0').slice(-10);
  await page.getByLabel('الاسم بالعربية *').fill('ع'.repeat(40) + unique50);
  await page.getByLabel('الاسم بالإنجليزية *').fill('x'.repeat(40) + unique50);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('category-dialog')).toBeHidden();
});

test('AC3 / AC4: the same Arabic name, or the English name in another letter case, is refused by the server; input kept', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const c = await createCategory(page.request);
  await page.goto('/categories');
  await page.getByTestId('add-category').click();
  await page.getByLabel('الاسم بالعربية *').fill(c.nameAr);
  await page.getByLabel('الاسم بالإنجليزية *').fill(`Fresh${stamp()}`);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('يوجد تصنيف بنفس الاسم العربي.');
  await page.getByLabel('الاسم بالعربية *').fill(`جديد${stamp()}`);
  await page.getByLabel('الاسم بالإنجليزية *').fill(c.nameEn.toUpperCase());
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-en-err')).toHaveText('يوجد تصنيف بنفس الاسم الإنجليزي.');
  await expect(page.getByLabel('الاسم بالإنجليزية *')).toHaveValue(c.nameEn.toUpperCase());
});

test('FR-022: rename (letter case only is fine; another category’s name is refused)', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const a = await createCategory(page.request, { nameEn: `lower${stamp()}` });
  const b = await createCategory(page.request);
  await page.goto('/categories');
  await page.getByTestId(`rename-${a.id}`).click();
  await expect(page.getByLabel('الاسم بالعربية *')).toHaveValue(a.nameAr);
  await page.getByLabel('الاسم بالإنجليزية *').fill(a.nameEn.toUpperCase());
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId(`category-${a.id}`)).toContainText(a.nameEn.toUpperCase());
  await page.getByTestId(`rename-${b.id}`).click();
  await page.getByLabel('الاسم بالعربية *').fill(a.nameAr);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('يوجد تصنيف بنفس الاسم العربي.');
  await page.getByLabel('الاسم بالعربية *').fill('ع'.repeat(51));
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('الحد الأقصى 50 حرفًا.');
});

test('FR-023: a category with assets (even only archived) cannot be deleted and says why; an unused one is deleted after confirming', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  const used = await createCategory(page.request);
  await createAsset(page.request, used.id);
  await createAsset(page.request, used.id, { archived: true });
  const archivedOnly = await createCategory(page.request);
  await createAsset(page.request, archivedOnly.id, { archived: true });
  const unused = await createCategory(page.request);
  await page.goto('/categories');

  await page.getByTestId(`delete-${used.id}`).click();
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('category-linked')).toContainText('2 أصل');
  await page.getByTestId('dialog-ok').click();
  await expect(page.getByTestId(`category-${used.id}`)).toBeVisible();

  await page.getByTestId(`delete-${archivedOnly.id}`).click();
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('category-linked')).toContainText('1 أصل');
  await page.getByTestId('dialog-ok').click();

  await page.getByTestId(`delete-${unused.id}`).click();
  await expect(page.getByTestId('delete-dialog')).toContainText(unused.nameAr);
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId(`category-${unused.id}`)).toHaveCount(0);
  await expect(page.getByTestId('categories-notice')).toHaveText('تم حذف التصنيف.');
});

test('English: texts', async ({ page }) => {
  await signedInAs(page, 'ADMIN');
  await page.goto('/categories');
  await page.getByTestId('lang-btn').first().click();
  await expect(page.getByTestId('add-category')).toHaveText('Add category');
  await page.getByTestId('add-category').click();
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('#cn-ar-err')).toHaveText('This field is required.');
});
