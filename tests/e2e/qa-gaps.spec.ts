import { expect, test } from '@playwright/test';
import { createAsset, createCategory, noBasemap, signedInAs } from './helpers.ts';

// Phase 05: acceptance criteria that no earlier test asserted directly (FR-014 AC1, FR-016 AC4, FR-030 AC1 / AC2, FR-032 AC2).
const EMPTY = { rows: [], total: 0, points: [], byStatus: { GOOD: 0, MAINT: 0, OUT: 0 }, page: 1, pageSize: 50 };

test('FR-014 AC1: the status list of the form offers exactly the three values', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'ADMIN');
  await page.goto('/assets/new');
  const values = await page.locator('#as option').evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
  expect(values).toEqual(['', 'GOOD', 'MAINT', 'OUT']); // the empty first entry is the "choose" prompt
});

test('FR-016 AC4: with no active assets the list shows the empty message, not an empty table', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  await page.route('**/api/assets?**', (route) => route.fulfill({ json: EMPTY }));
  await page.route('**/api/assets', (route) => route.fulfill({ json: EMPTY }));
  await page.goto('/assets/list');
  await expect(page.getByTestId('empty-state')).toContainText('لا توجد أصول مسجلة بعد.');
  await expect(page.getByTestId('asset-table')).toHaveCount(0);
});

const decimals = (text: string): [number, number] => {
  const found = text.match(/-?\d+\.\d+/g);
  if (!found || found.length < 2) throw new Error(`no coordinates in "${text}"`);
  return [Number(found[0]), Number(found[1])];
};

test('FR-030 AC1: the point picked by a click on the map is the one that is stored', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'ADMIN');
  const c = await createCategory(page.request);
  await page.goto('/assets/new');
  await page.getByLabel('اسم الأصل *').fill('أصل بنقرة');
  await page.getByLabel('التصنيف *').selectOption(String(c.id));
  await page.getByLabel('الحالة *').selectOption('GOOD');
  await page.getByTestId('picker').click({ position: { x: 120, y: 90 } });
  await expect(page.getByTestId('picker-pin')).toBeVisible();
  const picked = decimals((await page.getByTestId('picked-at').textContent()) ?? '');
  await page.getByTestId('asset-save').click();
  await expect(page).toHaveURL(/\/assets\/(\d+)$/);
  const id = page.url().split('/').pop();
  const stored = (await (await page.request.get(`/api/assets/${id}`)).json()) as { lat: number; lng: number };
  expect(stored.lat).toBeCloseTo(picked[0], 5);
  expect(stored.lng).toBeCloseTo(picked[1], 5);
});

test('FR-030 AC2: moving the point of an existing asset stores the new location', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'ADMIN');
  const c = await createCategory(page.request);
  const a = await createAsset(page.request, c.id, { lat: 24.7136, lng: 46.6753 });
  await page.goto(`/assets/${a.id}/edit`);
  await expect(page.getByTestId('picked-at')).toBeVisible();
  const before = decimals((await page.getByTestId('picked-at').textContent()) ?? '');
  await page.getByTestId('picker').click({ position: { x: 60, y: 60 } });
  await expect.poll(async () => decimals((await page.getByTestId('picked-at').textContent()) ?? '')[0]).not.toBeCloseTo(before[0], 6);
  const after = decimals((await page.getByTestId('picked-at').textContent()) ?? '');
  await page.getByTestId('asset-save').click(); // the nearby check may warn: no other asset is near, so it saves directly
  await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
  const stored = (await (await page.request.get(`/api/assets/${a.id}`)).json()) as { lat: number; lng: number };
  expect(stored.lat).toBeCloseTo(after[0], 5);
  expect(stored.lng).toBeCloseTo(after[1], 5);
});

test('FR-032 AC2: the three statuses have three different shapes (not colour alone)', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  const c = await createCategory(page.request);
  // Far apart so they stay single pins.
  await createAsset(page.request, c.id, { status: 'GOOD', lat: 24.7, lng: 46.7 });
  await createAsset(page.request, c.id, { status: 'MAINT', lat: 21.5, lng: 39.2 });
  await createAsset(page.request, c.id, { status: 'OUT', lat: 26.4, lng: 50.1 });
  await page.goto(`/assets?cat=${c.id}`);
  await expect(page.getByTestId('map')).toHaveAttribute('data-point-count', '3');
  const shapes = await page.evaluate(() => {
    // The legend uses the same symbols: read them there, where nothing is clustered.
    const legend = document.querySelector('[aria-label="دليل الحالات"]');
    return legend ? [...legend.querySelectorAll('svg')].map((s) => s.innerHTML.replace(/\s+/g, ' ').trim()) : [];
  });
  expect(shapes.length).toBeGreaterThanOrEqual(3);
  expect(new Set(shapes.slice(0, 3)).size).toBe(3);
  await expect(page.getByLabel('دليل الحالات')).toContainText('بحالة جيدة');
  await expect(page.getByLabel('دليل الحالات')).toContainText('يحتاج إلى صيانة');
  await expect(page.getByLabel('دليل الحالات')).toContainText('خارج الخدمة');
});

// BUG-02 (found by QA while taking the NFR-006 screenshots): the first view must show the Kingdom.
test('BUG-02 / NFR-006: on a phone the map is above the panels, not hidden under them', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  await page.goto('/assets');
  const map = await page.getByTestId('map').boundingBox();
  const panel = await page.getByTestId('filter-panel').boundingBox();
  if (!map || !panel) throw new Error('map or panel not found');
  expect(map.height).toBeGreaterThanOrEqual(300);
  expect(panel.y).toBeGreaterThanOrEqual(map.y + map.height - 1); // the filter panel starts where the map ends
});

test('BUG-02 / NFR-006: on a desktop the first view fits the Kingdom in the free area between the panels', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  await page.goto('/assets');
  await expect(page.getByTestId('map')).toHaveAttribute('data-zoom', /\d/);
  // Without the free-area padding the first view was 5.2 (the north under the figures, the south edge cut); fitted into the free area it is smaller.
  await expect.poll(async () => Number(await page.getByTestId('map').getAttribute('data-zoom'))).toBeLessThanOrEqual(4.9);
});

// BUG-03 (reported by the project owner after the release candidate): the zoom and map buttons sat on top of the KPI tiles.
test('BUG-03: on a desktop the map buttons stay in the free area and do not overlap the floating panels', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  await page.goto('/assets');
  await expect(page.getByTestId('map')).toHaveAttribute('data-zoom', /\d/);
  const panels = await page.locator('.toprow').boundingBox();
  const tools = await page.locator('.maplibregl-ctrl-top-left, [data-testid="map-tools"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(panels).not.toBeNull();
  const bottom = (panels?.y ?? 0) + (panels?.height ?? 0);
  for (const top of tools) expect(top).toBeGreaterThanOrEqual(bottom - 1);
  // and they still work: the zoom-in button is reachable by a real click
  await page.getByRole('button', { name: /zoom in|تكبير/i }).click();
});

// BUG-04 (reported by the project owner): the layers and basemap pop-ups opened outside the screen, so the buttons seemed dead.
// "visible" in Playwright is true even off-screen, so these tests check the position and then use the pop-up with a real click.
for (const lang of ['ar', 'en'] as const) {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    test(`BUG-04: layers and basemap pop-ups open inside the screen and work (${lang}, ${size.width}px)`, async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem('ga-lang', l), lang);
      await page.setViewportSize(size);
      await noBasemap(page);
      await signedInAs(page, 'VIEWER');
      await page.goto('/assets');
      await expect(page.getByTestId('map')).toHaveAttribute('data-zoom', /\d/);
      const inside = async (selector: string) => {
        const box = await page.locator(selector).boundingBox();
        expect(box).not.toBeNull();
        expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(size.width);
        expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height);
      };
      await page.getByTestId('btn-layers').click();
      await inside('.pop.layers');
      const layer = page.getByTestId('layer-assets');
      await layer.uncheck(); // a real click on the checkbox inside the pop-up
      await expect(layer).not.toBeChecked();
      await layer.check();
      await page.getByTestId('btn-layers').click();
      await page.getByTestId('btn-basemap').click();
      await inside('.pop.gallery');
      await page.locator('[data-testid^="basemap-"]').first().click();
      await expect(page.locator('[data-testid^="basemap-"][aria-pressed="true"]')).toHaveCount(1);
    });
  }
}
