import { expect, test } from '@playwright/test';
import { signedInAs } from './helpers.ts';

// T-03 (FR-050 AC1–AC3, BR-18): Arabic RTL first, English LTR after the switch, kept after a reload; appearance kept.
// Signed in through the API first (T-04); the Viewer / Admin navigation checks are in auth.spec.ts.
test('first visit is Arabic RTL; switching gives English LTR and survives a reload', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/dashboard');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'ar');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('nav-dashboard')).toHaveText('لوحة المؤشرات');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('لوحة المؤشرات');

  await page.getByTestId('lang-btn').click();
  await expect(html).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('dir', 'ltr');
  await expect(page.getByTestId('nav-dashboard')).toHaveText('Dashboard');

  await page.reload();
  await expect(html).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard');
});

test('appearance switch is kept after a reload', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/dashboard');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.getByTestId('theme-btn').click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('the map page has no top bar; its menu opens the navigation drawer', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  await page.goto('/assets');
  await expect(page.getByTestId('topbar')).toHaveCount(0);
  const drawer = page.getByTestId('drawer');
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await page.getByTestId('menu-btn').click();
  await expect(drawer).toHaveAttribute('aria-hidden', 'false');
  await expect(drawer.getByTestId('nav-assets')).toBeFocused(); // first entry, as in the prototype
  await expect(drawer.getByTestId('nav-assets')).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('menu-btn')).toBeFocused();
});

test('font and icons come from our own origin (ADR-0020)', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) external.push(r.url());
  });
  await page.goto('/dashboard');
  await expect(page.locator('.brand .bi-geo-alt-fill')).toBeVisible();
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Tajawal' && f.status === 'loaded').length;
  });
  expect(loaded).toBeGreaterThan(0);
  expect(await page.locator('body').evaluate((b) => getComputedStyle(b).fontFamily)).toContain('Tajawal');
  expect(external).toEqual([]);
});
