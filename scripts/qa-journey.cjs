// Real-browser walk-through of the running app, once per role (Admin, Viewer). Real clicks, real map tiles, no mocks.
// Usage: BASE=http://localhost:5072 ADMIN_PW=... VIEWER_PW=... OUT=<folder> node scripts/qa-journey.cjs
// Passwords come from the environment only; they are never written to the report.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const BASE = process.env.BASE || 'http://localhost:5072';
const OUT = process.env.OUT || path.join(process.cwd(), 'journey-out');
fs.mkdirSync(OUT, { recursive: true });
const results = [];
let page;

// a small valid PNG (red square) for the upload step
function png() {
  const w = 64, h = 64;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 200; raw[o + 1] = 30; raw[o + 2] = 30; } }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

async function step(role, name, fn) {
  const t0 = Date.now();
  try {
    console.log(`...   [${role}] ${name}`);
    let timer;
    const note = await Promise.race([fn(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('step hung for 90 s')), 90000); })]).finally(() => clearTimeout(timer));
    results.push({ role, name, ok: true, note: note || '', ms: Date.now() - t0 });
    console.log(`PASS  [${role}] ${name}${note ? ' — ' + note : ''}`);
  } catch (e) {
    const shot = `fail-${role}-${results.length}.png`;
    await page.screenshot({ path: path.join(OUT, shot) }).catch(() => {});
    results.push({ role, name, ok: false, note: String(e.message).split('\n')[0].slice(0, 220), shot, ms: Date.now() - t0 });
    console.log(`FAIL  [${role}] ${name} — ${String(e.message).split('\n')[0].slice(0, 200)}`);
  }
}
const eq = (a, b, what) => { if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`); };
const ok = (c, what) => { if (!c) throw new Error(what); };
const num = async (loc) => Number(((await loc.innerText()).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).match(/\d+/) || [NaN])[0]);

async function signIn(user, pw) {
  await page.goto(BASE + '/signin');
  await page.locator('#su').fill(user);
  await page.locator('input[type=password]').first().fill(pw);
  await page.getByTestId('signin-submit').click();
  await page.waitForURL((u) => !u.pathname.startsWith('/signin'), { timeout: 15000 });
}
const inside = async (sel, label) => {
  const b = await page.locator(sel).first().boundingBox();
  ok(b, `${label} has no box`);
  const vp = page.viewportSize();
  ok(b.x >= -1 && b.x + b.width <= vp.width + 1 && b.y >= -1, `${label} is outside the screen (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)})`);
};
const zoom = async () => Number(await page.getByTestId('map').getAttribute('data-zoom'));
const kpiTotal = async () => { await page.waitForFunction(() => { const e = document.querySelector('[data-testid=kpi-all-value]'); return e && /[1-9]/.test(e.textContent || ''); }, null, { timeout: 10000 }); return num(page.getByTestId('kpi-all-value')); };
const total = async () => num(page.getByTestId('result-count'));
const openMenu = async () => { await page.getByTestId('menu-btn').click(); await page.waitForTimeout(450); };

async function commonViewing(role) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/assets');
  await step(role, 'map opens on the Kingdom with real tiles and markers', async () => {
    await page.getByTestId('map').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid=map] canvas'), null, { timeout: 15000 });
    await page.waitForTimeout(3500);
    const z = await zoom(); ok(z > 3 && z < 6, `zoom ${z}`);
    ok((await page.locator('[data-testid=map] .maplibregl-marker').count()) > 0, 'no markers');
    await page.screenshot({ path: path.join(OUT, `${role}-map.png`) });
    return `zoom ${z}`;
  });
  await step(role, 'KPI tiles show total = good + maintenance + out', async () => {
    const [t, g, m, o] = [await kpiTotal(), await num(page.getByTestId('kpi-GOOD-value')), await num(page.getByTestId('kpi-MAINT-value')), await num(page.getByTestId('kpi-OUT-value'))];
    eq(g + m + o, t, `${g}+${m}+${o} vs ${t}`); return `${t} = ${g}+${m}+${o}`;
  });
  await step(role, 'zoom in, zoom out and "whole Kingdom" really move the map', async () => {
    const z0 = await zoom();
    await page.getByRole('button', { name: /zoom in|تكبير/i }).click(); await page.waitForTimeout(900);
    const z1 = await zoom(); ok(z1 > z0, `zoom in ${z0}->${z1}`);
    await page.getByRole('button', { name: /zoom out|تصغير/i }).click(); await page.waitForTimeout(900);
    const z2 = await zoom(); ok(z2 < z1, `zoom out ${z1}->${z2}`);
    await page.getByRole('button', { name: /zoom in|تكبير/i }).click(); await page.waitForTimeout(900);
    await page.getByTestId('btn-home').click(); await page.waitForTimeout(1300);
    const z3 = await zoom(); ok(Math.abs(z3 - z0) < 0.3, `home ${z3} vs start ${z0}`); return `${z0} -> ${z1} -> ${z2} -> home ${z3}`;
  });
  await step(role, 'layers pop-up opens inside the screen and hides / shows the assets', async () => {
    await page.getByTestId('btn-layers').click(); await inside('.pop.layers', 'layers pop-up');
    const visible = () => page.locator('[data-testid=map] .maplibregl-marker').evaluateAll((els) => els.filter((e) => e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0').length);
    const before = await visible();
    await page.getByTestId('layer-assets').uncheck(); await page.waitForTimeout(700);
    const off = await visible();
    await page.getByTestId('layer-assets').check(); await page.waitForTimeout(700);
    const back = await visible();
    await page.getByTestId('btn-layers').click();
    ok(before > 0 && off === 0 && back > 0, `markers: on ${before}, off ${off}, on again ${back}`); return `${before} -> ${off} -> ${back}`;
  });
  await step(role, 'basemap gallery opens inside the screen; "no basemap" then streets again', async () => {
    await page.getByTestId('btn-basemap').click(); await inside('.pop.gallery', 'basemap gallery');
    await page.getByTestId('basemap-none').click(); await page.waitForTimeout(700);
    eq(await page.getByTestId('basemap-none').getAttribute('aria-pressed'), 'true', 'none selected');
    await page.getByTestId('basemap-streets').click(); await page.waitForTimeout(1500);
    eq(await page.getByTestId('basemap-streets').getAttribute('aria-pressed'), 'true', 'streets selected');
    await page.getByTestId('btn-basemap').click();
  });
  await step(role, 'filters combine (category AND status AND search), the count follows, "clear" restores', async () => {
    const all = await total();
    await page.getByTestId('ftoggle-cat').click();
    const catPills = page.locator('[data-testid^="cat-"]:not([data-testid="cat-all"])');
    ok((await catPills.count()) >= 1, 'no category pills');
    await catPills.first().click(); await page.waitForTimeout(800);
    const byCat = await total(); ok(byCat <= all && byCat > 0, `category ${byCat} of ${all}`);
    await page.getByTestId('ftoggle-st').click(); await page.getByTestId('st-GOOD').click(); await page.waitForTimeout(800);
    const both = await total(); ok(both <= byCat, `AND did not narrow: ${both} > ${byCat}`);
    ok(page.url().includes('cat=') && page.url().includes('st=GOOD'), 'filters are not in the URL');
    await page.getByTestId('search').fill('zzzz-no-such'); await page.waitForTimeout(1000);
    eq(await total(), 0, 'nonsense search count'); await page.getByTestId('empty-state').waitFor();
    await page.getByTestId('clear-filters').click().catch(async () => page.getByTestId('empty-clear').click()); await page.waitForTimeout(1000);
    eq(await total(), all, 'after clear'); return `all ${all} -> category ${byCat} -> +good ${both} -> none 0 -> clear ${all}`;
  });
  await step(role, 'KPI tile acts as a status filter and toggles off', async () => {
    const all = await total();
    await page.getByTestId('kpi-OUT').click(); await page.waitForTimeout(800);
    const out = await total(); ok(out < all, `out ${out} not below all ${all}`);
    eq(await page.getByTestId('kpi-OUT').getAttribute('aria-pressed'), 'true', 'tile pressed');
    await page.getByTestId('kpi-OUT').click(); await page.waitForTimeout(800); eq(await total(), all, 'toggle off'); return `${all} -> ${out} -> ${all}`;
  });
  await step(role, 'date range: "from" later than "to" is refused with a message', async () => {
    await page.getByTestId('ftoggle-date').click();
    await page.locator('#ffr').fill('02/01/2030'); await page.locator('#fto').fill('01/01/2030');
    await page.getByTestId('range-error').waitFor({ timeout: 4000 });
    ok(((await page.getByTestId('range-error').innerText()) || '').trim().length > 3, 'empty message');
    await page.goto(BASE + '/assets');
  });
  await step(role, 'list view: rows, pager, open details, "show on map" opens the card', async () => {
    await page.goto(BASE + '/assets/list'); await page.getByTestId('asset-table').waitFor();
    const n = await page.locator('[data-testid^="row-"]').count(); ok(n > 0, 'no rows');
    if (await page.getByTestId('page-next').isEnabled().catch(() => false)) { await page.getByTestId('page-next').click(); await page.waitForTimeout(900); await page.getByTestId('page-prev').click(); await page.waitForTimeout(600); }
    await page.locator('[data-testid^="details-"]').first().click();
    await page.getByTestId('asset-details').waitFor();
    for (const f of ['d-number', 'd-name', 'd-category', 'd-status', 'd-location', 'd-date']) ok(((await page.getByTestId(f).innerText()) || '').trim(), `empty ${f}`);
    await page.getByTestId('show-on-map').click(); await page.getByTestId('asset-card').waitFor({ timeout: 10000 });
    return `${n} rows on the page`;
  });
  await step(role, 'search by the end of a number finds that asset', async () => {
    await page.goto(BASE + '/assets/list'); await page.getByTestId('asset-table').waitFor();
    const number = (await page.locator('[data-testid^="row-"]').first().locator('.num').first().innerText()).trim();
    await page.getByTestId('search').fill(number.slice(-4)); await page.waitForTimeout(1000);
    ok((await total()) >= 1, 'not found'); return number;
  });
  await step(role, 'menu drawer opens inside the screen; dashboard total equals the map total', async () => {
    await page.goto(BASE + '/assets'); await page.getByTestId('kpi-all-value').waitFor(); const mapTotal = await kpiTotal();
    await openMenu(); await inside('[data-testid=drawer]', 'drawer');
    await page.getByTestId('nav-dashboard').click(); await page.getByTestId('dashboard').waitFor(); await page.waitForTimeout(1000);
    eq(await num(page.locator('[data-testid^="dash-"][data-testid$="-value"]').first()), mapTotal, 'dashboard total');
  });
  await step(role, 'language and theme toggles work and are remembered after reload', async () => {
    await page.goto(BASE + '/assets'); await openMenu();
    const before = await page.locator('html').getAttribute('dir');
    await page.getByTestId('lang-btn').click(); await page.waitForTimeout(400);
    const after = await page.locator('html').getAttribute('dir'); ok(before !== after, `dir ${before} -> ${after}`);
    await page.reload(); eq(await page.locator('html').getAttribute('dir'), after, 'language after reload');
    await openMenu(); await page.getByTestId('lang-btn').click(); await page.waitForTimeout(300);
    const t0 = await page.locator('html').getAttribute('data-theme');
    await page.getByTestId('theme-btn').click(); await page.waitForTimeout(300);
    const t1 = await page.locator('html').getAttribute('data-theme'); ok(t0 !== t1, `theme ${t0} -> ${t1}`);
    await page.getByTestId('theme-btn').click();
    return `dir ${before} <-> ${after}, theme ${t0} <-> ${t1}`;
  });
  await step(role, 'phone size: nothing scrolls sideways, map tools and pop-ups are usable', async () => {
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + '/assets'); await page.waitForTimeout(3000);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(sw <= 1, `scrolls sideways by ${sw}`);
    await page.getByTestId('btn-layers').click(); await inside('.pop.layers', 'phone layers pop-up'); await page.getByTestId('btn-layers').click();
    await page.screenshot({ path: path.join(OUT, `${role}-phone.png`) }); await page.setViewportSize({ width: 1440, height: 900 });
  });
}

async function adminOnly() {
  const role = 'ADMIN';
  const stamp = Date.now().toString(36);
  const name = `Journey ${stamp}`;
  let assetId;
  const pick = async () => {
    await page.getByTestId('asset-form').waitFor(); await page.waitForTimeout(3000);
    const pk = await page.getByTestId('picker').boundingBox();
    await page.mouse.click(pk.x + pk.width / 2 + 40, pk.y + pk.height / 2 + 20); await page.waitForTimeout(600);
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  await step(role, 'categories: add, rename, delete an unused one', async () => {
    await page.goto(BASE + '/categories'); await page.getByTestId('categories-page').waitFor();
    await page.getByTestId('add-category').click();
    await page.locator('#cn-ar').fill(`فئة ${stamp}`); await page.locator('#cn-en').fill(`Cat ${stamp}`);
    await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1000);
    ok(await page.getByText(`Cat ${stamp}`).count(), 'new category not listed');
    await page.locator('tr', { hasText: `Cat ${stamp}` }).locator('[data-testid^=rename-]').click(); await page.locator('#cn-en').fill(`Cat ${stamp} b`); await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1000);
    ok(await page.getByText(`Cat ${stamp} b`).count(), 'rename not shown');
    await page.locator('tr', { hasText: `Cat ${stamp} b` }).locator('[data-testid^=delete-]').click(); await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1000);
    eq(await page.getByText(`Cat ${stamp} b`).count(), 0, 'category still listed after delete');
  });
  let before;
  await step(role, 'add an asset: pick a point on the map, fill the form, save', async () => {
    await page.goto(BASE + '/assets'); before = await kpiTotal();
    await page.getByTestId('add-asset').click(); await pick();
    ok(/\d/.test(await page.getByTestId('picked-at').innerText()), 'no coordinates shown');
    await page.locator('#an').fill(name); await page.locator('#ac').selectOption({ index: 1 }); await page.locator('#as').selectOption('GOOD');
    await page.getByTestId('asset-save').click(); await page.waitForTimeout(1800);
    if (await page.getByTestId('near-list').count()) await page.getByTestId('near-save').click();
    await page.waitForTimeout(1800);
    await page.goto(BASE + '/assets'); await page.getByTestId('kpi-all-value').waitFor();
    const after = await kpiTotal(); eq(after, before + 1, 'total after add'); return `${before} -> ${after}`;
  });
  await step(role, 'the new asset is found by name in the list and has an automatic number', async () => {
    await page.goto(BASE + '/assets/list'); await page.getByTestId('search').fill(name); await page.waitForTimeout(1200);
    eq(await total(), 1, 'found');
    assetId = (await page.locator('[data-testid^="details-"]').first().getAttribute('data-testid')).replace('details-', '');
    ok(/\d/.test(await page.locator('[data-testid^="row-"]').first().innerText()), 'no number');
  });
  await step(role, 'nearby warning: a second asset of the same category at the same point lists the first; going back saves nothing', async () => {
    await page.goto(BASE + '/assets/new'); await pick();
    await page.locator('#an').fill(name + ' twin'); await page.locator('#ac').selectOption({ index: 1 }); await page.locator('#as').selectOption('GOOD');
    await page.getByTestId('asset-save').click(); await page.getByTestId('near-list').waitFor({ timeout: 8000 });
    ok((await page.getByTestId('near-list').innerText()).includes(name), 'neighbour not listed');
    await page.getByTestId('near-back').click(); await page.waitForTimeout(800);
    await page.goto(BASE + '/assets'); await page.getByTestId('kpi-all-value').waitFor(); eq(await kpiTotal(), before + 1, 'total changed after cancel');
  });
  await step(role, 'edit: change the name and the status, the change is saved', async () => {
    await page.goto(`${BASE}/assets/${assetId}/edit`); await page.locator('#an').waitFor(); await page.waitForTimeout(1500);
    await page.locator('#an').fill(name + ' edited'); await page.locator('#as').selectOption('MAINT'); await page.getByTestId('asset-save').click();
    await page.waitForTimeout(1800); if (await page.getByTestId('near-list').count()) await page.getByTestId('near-save').click(); await page.waitForTimeout(1500);
    await page.goto(`${BASE}/assets/${assetId}`); ok((await page.getByTestId('d-name').innerText()).includes('edited'), 'name not saved');
  });
  await step(role, 'image: upload a PNG, it loads on the details page, then remove it', async () => {
    const file = path.join(OUT, 'probe.png'); fs.writeFileSync(file, png());
    await page.goto(`${BASE}/assets/${assetId}/edit`); await page.getByTestId('image-input').setInputFiles(file); await page.getByTestId('image-preview').waitFor();
    await page.getByTestId('asset-save').click(); await page.waitForTimeout(2000);
    await page.goto(`${BASE}/assets/${assetId}`); await page.getByTestId('d-image').waitFor();
    ok(await page.locator('[data-testid=d-image] img').evaluate((i) => i.complete && i.naturalWidth > 0), 'image did not load');
    await page.goto(`${BASE}/assets/${assetId}/edit`); await page.waitForTimeout(1500); await page.getByTestId('image-remove').click(); await page.getByTestId('asset-save').click(); await page.waitForTimeout(1800);
  });
  await step(role, 'archive: the asset leaves the list and the total drops by one', async () => {
    await page.goto(`${BASE}/assets/${assetId}`); await page.getByTestId('details-delete').click(); await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1800);
    await page.goto(BASE + '/assets'); await page.getByTestId('kpi-all-value').waitFor(); eq(await kpiTotal(), before, 'total after archive');
    await page.goto(BASE + '/assets/list'); await page.getByTestId('search').fill(name + ' edited'); await page.waitForTimeout(1000); eq(await total(), 0, 'still in list');
  });
  await step(role, 'users: create a viewer, reset the password, deactivate it', async () => {
    const u = `jv${stamp}`.slice(0, 20);
    await page.goto(BASE + '/users'); await page.getByTestId('users-page').waitFor();
    await page.getByTestId('add-user').click(); await page.locator('#nu').fill(u); await page.locator('#nn').fill('Journey Viewer'); await page.locator('#np').fill('Correct-horse-battery-' + stamp); await page.getByTestId('user-save').click(); await page.waitForTimeout(1500);
    await page.getByTestId(`user-${u}`).waitFor();
    await page.getByTestId(`pw-${u}`).click(); await page.locator('#rp').fill('Another-long-passphrase-' + stamp); await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1200);
    await page.getByTestId(`off-${u}`).click(); await page.getByTestId('dialog-confirm').click(); await page.waitForTimeout(1200);
    ok(await page.getByTestId(`on-${u}`).count(), 'not deactivated');
  });
  await step(role, 'sign out; protected pages then send to sign-in', async () => {
    await page.goto(BASE + '/assets'); await openMenu(); await page.getByTestId('signout-btn').click();
    await page.waitForURL(/signin/, { timeout: 8000 }); await page.goto(BASE + '/assets/list'); await page.waitForURL(/signin/, { timeout: 8000 });
  });
}

async function viewerOnly() {
  const role = 'VIEWER';
  await step(role, 'no add / edit / delete controls; admin screens are refused', async () => {
    await page.goto(BASE + '/assets'); await page.getByTestId('map').waitFor(); await page.waitForTimeout(2000);
    eq(await page.getByTestId('add-asset').count(), 0, 'add button shown');
    await page.goto(BASE + '/assets/list'); await page.locator('[data-testid^="details-"]').first().click(); await page.getByTestId('asset-details').waitFor();
    eq((await page.getByTestId('details-edit').count()) + (await page.getByTestId('details-delete').count()), 0, 'edit/delete on details');
    for (const p of ['/assets/new', '/users', '/categories']) { await page.goto(BASE + p); await page.waitForTimeout(900); ok((await page.getByTestId('no-access').count()) + (await page.getByTestId('not-available').count()) > 0 || !page.url().endsWith(p), `${p} reachable`); }
  });
  await step(role, 'the server refuses a Viewer who calls the write API directly', async () => {
    const r1 = await page.request.post(BASE + '/api/assets', { data: { name: 'x' }, headers: { Origin: BASE } });
    const r2 = await page.request.get(BASE + '/api/users');
    ok(r1.status() === 403 && r2.status() === 403, `POST /api/assets ${r1.status()}, GET /api/users ${r2.status()}`); return '403 / 403';
  });
}

(async () => {
  const browser = await chromium.launch();
  for (const [role, user, pw] of [['ADMIN', process.env.ADMIN_USER || 'admin', process.env.ADMIN_PW], ['VIEWER', process.env.VIEWER_USER || 'viewer', process.env.VIEWER_PW]]) {
    if (!pw) { console.log(`skip ${role}: no password given`); continue; }
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => results.push({ role, name: 'uncaught page error', ok: false, note: e.message.slice(0, 200) }));
    await step(role, 'sign in', () => signIn(user, pw));
    await commonViewing(role);
    if (role === 'ADMIN') await adminOnly(); else await viewerOnly();
    await ctx.close();
  }
  await browser.close();
  const bad = results.filter((r) => !r.ok);
  fs.writeFileSync(path.join(OUT, 'journey-results.json'), JSON.stringify(results, null, 2));
  console.log(`\n${results.length - bad.length} passed, ${bad.length} failed`);
  process.exit(bad.length ? 1 : 0);
})();
