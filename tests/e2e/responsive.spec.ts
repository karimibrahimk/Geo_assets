import { expect, test, type Page } from '@playwright/test';
import { createAsset, createCategory, noBasemap, signedInAs } from './helpers.ts';

// T-29 / FR-060 AC1–AC2 / NFR-007: no screen scrolls sideways at 390 x 844 or 1440 x 900; on desktop the map and the panel sit side by side.
const noSideScroll = async (page: Page, where: string) => {
  const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(widths.scroll, `${where}: page scrolls sideways`).toBeLessThanOrEqual(widths.client);
};

for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test.describe(`${size.width} x ${size.height}`, () => {
    test.use({ viewport: size });

    test('no screen scrolls sideways (Admin)', async ({ page }) => {
      await noBasemap(page);
      await signedInAs(page, 'ADMIN');
      const c = await createCategory(page.request, { nameAr: `تصنيف باسم طويل جدًا لاختبار التفاف ${Date.now() % 1e6}`, nameEn: `A very long category name to wrap ${Date.now() % 1e6}` });
      const a = await createAsset(page.request, c.id, { name: 'أصل باسم طويل جدًا يتجاوز عرض الشاشة الصغيرة بكثير ويجب أن يلتف' });
      for (const url of ['/assets', `/assets/list?cat=${c.id}`, `/assets/${a.id}`, `/assets/${a.id}/edit`, '/assets/new', '/dashboard', '/categories', '/users', '/more']) {
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        await noSideScroll(page, url);
      }
      await page.goto('/signin');
      await noSideScroll(page, '/signin');
    });

    test('no screen scrolls sideways (Viewer)', async ({ page }) => {
      await noBasemap(page);
      await signedInAs(page, 'VIEWER');
      for (const url of ['/assets', '/assets/list', '/dashboard']) {
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        await noSideScroll(page, url);
      }
    });
  });
}

test.describe('layout', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('FR-060 AC2: on desktop the map and the filter panel sit side by side (the panel floats at the side of the map)', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    await page.goto('/assets');
    const map = await page.getByTestId('map').boundingBox();
    const panel = await page.getByTestId('filter-panel').boundingBox();
    if (!map || !panel) throw new Error('map or panel missing');
    expect(map.width).toBeGreaterThan(1000);
    expect(panel.width).toBeLessThan(map.width / 3);
    expect(panel.x + panel.width).toBeLessThanOrEqual(map.x + map.width + 1);
    expect(panel.x).toBeGreaterThanOrEqual(map.x - 1);
    expect(panel.y).toBeGreaterThanOrEqual(0);
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('FR-060 AC1: the phone has a bottom bar and the list shows cards', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id);
    await page.goto(`/assets/list?cat=${c.id}`);
    await expect(page.getByTestId('asset-cards')).toBeVisible();
    await expect(page.getByTestId('asset-table')).toBeHidden();
    await expect(page.locator('nav.bottombar')).toBeVisible();
  });
});
