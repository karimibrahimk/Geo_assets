import { expect, test, type Page } from '@playwright/test';
import { createAsset, createCategory, noBasemap, signedInAs } from './helpers.ts';

// M3/M4/M5: FR-010…FR-018, FR-030…FR-036, FR-040…FR-042, FR-051 on SCR-03…SCR-07 (Admin and Viewer, AR; English where noted).

/** Total markers on the map: pins plus the sum of the numbers on clusters. */
async function markerTotal(page: Page): Promise<number> {
  return page.evaluate(() => {
    const pins = document.querySelectorAll('.pin').length;
    const clusters = [...document.querySelectorAll('.clu')].reduce((n, el) => n + Number((el.getAttribute('aria-label') ?? '').split(':')[0]), 0);
    return pins + clusters;
  });
}
const apiTotal = async (page: Page, qs: string): Promise<number> => ((await (await page.request.get(`/api/assets${qs}`)).json()) as { total: number }).total;

test.describe('map (SCR-03)', () => {
  test('FR-031 AC1 / FR-032: every active asset is on the map; the legend names the 3 statuses; a cluster lists the status counts', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id, { status: 'GOOD', lat: 24.7, lng: 46.7 });
    await createAsset(page.request, c.id, { status: 'MAINT', lat: 24.7, lng: 46.7 });
    await createAsset(page.request, c.id, { status: 'OUT', lat: 24.7, lng: 46.7 });
    await createAsset(page.request, c.id, { status: 'GOOD', archived: true, lat: 21.5, lng: 39.2 });
    await page.goto(`/assets?cat=${c.id}`);
    await expect(page.getByTestId('map')).toHaveAttribute('data-point-count', '3');
    await expect.poll(() => markerTotal(page)).toBe(3);
    await expect(page.getByLabel('دليل الحالات')).toContainText('بحالة جيدة');
    await expect(page.getByLabel('دليل الحالات')).toContainText('يحتاج إلى صيانة');
    await expect(page.getByLabel('دليل الحالات')).toContainText('خارج الخدمة');
    const label = await page.locator('.clu').first().getAttribute('aria-label');
    expect(label).toMatch(/^3: بحالة جيدة 1، يحتاج إلى صيانة 1، خارج الخدمة 1$/);
    await expect(page.getByTestId('kpi-all-value')).toHaveText('3');
  });

  test('the number of markers equals the active count from the API (all assets)', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    // The shared test database changes while other tests run, so the count is taken from the very answer the map received.
    const [answer] = await Promise.all([page.waitForResponse((r) => r.request().method() === 'GET' && new URL(r.url()).pathname === '/api/assets' && new URL(r.url()).search === ''), page.goto('/assets')]);
    const body = (await answer.json()) as { total: number; points: unknown[] };
    expect(body.points.length).toBe(body.total);
    await expect(page.getByTestId('map')).toHaveAttribute('data-point-count', String(body.total));
    await expect.poll(() => markerTotal(page)).toBe(body.total);
  });

  test('FR-033: selecting a pin shows number, name, category, status; an Admin sees Edit and Delete, a Viewer does not (FR-003)', async ({ page }) => {
    await noBasemap(page);
    const c = await createCategory(page.request);
    await signedInAs(page, 'ADMIN');
    const a = await createAsset(page.request, c.id, { name: 'عمود البطاقة', status: 'MAINT', lat: 24.7, lng: 46.7 });
    await page.goto(`/assets?cat=${c.id}`);
    await page.locator('.pin').first().click();
    const card = page.getByTestId('asset-card');
    await expect(card.getByTestId('card-number')).toHaveText(a.number);
    await expect(card).toContainText('عمود البطاقة');
    await expect(card).toContainText(c.nameAr);
    await expect(card).toContainText('يحتاج إلى صيانة');
    await expect(card.getByTestId('card-edit')).toBeVisible();
    await expect(card.getByTestId('card-delete')).toBeVisible();
    await card.getByTestId('card-details').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));

    await page.context().clearCookies();
    await signedInAs(page, 'VIEWER');
    await page.goto(`/assets?cat=${c.id}`);
    await page.locator('.pin').first().click();
    await expect(page.getByTestId('asset-card')).toBeVisible();
    await expect(page.getByTestId('card-edit')).toHaveCount(0);
    await expect(page.getByTestId('card-delete')).toHaveCount(0);
    await expect(page.getByTestId('add-asset')).toHaveCount(0);
  });

  test('FR-031 AC3: with no active assets the map shows the empty message', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    await page.route('**/api/assets', (route) => route.fulfill({ json: { rows: [], total: 0, points: [], byStatus: { GOOD: 0, MAINT: 0, OUT: 0 }, page: 1, pageSize: 50 } }));
    await page.goto('/assets');
    await expect(page.getByTestId('empty-state')).toContainText('لا توجد أصول مسجلة بعد.');
  });

  test('ADR-0005: with no satellite key the gallery has no satellite option', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    await page.goto('/assets');
    await page.getByTestId('btn-basemap').click();
    await expect(page.getByTestId('gallery')).toBeVisible();
    await expect(page.getByTestId('basemap-satellite')).toHaveCount(0);
    for (const id of ['streets', 'dark', 'none']) await expect(page.getByTestId(`basemap-${id}`)).toBeVisible();
    await page.getByTestId('basemap-none').click();
    await expect(page.getByTestId('basemap-none')).toHaveAttribute('aria-pressed', 'true');
  });

  test('layers: the assets layer can be hidden', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    await page.goto('/assets');
    await page.getByTestId('btn-layers').click();
    await page.getByTestId('layer-assets').uncheck();
    await expect(page.getByTestId('map-stage')).toHaveClass(/hide-assets/);
  });
});

test.describe('search, filters, list (SCR-03 / SCR-04)', () => {
  test('FR-034 AC3 / AC4 / AC2: Arabic letter forms, diacritics and English case are found; no match shows the message', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id, { name: 'إنارة الشارع' });
    await createAsset(page.request, c.id, { name: 'مُضيء' });
    await createAsset(page.request, c.id, { name: 'Oak Tree' });
    await page.goto(`/assets/list?cat=${c.id}`);
    await expect(page.getByTestId('result-count')).toContainText('3');
    for (const [text, count] of [['انارة', 1], ['مضيء', 1], ['مُضيء', 1], ['oAK tREE', 1]] as const) {
      await page.getByTestId('search').fill(text);
      await expect(page.getByTestId('result-count')).toContainText(String(count));
      await expect(page).toHaveURL(new RegExp(`q=`));
    }
    await page.getByTestId('search').fill('zzzzzz');
    await expect(page.getByTestId('empty-state')).toContainText('لا توجد أصول مطابقة للبحث.');
    await page.getByTestId('empty-clear').click(); // clears the search and every filter, the category too
    await expect(page.getByTestId('search')).toHaveValue('');
    await expect(page).not.toHaveURL(/cat=|q=/);
    await expect(page.getByTestId('asset-table')).toBeVisible(); // everything is listed again (other tests add assets meanwhile, so no exact count)
  });

  test('FR-034 AC5: list count = map points = tile total for 5 filter combinations', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    const a = await createCategory(page.request);
    const b = await createCategory(page.request);
    for (const [cat, status, day] of [[a, 'GOOD', '2026-01-10'], [a, 'MAINT', '2026-03-10'], [b, 'OUT', '2026-06-10'], [b, 'GOOD', '2026-06-11'], [a, 'GOOD', '2026-09-01']] as const) {
      await createAsset(page.request, cat.id, { status, registeredOn: day });
    }
    const combos = [`cat=${a.id}`, `cat=${b.id}&st=GOOD`, `cat=${a.id}&from=2026-03-01&to=2026-06-30`, `cat=${b.id}&st=OUT`, `cat=${a.id}&st=GOOD&from=2026-02-01`];
    for (const qs of combos) {
      const expected = await apiTotal(page, `?${qs}`);
      await page.goto(`/assets/list?${qs}`);
      await expect(page.getByTestId('result-count')).toContainText(String(expected));
      await page.getByTestId('view-map').click();
      await expect(page.getByTestId('map')).toHaveAttribute('data-point-count', String(expected));
      await expect(page).toHaveURL(new RegExp(qs.split('&')[0] ?? ''));
    }
  });

  test('T-25: the view switch keeps the same search and filters; back restores the earlier results', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id, { status: 'OUT', name: 'مطابق' });
    await createAsset(page.request, c.id, { status: 'GOOD', name: 'آخر' });
    await page.goto('/assets');
    await page.getByTestId('btn-layers').click(); // map is up
    await page.getByTestId('ftoggle-cat').click();
    await page.getByTestId(`cat-${c.id}`).click();
    await expect(page).toHaveURL(new RegExp(`cat=${c.id}`));
    await page.getByTestId('kpi-OUT').click();
    await expect(page).toHaveURL(/st=OUT/);
    await expect(page.getByTestId('result-count')).toContainText('1');
    await page.getByTestId('view-list').click();
    await expect(page).toHaveURL(new RegExp(`/assets/list\\?.*st=OUT`));
    await expect(page.getByTestId('result-count')).toContainText('1');
    await expect(page.getByTestId('asset-table')).toContainText('مطابق');
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/assets\\?.*st=OUT`));
    await expect(page.getByTestId('kpi-OUT')).toHaveAttribute('aria-pressed', 'true');
  });

  test('FR-016: 50 rows per page ordered by number; the page is in the address; back works', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    for (let i = 0; i < 55; i++) await createAsset(page.request, c.id, { name: `صف ${i}` });
    await page.goto(`/assets/list?cat=${c.id}`);
    await expect(page.getByTestId('asset-table').locator('tbody tr')).toHaveCount(50);
    await expect(page.getByTestId('page-of')).toHaveText('1 / 2');
    await page.getByTestId('page-next').click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByTestId('asset-table').locator('tbody tr')).toHaveCount(5);
    await page.goBack();
    await expect(page.getByTestId('asset-table').locator('tbody tr')).toHaveCount(50);
    const numbers = await page.getByTestId('asset-table').locator('tbody tr td:first-child').allInnerTexts();
    expect([...numbers].sort()).toEqual(numbers);
  });

  test('FR-034 AC6 / FR-051: a "from" date after "to" is not applied and says why; typed dates are DD/MM/YYYY; invalid text is flagged', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id, { registeredOn: '2026-03-10' });
    await page.goto(`/assets/list?cat=${c.id}`);
    await page.getByTestId('ftoggle-date').click();
    await page.locator('#ffr').fill('01072026');
    await expect(page.locator('#ffr')).toHaveValue('01/07/2026');
    await page.locator('#fto').fill('01012026');
    await expect(page.getByTestId('range-error')).toHaveText('تاريخ البداية بعد تاريخ النهاية — لم يتم تطبيق الفلتر.');
    await expect(page.getByTestId('result-count')).toContainText('1'); // not applied
    await page.locator('#fto').fill('31022026');
    await expect(page.locator('#fto-err')).toHaveText('اكتب التاريخ بصيغة يوم/شهر/سنة، مثل 31/12/2026.');
    await page.locator('#ffr').fill('');
    await page.locator('#fto').fill('');
    await page.locator('#ffr').fill('10032026');
    await page.locator('#fto').fill('10032026');
    await expect(page.getByTestId('result-count')).toContainText('1'); // inclusive
    await expect(page.getByTestId('asset-table')).toContainText('10/03/2026');
  });

  test('FR-051: every date in the list matches DD/MM/YYYY, in Arabic and English', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id);
    for (const lang of ['ar', 'en']) {
      await page.goto(`/assets/list?cat=${c.id}`);
      if (lang === 'en') await page.getByTestId('lang-btn').first().click();
      const date = await page.getByTestId('asset-table').locator('tbody tr td:nth-child(5)').first().innerText();
      expect(date).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    }
  });
});

test.describe('details, form, archive (SCR-05 / SCR-06)', () => {
  test('FR-013 AC1 / AC2: the details show all fields; empty notes and image say so; an archived or unknown id is "not available"', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'تفاصيل', status: 'OUT', registeredOn: '2026-03-09' });
    const gone = await createAsset(page.request, c.id, { archived: true });
    await page.goto(`/assets/${a.id}`);
    await expect(page.getByTestId('d-number')).toHaveText(a.number);
    await expect(page.getByTestId('d-name')).toHaveText('تفاصيل');
    await expect(page.getByTestId('d-category')).toHaveText(c.nameAr);
    await expect(page.getByTestId('d-status')).toContainText('خارج الخدمة');
    await expect(page.getByTestId('d-date')).toHaveText('09/03/2026');
    await expect(page.getByTestId('d-location')).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
    await expect(page.getByTestId('d-notes')).toContainText('لا توجد ملاحظات');
    await expect(page.getByTestId('d-image')).toContainText('لا توجد صورة');
    await expect(page.getByTestId('details-edit')).toHaveCount(0); // Viewer
    await page.goto(`/assets/${gone.id}`);
    await expect(page.getByTestId('not-available')).toBeVisible();
    await page.goto('/assets/99999999');
    await expect(page.getByTestId('not-available')).toBeVisible();
  });

  test('FR-013: "Show on map" opens the map with the asset selected', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'على الخريطة' });
    await page.goto(`/assets/${a.id}`);
    await page.getByTestId('show-on-map').click();
    await expect(page).toHaveURL(/\/assets$/);
    await expect(page.getByTestId('card-number')).toHaveText(a.number);
  });

  test('FR-010 / FR-017 / FR-018 / FR-030 (keyboard) : register an asset with the keyboard-only location; number and date are generated', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await page.goto('/assets/new');
    await expect(page.getByTestId('f-number')).toHaveText('يُولَّد تلقائيًا عند الحفظ');
    await page.getByLabel('اسم الأصل *').fill('  أصل جديد  ');
    await page.getByLabel('التصنيف *').selectOption(String(c.id));
    await page.getByLabel('الحالة *').selectOption('MAINT');
    await page.getByLabel('الملاحظات').fill('  ملاحظة  ');
    await page.getByTestId('set-location').click(); // the map centre, no pointer needed (D-03)
    await expect(page.getByTestId('picked-at')).toContainText('الموقع المحدد');
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(/\/assets\/\d+$/);
    await expect(page.getByTestId('d-number')).toHaveText(/^A-\d{6,}$/);
    await expect(page.getByTestId('d-name')).toHaveText('أصل جديد');
    await expect(page.getByTestId('d-date')).toHaveText(/^\d{2}\/\d{2}\/\d{4}$/);
    await expect(page.getByTestId('d-status')).toContainText('يحتاج إلى صيانة');
    await expect(page.getByTestId('d-category')).toHaveText(c.nameAr);
  });

  test('FR-010 AC / FR-021 AC1 / FR-030 AC3: required fields and the location are indicated; focus goes to the first; input is kept', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    await page.goto('/assets/new');
    await page.getByLabel('اسم الأصل *').fill('   ');
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-name')).toHaveText('هذا الحقل مطلوب.');
    await expect(page.getByTestId('err-categoryId')).toHaveText('اختر التصنيف.');
    await expect(page.getByTestId('err-status')).toHaveText('اختر الحالة.');
    await expect(page.getByTestId('err-location')).toHaveText('حدّد موقع الأصل على الخريطة.');
    await expect(page.getByLabel('اسم الأصل *')).toBeFocused();
    await expect(page.getByLabel('اسم الأصل *')).toHaveAttribute('aria-describedby', 'an-err');
    await page.getByLabel('اسم الأصل *').fill('ع'.repeat(101));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-name')).toHaveText('الحد الأقصى 100 حرف.');
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('ع'.repeat(101));
  });

  test('FR-036: a location outside the Kingdom is refused with the reason; the input is kept', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await page.goto('/assets/new');
    await page.getByLabel('اسم الأصل *').fill('خارج');
    await page.getByLabel('التصنيف *').selectOption(String(c.id));
    await page.getByLabel('الحالة *').selectOption('GOOD');
    const box = await page.getByTestId('picker').boundingBox();
    if (!box) throw new Error('picker not visible');
    await page.mouse.click(box.x + 6, box.y + 6); // the far corner of the Kingdom's bounds: outside the border
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-location')).toHaveText('يجب أن يكون الموقع داخل المملكة العربية السعودية.');
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('خارج');
  });

  test('FR-035: editing the category to one with an asset at the same point shows the nearby warning; cancel keeps the input; save anyway saves', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const mine = await createCategory(page.request);
    const other = await createCategory(page.request);
    const neighbour = await createAsset(page.request, other.id, { name: 'الجار', lat: 24.7136, lng: 46.6753 });
    const a = await createAsset(page.request, mine.id, { name: 'المعدّل', lat: 24.7136, lng: 46.6753 });
    await page.goto(`/assets/${a.id}/edit`);
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('المعدّل');
    await page.getByLabel('التصنيف *').selectOption(String(other.id));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('near-dialog')).toBeVisible();
    await expect(page.getByTestId('near-list')).toContainText(neighbour.number);
    await expect(page.getByTestId('near-list')).toContainText('الجار');
    await expect(page.getByTestId('near-list')).toContainText('0.0 م');
    await page.getByTestId('near-back').click();
    await expect(page.getByLabel('التصنيف *')).toHaveValue(String(other.id)); // the form keeps the input
    await page.getByTestId('asset-save').click();
    await page.getByTestId('near-save').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
    await expect(page.getByTestId('d-category')).toHaveText(other.nameAr);
  });

  test('FR-035 AC5 / FR-011: an edit that changes neither location nor category runs no check; number and date are read-only; the status keeps only the new value', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await createAsset(page.request, c.id, { name: 'جار قريب', lat: 24.7136, lng: 46.6753 });
    const a = await createAsset(page.request, c.id, { name: 'قبل', status: 'GOOD', lat: 24.7136, lng: 46.6753, registeredOn: '2026-02-03' });
    await page.goto(`/assets/${a.id}/edit`);
    await expect(page.getByTestId('f-number')).toHaveText(a.number);
    await expect(page.getByTestId('f-date')).toHaveText('03/02/2026');
    await page.getByLabel('اسم الأصل *').fill('بعد');
    await page.getByLabel('الحالة *').selectOption('OUT');
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`)); // no dialog in between
    await expect(page.getByTestId('d-name')).toHaveText('بعد');
    await expect(page.getByTestId('d-status')).toHaveText('خارج الخدمة');
    await expect(page.getByTestId('d-number')).toHaveText(a.number);
    await expect(page.getByTestId('d-date')).toHaveText('03/02/2026');
  });

  test('FR-012: delete asks first; cancel keeps it; confirm archives: gone from the list, the map and its address', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'للحذف' });
    await page.goto(`/assets/${a.id}`);
    await page.getByTestId('details-delete').click();
    await expect(page.getByTestId('archive-dialog')).toContainText(a.number);
    await page.getByRole('button', { name: 'إلغاء' }).click();
    await expect(page.getByTestId('d-number')).toBeVisible();
    await page.getByTestId('details-delete').click();
    await page.getByTestId('dialog-confirm').click();
    await expect(page).toHaveURL(/\/assets$/);
    expect(await apiTotal(page, `?cat=${c.id}`)).toBe(0);
    await page.goto(`/assets/list?cat=${c.id}`);
    await expect(page.getByTestId('empty-state')).toBeVisible();
    await page.goto(`/assets/${a.id}`);
    await expect(page.getByTestId('not-available')).toBeVisible();
    const res = await page.request.get(`/api/assets/${a.id}`);
    expect(res.status()).toBe(404);
  });

  test('a Viewer cannot open the form (no access)', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    await page.goto('/assets/new');
    await expect(page.getByTestId('no-access')).toBeVisible();
  });
});

test.describe('dashboard (SCR-07)', () => {
  test('FR-040…042: the numbers equal the API and sum to the total; a status change and an archive show on the next open', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { status: 'GOOD' });
    await createAsset(page.request, c.id, { status: 'MAINT' });
    await page.goto('/dashboard');
    const read = async () => {
      const d = (await (await page.request.get('/api/dashboard')).json()) as { total: number; byStatus: Record<string, number>; byCategory: { id: number; count: number }[] };
      return d;
    };
    // other tests add assets at the same time, so the screen is checked against itself (one response), not against a second read
    const num = async (id: string) => Number(await page.getByTestId(id).innerText());
    await expect(page.getByTestId('dash-total-value')).toBeVisible();
    expect((await num('dash-GOOD-value')) + (await num('dash-MAINT-value')) + (await num('dash-OUT-value'))).toBe(await num('dash-total-value'));
    const d = await read();
    expect(d.byStatus.GOOD + d.byStatus.MAINT + d.byStatus.OUT).toBe(d.total);
    expect(d.byCategory.reduce((n, x) => n + x.count, 0)).toBe(d.total);
    await expect(page.getByTestId(`cat-row-${c.id}`)).toContainText(c.nameAr);
    await expect(page.getByTestId(`cat-row-${c.id}`).locator('b')).toHaveText('2');
    // archive one → it counts less on reopen
    await page.context().clearCookies();
    await signedInAs(page, 'ADMIN');
    const res = await page.request.post(`/api/assets/${a.id}/archive`, { data: { version: 1 } });
    expect(res.status()).toBe(204);
    await page.goto('/dashboard');
    await expect(page.getByTestId(`cat-row-${c.id}`).locator('b')).toHaveText('1');
  });

  test('FR-041 AC2: a category with no active assets appears with 0', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    const c = await createCategory(page.request);
    await page.goto('/dashboard');
    await expect(page.getByTestId(`cat-row-${c.id}`).locator('b')).toHaveText('0');
  });
});

test.describe('concurrent edit (T-37, NFR-012)', () => {
  test('a second browser saves first → message, input kept, latest viewable, retry succeeds', async ({ page, browser }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'الأصلي', lat: 24.7136, lng: 46.6753 });
    await page.goto(`/assets/${a.id}/edit`);
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('الأصلي');

    // another Admin, in another browser context, saves first
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signedInAs(otherPage, 'ADMIN');
    const saved = await otherPage.request.patch(`/api/assets/${a.id}`, { data: { name: 'نسخة الآخر', categoryId: c.id, status: 'OUT', lat: 24.7136, lng: 46.6753, version: 1 } });
    expect(saved.status()).toBe(200);
    await other.close();

    await page.getByLabel('اسم الأصل *').fill('نسختي');
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('stale-dialog')).toBeVisible();
    await page.getByTestId('stale-view').click();
    await expect(page.getByTestId('stale-diff')).toContainText('نسخة الآخر');
    await expect(page.getByTestId('stale-diff')).toContainText('نسختي');
    await page.getByTestId('stale-cancel').click();
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('نسختي'); // input kept
    await page.getByTestId('asset-save').click();
    await page.getByTestId('stale-retry').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
    await expect(page.getByTestId('d-name')).toHaveText('نسختي');
  });

  test('an asset archived meanwhile disables saving', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'سيُؤرشف' });
    await page.goto(`/assets/${a.id}/edit`);
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('سيُؤرشف');
    expect((await page.request.post(`/api/assets/${a.id}/archive`, { data: { version: 1 } })).status()).toBe(204);
    await page.getByLabel('اسم الأصل *').fill('تعديل');
    await page.getByTestId('asset-save').click();
    // an archived asset answers 404: the form shows "not available" (nothing can be saved)
    await expect(page.getByTestId('not-available')).toBeVisible();
  });
});

test('FR-050 AC2 / AC4, BR-17: switching the language on every screen changes the interface text, never an asset name', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'ADMIN');
  const c = await createCategory(page.request, { nameAr: `تصنيف عربي ${Date.now()}`, nameEn: `English category ${Date.now()}` });
  const name = `اسم أصل بالعربية ${Date.now()}`;
  const a = await createAsset(page.request, c.id, { name });
  await page.goto(`/assets/list?cat=${c.id}`);
  await page.getByTestId('lang-btn').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('asset-table')).toContainText(name); // the stored name is not translated
  await expect(page.getByTestId('asset-table')).toContainText(c.nameEn); // the category follows the language
  await expect(page.getByRole('columnheader', { name: 'Asset name' })).toBeVisible();
  for (const [url, text] of [[`/assets/${a.id}`, 'Registration date'], ['/dashboard', 'Assets by status'], ['/categories', 'Add category'], ['/users', 'Add user'], ['/assets', 'Assets map'], ['/assets/new', 'New asset']] as const) {
    await page.goto(url);
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await page.goto(`/assets/${a.id}`);
  await expect(page.getByTestId('d-name')).toHaveText(name);
});

test.describe('satellite basemap (T-39, ADR-0005)', () => {
  const style = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#456' } }] };
  const config = (key: boolean) => ({ basemaps: [...(key ? [{ id: 'satellite', style: 'https://basemapstyles-api.arcgis.com/mock-imagery' }] : []), { id: 'streets', style: 'https://tiles.openfreemap.org/styles/liberty' }, { id: 'dark', style: 'https://tiles.openfreemap.org/styles/dark' }, { id: 'none', style: null }], default: key ? 'satellite' : 'streets', ...(key ? { esriKey: 'test-key' } : {}) });

  test('with a key: satellite is the default and the Esri attribution is visible', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    await page.route('**/api/config', (route) => route.fulfill({ json: config(true) }));
    await page.route('https://basemapstyles-api.arcgis.com/**', (route) => route.fulfill({ json: style }));
    await page.goto('/assets');
    await expect(page.getByTestId('esri-attribution')).toContainText('Powered by Esri');
    await expect(page.getByTestId('esri-attribution')).toContainText('Esri, Vantor, Earthstar Geographics, and the GIS User Community');
    await page.getByTestId('btn-basemap').click();
    await expect(page.getByTestId('basemap-satellite')).toHaveAttribute('aria-pressed', 'true');
  });

  test('a refused key: the map falls back to streets, says so, and there is no error loop', async ({ page }) => {
    await signedInAs(page, 'VIEWER');
    let requests = 0;
    await page.route('**/api/config', (route) => route.fulfill({ json: config(true) }));
    await page.route('https://basemapstyles-api.arcgis.com/**', (route) => {
      requests += 1;
      return route.fulfill({ status: 498, json: { error: { code: 498, message: 'Invalid token' } } });
    });
    await page.goto('/assets');
    await expect(page.getByTestId('tiles-failed')).toBeVisible();
    await expect(page.getByTestId('esri-attribution')).toHaveCount(0);
    await page.waitForTimeout(2000);
    expect(requests).toBeLessThan(5);
  });
});

test.describe('my location (T-36, FR-037 COULD)', () => {
  test('AC1 / AC2: with permission the map moves to the device, but the asset location is only what the Admin picks', async ({ browser }) => {
    const context = await browser.newContext({ geolocation: { latitude: 21.5, longitude: 39.2 }, permissions: ['geolocation'] });
    const page = await context.newPage();
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    await page.goto('/assets/new');
    await page.getByTestId('my-location').click();
    await expect(page.getByTestId('loc-denied')).toHaveCount(0);
    await expect(page.getByTestId('picked-at')).toContainText('اضغط على الخريطة'); // nothing was picked by the button
    // the map flies to the device (animated); once it arrives, the centre is near 21.5, and only then does "Set location here" pick it
    await expect
      .poll(async () => {
        await page.getByTestId('set-location').click();
        return page.getByTestId('picked-at').innerText();
      })
      .toMatch(/ 21\.[3-9]\d*، 39\.\d+/);
    await context.close();
  });

  test('AC3: permission refused → the message, and registration works by picking on the map', async ({ browser }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await page.goto('/assets/new');
    await page.getByTestId('my-location').click();
    await expect(page.getByTestId('loc-denied')).toHaveText('تعذر الوصول إلى موقعك — حدّد الموقع على الخريطة.');
    await page.getByLabel('اسم الأصل *').fill('بدون موقع الجهاز');
    await page.getByLabel('التصنيف *').selectOption(String(c.id));
    await page.getByLabel('الحالة *').selectOption('GOOD');
    await page.getByTestId('set-location').click();
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(/\/assets\/\d+$/);
    await context.close();
  });
});

test('FR-013: "Show on map" from the LIST also opens the card and moves the map to the asset', async ({ page }) => {
  await noBasemap(page);
  await signedInAs(page, 'VIEWER');
  const c = await createCategory(page.request);
  const a = await createAsset(page.request, c.id, { name: 'بعيد', lat: 21.5, lng: 39.2 });
  await page.goto(`/assets/list?cat=${c.id}`);
  await page.getByTestId('row-' + a.id).getByTestId(`onmap-${a.id}`).click();
  await expect(page).toHaveURL(new RegExp(`/assets\\?cat=${c.id}`));
  await expect(page.getByTestId('card-number')).toHaveText(a.number);
  // the map moved to street level (the home view of the whole Kingdom is about zoom 4)
  await expect.poll(async () => Number(await page.getByTestId('map').getAttribute('data-zoom'))).toBeGreaterThan(15);
});

test('a list page past the last one shows the last page, with the pager', async ({ page }) => {
  await signedInAs(page, 'VIEWER');
  const c = await createCategory(page.request);
  for (let i = 0; i < 52; i++) await createAsset(page.request, c.id);
  await page.goto(`/assets/list?cat=${c.id}&page=9`);
  await expect(page.getByTestId('pager')).toBeVisible();
  await expect(page.getByTestId('page-of')).toHaveText('2 / 2');
});
