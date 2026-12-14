import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { createAsset, createCategory, noBasemap, signedInAs } from './helpers.ts';

// T-21: FR-015 AC1–AC4, BR-10 on SCR-06 (the form) and SCR-07 (the details), Admin, Arabic.
const png = (background = '#2a7') => sharp({ create: { width: 60, height: 40, channels: 3, background } }).png().toBuffer();
const phoneJpeg = () =>
  sharp({ create: { width: 40, height: 20, channels: 3, background: '#a52' } })
    .withExif({ IFD0: { Make: 'SecretPhone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '24/1 42/1 49/1', GPSLongitudeRef: 'E', GPSLongitude: '46/1 40/1 31/1' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();

async function fillNew(page: Page, categoryId: number): Promise<void> {
  await page.goto('/assets/new');
  await page.getByLabel('اسم الأصل *').fill('أصل بصورة');
  await page.getByLabel('التصنيف *').selectOption(String(categoryId));
  await page.getByLabel('الحالة *').selectOption('GOOD');
  await page.getByTestId('set-location').click();
  await expect(page.getByTestId('picked-at')).toContainText('الموقع المحدد');
}
const choose = (page: Page, name: string, mimeType: string, buffer: Buffer) => page.getByTestId('image-input').setInputFiles({ name, mimeType, buffer });
/** The `src` of the shown image (it must exist). */
const srcOf = async (page: Page): Promise<string> => {
  const src = await page.getByTestId('asset-image').getAttribute('src');
  if (!src) throw new Error('no image src');
  return src;
};
const shown = (page: Page) => page.getByTestId('asset-image').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

test.describe('asset image (FR-015)', () => {
  test('AC1: a PNG is attached when registering; the details show it', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await expect(page.getByTestId('image-none')).toHaveText('لا توجد صورة');
    await choose(page, 'pole.png', 'image/png', await png());
    await expect(page.getByTestId('image-preview')).toBeVisible();
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(/\/assets\/\d+$/);
    await expect(page.getByTestId('asset-image')).toBeVisible();
    await expect.poll(() => shown(page)).toBe(true);
  });

  test('AC2: a text file renamed to .jpg is refused with the allowed types; the form keeps its input and nothing is saved', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'fake.jpg', 'image/jpeg', Buffer.from('this is plain text, not a picture'));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-image')).toContainText('JPG أو PNG');
    await expect(page).toHaveURL(/\/assets\/new$/);
    await expect(page.getByLabel('اسم الأصل *')).toHaveValue('أصل بصورة');
    await expect(page.getByTestId('image-input')).toBeFocused();
    // Without the bad file the same form saves.
    await page.getByTestId('image-clear').click();
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(/\/assets\/\d+$/);
    await expect(page.getByTestId('d-image')).toContainText('لا توجد صورة');
  });

  test('AC2: another type (.txt) is refused before anything is sent', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'notes.txt', 'text/plain', Buffer.from('hello'));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-image')).toContainText('JPG أو PNG');
  });

  test('AC3: an image over 5 MB is refused with a message stating the 5 MB limit', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'big.jpg', 'image/jpeg', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(5 * 1024 * 1024)]));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-image')).toContainText('5 ميجابايت');
    await expect(page).toHaveURL(/\/assets\/new$/);
  });

  test('AC4: replace, a refused replacement keeps the previous image, then remove', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    const a = await createAsset(page.request, c.id, { name: 'أصل التعديل' });
    // Attach a first image through the form.
    await page.goto(`/assets/${a.id}/edit`);
    await choose(page, 'one.png', 'image/png', await png('#c33'));
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
    const first = await srcOf(page);
    expect(first).toMatch(/^\/api\/images\/[0-9a-f]{32}\.png$/);

    // A replacement the server refuses (bad content, good name): the previous image stays.
    await page.goto(`/assets/${a.id}/edit`);
    await expect(page.getByRole('button', { name: 'حذف الصورة' })).toBeVisible();
    await choose(page, 'two.png', 'image/png', Buffer.from('not really a png'));
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('err-image')).toBeVisible();
    await page.goto(`/assets/${a.id}`);
    await expect(page.getByTestId('asset-image')).toHaveAttribute('src', first);
    await expect.poll(() => shown(page)).toBe(true);

    // A good replacement.
    await page.goto(`/assets/${a.id}/edit`);
    await choose(page, 'two.png', 'image/png', await png('#33c'));
    await expect(page.getByTestId('image-preview')).toBeVisible();
    await page.getByTestId('asset-save').click();
    await expect(page).toHaveURL(new RegExp(`/assets/${a.id}$`));
    const second = await srcOf(page);
    expect(second).not.toBe(first);
    expect((await page.request.get(first)).status()).toBe(404); // the old file was removed after the save

    // Remove.
    await page.goto(`/assets/${a.id}/edit`);
    await page.getByTestId('image-remove').click();
    await expect(page.getByTestId('image-none')).toHaveText('ستُحذف الصورة عند الحفظ.');
    await page.getByTestId('image-remove').click(); // keep: undo
    await expect(page.getByTestId('asset-image')).toBeVisible();
    await page.getByTestId('image-remove').click();
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('d-image')).toContainText('لا توجد صورة');
    expect((await page.request.get(second)).status()).toBe(404);
  });

  test('BR-10: a phone photo is saved without its location and device name, and the right way up', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'phone.jpg', 'image/jpeg', await phoneJpeg());
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('asset-image')).toBeVisible();
    const src = await srcOf(page);
    const bytes = await (await page.request.get(src)).body();
    expect(bytes.includes(Buffer.from('SecretPhone'))).toBe(false);
    const meta = await sharp(bytes).metadata();
    expect(meta.exif).toBeUndefined();
    expect([meta.width, meta.height]).toEqual([20, 40]);
  });

  test('a file that is gone shows "image unavailable" instead of a broken picture', async ({ page }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'p.png', 'image/png', await png());
    await page.getByTestId('asset-save').click();
    await expect(page.getByTestId('asset-image')).toBeVisible();
    await page.route('**/api/images/*', (route) => route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{"code":"NOT_FOUND"}' }));
    await page.reload();
    await expect(page.getByTestId('image-unavailable')).toHaveText('الصورة غير متاحة');
  });

  test('the image address needs a session', async ({ page, browser }) => {
    await noBasemap(page);
    await signedInAs(page, 'ADMIN');
    const c = await createCategory(page.request);
    await fillNew(page, c.id);
    await choose(page, 'p.png', 'image/png', await png());
    await page.getByTestId('asset-save').click();
    const src = await srcOf(page);
    const anon = await browser.newContext();
    expect((await anon.request.get(new URL(src, page.url()).href)).status()).toBe(401);
    await anon.close();
  });
});
