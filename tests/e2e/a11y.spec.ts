import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createAsset, createCategory, noBasemap, signedInAs } from './helpers.ts';

// T-30 / NFR-013 / FR-032 AC2: axe on each screen and each dialog state: 0 serious or critical issues; keyboard paths.
async function serious(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help} (${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')})`);
}

test.describe('axe: no serious or critical issue', () => {
  test('sign-in (AR and EN)', async ({ page }) => {
    await page.goto('/signin');
    expect(await serious(page)).toEqual([]);
    await page.getByTestId('lang-btn').click();
    expect(await serious(page)).toEqual([]);
  });

  test('map, list, details, form, dashboard, categories, users (Admin)', async ({ page }) => {
    test.slow(); // eight pages, each scanned; the slower browsers need more than 30 s
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'أصل للفحص', lat: 24.7, lng: 46.7 });
    await createAsset(page.request, c.id, { name: 'ثان', status: 'OUT', lat: 24.7, lng: 46.7 });
    for (const url of [`/assets?cat=${c.id}`, `/assets/list?cat=${c.id}`, `/assets/${a.id}`, `/assets/${a.id}/edit`, '/assets/new', '/dashboard', '/categories', '/users']) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      expect(await serious(page), url).toEqual([]);
    }
  });

  test('dialogs and open panels: add user, add category, archive, nearby, map popovers, filter accordion', async ({ page }) => {
    test.slow(); // Firefox under the parallel matrix needs more than 30 s
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { lat: 24.7136, lng: 46.6753 });
    await page.goto('/users');
    await page.getByTestId('add-user').click();
    expect(await serious(page), 'add user').toEqual([]);
    await page.goto('/categories');
    await page.getByTestId('add-category').click();
    expect(await serious(page), 'add category').toEqual([]);
    await page.getByTestId('dialog-confirm').click(); // errors shown
    expect(await serious(page), 'category errors').toEqual([]);
    await page.goto(`/assets/${a.id}`);
    await page.getByTestId('details-delete').click();
    expect(await serious(page), 'archive').toEqual([]);
    await page.goto(`/assets?cat=${c.id}`);
    await page.getByTestId('btn-basemap').click();
    expect(await serious(page), 'gallery').toEqual([]);
    await page.getByTestId('ftoggle-cat').click();
    await page.getByTestId('ftoggle-date').click();
    expect(await serious(page), 'filters open').toEqual([]);
    await page.locator('.pin').first().click();
    await expect(page.getByTestId('asset-card')).toBeVisible();
    expect(await serious(page), 'card').toEqual([]);
  });

  test('Viewer: map and dashboard; no-access page', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    for (const url of ['/assets', '/dashboard', '/users']) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      expect(await serious(page), url).toEqual([]);
    }
  });
});

test.describe('keyboard paths', () => {
  test('sign in with the keyboard only', async ({ page }) => {
    const { createUser, PASSWORD } = await import('./helpers.ts');
    const u = await createUser(page.request, 'VIEWER');
    await page.goto('/signin');
    await page.getByLabel('اسم المستخدم').focus();
    await page.keyboard.type(u.username);
    await page.keyboard.press('Tab'); // the show / hide button
    await page.keyboard.press('Tab'); // the password field
    await page.keyboard.type(PASSWORD);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/assets/);
  });

  test('filter by category and status, open the list and a details page with the keyboard', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { status: 'OUT' });
    await page.goto('/assets/list');
    await page.getByTestId('ftoggle-cat').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId(`cat-${c.id}`).focus();
    await page.keyboard.press('Space');
    await expect(page).toHaveURL(new RegExp(`cat=${c.id}`));
    await page.getByTestId('ftoggle-st').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('st-OUT').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/st=OUT/);
    await page.getByTestId(`row-${a.id}`).getByTestId(`details-${a.id}`).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
  });

  test('pick a location and save with the keyboard only; dialogs close with Escape and return focus', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await page.goto('/assets/new');
    await page.getByLabel('اسم الأصل *').focus();
    await page.keyboard.type('أصل بلوحة المفاتيح');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown'); // select: first real option
    await page.getByLabel('التصنيف *').selectOption(String(c.id));
    await page.getByLabel('الحالة *').selectOption('GOOD');
    await page.getByTestId('set-location').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('picked-at')).toContainText('الموقع المحدد');
    await page.getByTestId('asset-save').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/assets\/\d+$/);

    await page.goto('/categories');
    const add = page.getByTestId('add-category');
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('category-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('category-dialog')).toBeHidden();
    await expect(add).toBeFocused();
  });

  test('visible focus: a focused button has a visible outline', async ({ page }) => {
    await signedInAs(page, 'ADMIN');
    await page.goto('/users');
    await page.getByTestId('add-user').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    const outline = await page.getByTestId('add-user').evaluate((el) => getComputedStyle(el).outlineStyle + '|' + getComputedStyle(el).outlineWidth);
    expect(outline).not.toMatch(/^none\|/);
  });
});
