import { existsSync, readdirSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { imageDir, MAX_IMAGE_BYTES, sweepImages } from '../../../src/server/images/images.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-21 · FR-015 AC1–AC4 · BR-10 · ADR-0009 · P-07, P-04, P-08. Images are made here with sharp (no binary fixtures).
const ORIGIN = 'http://localhost';
const png = (w = 40, h = 20) => sharp({ create: { width: w, height: h, channels: 3, background: '#2a7' } }).png().toBuffer();
/** A JPEG with a GPS position, a device name and orientation 6 (the camera was turned 90°): 40 wide, 20 high as stored. */
const phoneJpeg = () =>
  sharp({ create: { width: 40, height: 20, channels: 3, background: '#a52' } })
    .withExif({ IFD0: { Make: 'SecretPhone', Software: 'PhoneOS 1' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '24/1 42/1 49/1', GPSLongitudeRef: 'E', GPSLongitude: '46/1 40/1 31/1' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();

describe('asset images', () => {
  let t: TestApp;
  let admin: string;
  let viewer: string;
  let cat: { Id: number };
  beforeAll(async () => {
    t = await startTestApp();
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
    viewer = createSession(t.db, (await t.data.user({ username: unique('vw.'), role: 'VIEWER' })).Id, systemClock);
    cat = t.data.category({ nameAr: 'أعمدة', nameEn: 'Poles' });
  });
  afterAll(async () => {
    await t.close();
  });

  const dir = () => imageDir(t.config.dataDir);
  const files = () => readdirSync(dir()).sort();
  const data = (over: Record<string, unknown> = {}) => ({ name: 'Pole', categoryId: cat.Id, status: 'GOOD', lat: 24.7136, lng: 46.6753, ...over });

  /** A multipart body by hand: `data` JSON, an optional `image` file, optional `removeImage`. */
  function form(fields: { data?: unknown; image?: Buffer; imageName?: string; removeImage?: boolean; raw?: string }) {
    const boundary = '----t21boundary';
    const chunks: Buffer[] = [];
    const text = (name: string, value: string) => chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
    if (fields.raw !== undefined) text('data', fields.raw);
    else if (fields.data !== undefined) text('data', JSON.stringify(fields.data));
    if (fields.removeImage) text('removeImage', 'true');
    if (fields.image) {
      chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${fields.imageName ?? 'photo.jpg'}"\r\nContent-Type: image/jpeg\r\n\r\n`), fields.image, Buffer.from('\r\n'));
    }
    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    return { payload: Buffer.concat(chunks), headers: { 'content-type': `multipart/form-data; boundary=${boundary}`, origin: ORIGIN, host: 'localhost' } };
  }
  const send = (method: 'POST' | 'PATCH', url: string, fields: Parameters<typeof form>[0], cookie = admin) => {
    const f = form(fields);
    return t.app.inject({ method, url, payload: f.payload, headers: f.headers, cookies: { ga_sid: cookie } });
  };
  const get = (url: string, cookie: string | null = admin) => t.app.inject({ method: 'GET', url, ...(cookie ? { cookies: { ga_sid: cookie } } : {}) });

  describe('add (FR-015 AC1)', () => {
    it('AC1: a PNG is saved, shown in the details and served back as a PNG', async () => {
      const res = await send('POST', '/api/assets', { data: data(), image: await png(), imageName: 'a.png' });
      expect(res.statusCode).toBe(201);
      const asset = res.json();
      expect(asset.image).toMatch(/^\/api\/images\/[0-9a-f]{32}\.png$/);
      expect((await get(`/api/assets/${asset.id}`)).json().image).toBe(asset.image);
      const served = await get(asset.image);
      expect(served.statusCode).toBe(200);
      expect(served.headers['content-type']).toBe('image/png');
      expect(served.headers['cache-control']).toContain('private');
      expect((await sharp(served.rawPayload).metadata()).format).toBe('png');
      expect(t.db.prepare('SELECT ImageType, ImageBytes FROM Assets WHERE Id = ?').get(asset.id)).toMatchObject({ ImageType: 'png', ImageBytes: served.rawPayload.length });
    });

    it('a plain JSON request still works and has no image', async () => {
      const res = await t.app.inject({ method: 'POST', url: '/api/assets', payload: data(), cookies: { ga_sid: admin } });
      expect(res.statusCode).toBe(201);
      expect(res.json().image).toBeNull();
    });

    it('multipart without an image makes an asset without one', async () => {
      const res = await send('POST', '/api/assets', { data: data() });
      expect(res.statusCode).toBe(201);
      expect(res.json().image).toBeNull();
    });
  });

  describe('hidden data and orientation (BR-10, DEC-50)', () => {
    it('the stored JPEG has no GPS, no device name and no EXIF at all, and is turned the right way up', async () => {
      const original = await phoneJpeg();
      expect((await sharp(original).metadata()).exif).toBeDefined();
      expect(original.includes(Buffer.from('SecretPhone'))).toBe(true);

      const res = await send('POST', '/api/assets', { data: data(), image: original });
      expect(res.statusCode).toBe(201);
      const served = (await get(res.json().image)).rawPayload;
      const meta = await sharp(served).metadata();
      expect(meta.format).toBe('jpeg');
      expect(meta.exif).toBeUndefined();
      expect(meta.orientation).toBeUndefined();
      expect(served.includes(Buffer.from('SecretPhone'))).toBe(false);
      expect(served.includes(Buffer.from('GPS'))).toBe(false);
      // Orientation 6 turns the picture 90°: 40×20 becomes 20×40 on screen.
      expect([meta.width, meta.height]).toEqual([20, 40]);
    });

    it('a PNG keeps its colours (lossless) after re-encoding', async () => {
      const res = await send('POST', '/api/assets', { data: data(), image: await png(8, 8) });
      const { data: px } = await sharp((await get(res.json().image)).rawPayload).raw().toBuffer({ resolveWithObject: true });
      expect([px[0], px[1], px[2]]).toEqual([0x22, 0xaa, 0x77]);
    });
  });

  describe('refused files (FR-015 AC2, AC3)', () => {
    it('AC2: a text file renamed to .jpg → 415 IMAGE_TYPE, no asset, no file', async () => {
      const before = (t.db.prepare('SELECT COUNT(*) AS n FROM Assets').get() as { n: number }).n;
      const filesBefore = files();
      const res = await send('POST', '/api/assets', { data: data(), image: Buffer.from('this is not a picture at all'), imageName: 'x.jpg' });
      expect(res.statusCode).toBe(415);
      expect(res.json().code).toBe('IMAGE_TYPE');
      expect((t.db.prepare('SELECT COUNT(*) AS n FROM Assets').get() as { n: number }).n).toBe(before);
      expect(files()).toEqual(filesBefore);
    });

    it('AC2: a good JPEG signature on broken content, and a GIF, are refused', async () => {
      const broken = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('garbage garbage garbage')]);
      expect((await send('POST', '/api/assets', { data: data(), image: broken })).json().code).toBe('IMAGE_TYPE');
      const gif = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#fff' } }).gif().toBuffer();
      expect((await send('POST', '/api/assets', { data: data(), image: gif, imageName: 'a.png' })).json().code).toBe('IMAGE_TYPE');
    });

    it('the type comes from the bytes, not the name: a real PNG called .jpg is accepted and stored as a PNG', async () => {
      const res = await send('POST', '/api/assets', { data: data(), image: await png(), imageName: 'really.jpg' });
      expect(res.statusCode).toBe(201);
      expect(res.json().image).toMatch(/\.png$/);
    });

    it('AC3: over 5,242,880 bytes → 413 IMAGE_TOO_LARGE; exactly 5,242,880 is not refused for size', async () => {
      const filesBefore = files();
      const over = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(MAX_IMAGE_BYTES - 2)]); // 5,242,881 bytes
      expect(over.length).toBe(MAX_IMAGE_BYTES + 1);
      const res = await send('POST', '/api/assets', { data: data(), image: over });
      expect(res.statusCode).toBe(413);
      expect(res.json().code).toBe('IMAGE_TOO_LARGE');
      expect(files()).toEqual(filesBefore);

      const exact = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(MAX_IMAGE_BYTES - 3)]);
      expect(exact.length).toBe(MAX_IMAGE_BYTES);
      expect((await send('POST', '/api/assets', { data: data(), image: exact })).json().code).toBe('IMAGE_TYPE'); // past the size check, then not decodable
    });

    it('over the limit through a real connection: the 413 message arrives after the whole body was read (no dropped connection)', async () => {
      const address = await t.app.listen({ host: '127.0.0.1', port: 0 });
      const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(20 * 1024 * 1024)]);
      const f = form({ data: data(), image: big });
      const res = await fetch(`${address}/api/assets`, { method: 'POST', body: f.payload, headers: { 'content-type': f.headers['content-type'], origin: address, cookie: `ga_sid=${admin}` } });
      expect(res.status).toBe(413);
      expect(((await res.json()) as { code: string }).code).toBe('IMAGE_TOO_LARGE');
      expect((await t.readLogs()).some((l) => l.event === 6003 && l.code === 'IMAGE_TOO_LARGE')).toBe(true);
    });

    it('a picture over the decode limit (50 megapixels) is refused', async () => {
      const huge = await sharp({ create: { width: 8000, height: 6400, channels: 3, background: '#fff' } }).png({ compressionLevel: 9 }).toBuffer();
      expect(huge.length).toBeLessThan(MAX_IMAGE_BYTES);
      expect((await send('POST', '/api/assets', { data: data(), image: huge })).json().code).toBe('IMAGE_TYPE');
    });

    it('a refused image with an invalid form leaves no file (validation first, nothing kept)', async () => {
      const filesBefore = files();
      const res = await send('POST', '/api/assets', { data: data({ name: '' }), image: await png() });
      expect(res.statusCode).toBe(400);
      expect(files()).toEqual(filesBefore);
    });

    it('a broken `data` field is a 400', async () => {
      expect((await send('POST', '/api/assets', { raw: '{not json', image: await png() })).statusCode).toBe(400);
    });

    it('a refusal is logged with its code', async () => {
      await send('POST', '/api/assets', { data: data(), image: Buffer.from('nope') });
      expect((await t.readLogs()).some((l) => l.event === 6003 && l.code === 'IMAGE_TYPE')).toBe(true);
    });
  });

  describe('replace and remove (FR-015 AC4, P-07, P-04)', () => {
    const asset = async () => (await send('POST', '/api/assets', { data: data(), image: await png(10, 10) })).json();

    it('replace: the new image shows, the old file is deleted after the save, the version goes up', async () => {
      const a = await asset();
      const oldFile = a.image.split('/').pop();
      const res = await send('PATCH', `/api/assets/${a.id}`, { data: data({ version: a.version }), image: await phoneJpeg() });
      expect(res.statusCode).toBe(200);
      expect(res.json().image).toMatch(/\.jpg$/);
      expect(res.json().version).toBe(a.version + 1);
      expect(existsSync(join(dir(), oldFile))).toBe(false);
      expect(existsSync(join(dir(), res.json().image.split('/').pop()))).toBe(true);
    });

    it('AC4: a refused replacement keeps the previous image and the previous data', async () => {
      const a = await asset();
      const res = await send('PATCH', `/api/assets/${a.id}`, { data: data({ name: 'Changed', version: a.version }), image: Buffer.from('not an image') });
      expect(res.statusCode).toBe(415);
      const now = (await get(`/api/assets/${a.id}`)).json();
      expect(now.image).toBe(a.image);
      expect(now.name).toBe('Pole');
      expect(now.version).toBe(a.version);
      expect((await get(a.image)).statusCode).toBe(200);
    });

    it('an edit without an image keeps the image (JSON and multipart)', async () => {
      const a = await asset();
      const json = await t.app.inject({ method: 'PATCH', url: `/api/assets/${a.id}`, payload: data({ name: 'Renamed', version: a.version }), cookies: { ga_sid: admin } });
      expect(json.json().image).toBe(a.image);
      const multi = await send('PATCH', `/api/assets/${a.id}`, { data: data({ name: 'Again', version: a.version + 1 }) });
      expect(multi.json().image).toBe(a.image);
    });

    it('remove: the row is cleared and the file is deleted', async () => {
      const a = await asset();
      const res = await send('PATCH', `/api/assets/${a.id}`, { data: data({ version: a.version }), removeImage: true });
      expect(res.statusCode).toBe(200);
      expect(res.json().image).toBeNull();
      expect(existsSync(join(dir(), a.image.split('/').pop()))).toBe(false);
      expect(t.db.prepare('SELECT ImageFile, ImageType, ImageBytes FROM Assets WHERE Id = ?').get(a.id)).toEqual({ ImageFile: null, ImageType: null, ImageBytes: null });
    });

    it('a stale version: 409, the NEW file is deleted, the old image stays (concurrency)', async () => {
      const a = await asset();
      const filesBefore = files();
      const res = await send('PATCH', `/api/assets/${a.id}`, { data: data({ version: a.version + 5 }), image: await png(12, 12) });
      expect(res.statusCode).toBe(409);
      expect(res.json().code).toBe('STALE');
      expect(files()).toEqual(filesBefore);
      expect((await get(`/api/assets/${a.id}`)).json().image).toBe(a.image);
    });

    it('two replacements from the same version: one wins, the other is refused and leaves no file', async () => {
      const a = await asset();
      const [one, two] = await Promise.all([
        send('PATCH', `/api/assets/${a.id}`, { data: data({ version: a.version }), image: await png(11, 11) }),
        send('PATCH', `/api/assets/${a.id}`, { data: data({ version: a.version }), image: await png(13, 13) }),
      ]);
      expect([one.statusCode, two.statusCode].sort()).toEqual([200, 409]);
      const winner = (await get(`/api/assets/${a.id}`)).json().image.split('/').pop();
      const referenced = new Set((t.db.prepare('SELECT ImageFile FROM Assets WHERE ImageFile IS NOT NULL').all() as { ImageFile: string }[]).map((r) => r.ImageFile));
      expect(referenced.has(winner)).toBe(true);
      expect(files().every((f) => referenced.has(f))).toBe(true); // no orphan left by the loser or by the old file
    });

    it('a repeated create request id returns the first asset and does not keep the second upload', async () => {
      const filesBefore = files();
      const first = await send('POST', '/api/assets', { data: data({ createRequestId: 'img-req-1' }), image: await png(9, 9) });
      expect(first.statusCode).toBe(201);
      const second = await send('POST', '/api/assets', { data: data({ createRequestId: 'img-req-1' }), image: await png(14, 14) });
      expect(second.statusCode).toBe(200);
      expect(second.json().id).toBe(first.json().id);
      expect(files().length).toBe(filesBefore.length + 1);
    });
  });

  describe('serving (FR-015, ADR-0009)', () => {
    it('only signed-in users: no cookie → 401; a Viewer can read', async () => {
      const a = (await send('POST', '/api/assets', { data: data(), image: await png() })).json();
      expect((await get(a.image, null)).statusCode).toBe(401);
      expect((await get(a.image, viewer)).statusCode).toBe(200);
    });

    it('a name that is not a stored name is a 404 (no path tricks)', async () => {
      for (const name of ['..%2F..%2Fgeoassets.db', 'x.jpg', '%2e%2e%5cgeoassets.db', 'ABCDEF0123456789ABCDEF0123456789.png']) {
        expect((await get(`/api/images/${name}`)).statusCode, name).toBe(404);
      }
    });

    it('a row whose file is gone → 404 and an error in the log', async () => {
      const a = (await send('POST', '/api/assets', { data: data(), image: await png() })).json();
      const file = a.image.split('/').pop();
      unlinkSync(join(dir(), file));
      expect((await get(a.image)).statusCode).toBe(404);
      expect((await t.readLogs()).some((l) => l.event === 2002 && l.file === file)).toBe(true);
    });
  });

  describe('who may upload (BR-01) and CSRF (ADR-0007)', () => {
    it('a Viewer cannot add or replace: 403 and no file kept', async () => {
      const filesBefore = files();
      expect((await send('POST', '/api/assets', { data: data(), image: await png() }, viewer)).statusCode).toBe(403);
      expect(files()).toEqual(filesBefore);
    });

    it('multipart without an Origin, or from another site, is refused (403) before anything is read', async () => {
      const f = form({ data: data(), image: await png() });
      const noOrigin = await t.app.inject({ method: 'POST', url: '/api/assets', payload: f.payload, headers: { 'content-type': f.headers['content-type'], host: 'localhost' }, cookies: { ga_sid: admin } });
      expect(noOrigin.statusCode).toBe(403);
      const other = await t.app.inject({ method: 'POST', url: '/api/assets', payload: f.payload, headers: { ...f.headers, origin: 'http://evil.example' }, cookies: { ga_sid: admin } });
      expect(other.statusCode).toBe(403);
    });

    it('multipart is accepted only on the asset create and edit addresses', async () => {
      const f = form({ data: data() });
      const res = await t.app.inject({ method: 'POST', url: '/api/assets/nearby-check', payload: f.payload, headers: f.headers, cookies: { ga_sid: admin } });
      expect(res.statusCode).toBe(415);
    });
  });

  describe('the orphan sweeper (ADR-0009)', () => {
    it('removes unreferenced files older than one hour, keeps young ones and referenced ones', async () => {
      const a = (await send('POST', '/api/assets', { data: data(), image: await png() })).json();
      const referenced = a.image.split('/').pop();
      const old = join(dir(), `${'a'.repeat(32)}.png`);
      const young = join(dir(), `${'b'.repeat(32)}.png`);
      const oldTemp = join(dir(), `${'c'.repeat(32)}.png.tmp`);
      for (const p of [old, young, oldTemp]) writeFileSync(p, 'x');
      const past = new Date(Date.now() - 2 * 60 * 60 * 1000);
      utimesSync(old, past, past);
      utimesSync(oldTemp, past, past);
      utimesSync(join(dir(), referenced), past, past); // old, but a row uses it
      const removed = await sweepImages(t.db, t.config.dataDir, new Date());
      expect(removed.sort()).toEqual([`${'a'.repeat(32)}.png`, `${'c'.repeat(32)}.png.tmp`].sort());
      expect(existsSync(young)).toBe(true);
      expect(existsSync(join(dir(), referenced))).toBe(true);
    });
  });
});
