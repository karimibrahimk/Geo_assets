// Phase 05 evidence that automated suites cannot give: the release package run from a clean folder (NFR-011), the demo data
// it seeds (FR-024, NFR-009), and the map opening on Saudi Arabia (NFR-006). Usage: node scripts/qa-evidence.cjs <scratch-dir>
// It builds the package (node scripts/package.cjs), unzips it into <scratch-dir>/clean, follows docs/06-release/run-guide.md,
// starts the server on its own port (and stops only that process), and writes text + screenshots to docs/05-testing/evidence/.
const { spawn, spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const scratch = process.argv[2];
if (!scratch) throw new Error('usage: node scripts/qa-evidence.cjs <scratch-dir>');
const out = join(root, 'docs/05-testing/evidence');
mkdirSync(out, { recursive: true });
const clean = join(scratch, 'clean');
const lines = [];
const log = (s) => {
  lines.push(s);
  console.log(s);
};
const port = 5188;
const base = `http://localhost:${port}`;
const node = ['--disable-warning=ExperimentalWarning'];

(async () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const zip = join(root, 'release', `geoassets-${pkg.version}.zip`);
  log(`# Clean-folder run of the release package (${new Date().toISOString()})`);
  log(`commit: ${spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim()}   node: ${process.version}   platform: ${process.platform}-${process.arch}`);

  let r = spawnSync('node', ['scripts/package.cjs'], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('package failed: ' + r.stderr);
  log(`package built: ${zip}`);

  rmSync(clean, { recursive: true, force: true });
  mkdirSync(clean, { recursive: true });
  r = spawnSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path '${zip}' -DestinationPath '${clean}' -Force`], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('unzip failed: ' + r.stderr);
  const folder = join(clean, readdirSync(clean)[0]);
  log(`unzipped to a clean folder: ${folder}`);
  log(`files at the top: ${readdirSync(folder).join(', ')}`);
  log(`test-only code in the package: ${existsSync(join(folder, 'dist', 'server', 'src', 'server', 'testing')) ? 'PRESENT (bad)' : 'none'}`);

  const main = join('dist', 'server', 'src', 'server', 'main.js');
  const env = { ...process.env, PORT: String(port), GEOASSETS_TEST_ROUTES: '' };
  const cli = (...a) => spawnSync('node', [...node, main, ...a], { cwd: folder, env, encoding: 'utf8' });

  r = cli('migrate');
  log(`\n$ main.js migrate\n${r.stdout.trim()}`);
  r = cli('setup-admin', 'qa.admin');
  const password = (r.stdout.match(/: (\S+)\s*$/m) ?? [])[1];
  log(`$ main.js setup-admin qa.admin\n${r.stdout.replace(password ?? '§', '<password hidden>').trim()}`);
  if (!password) throw new Error('no password printed');
  r = cli('seed', '--assets', '200');
  log(`$ main.js seed --assets 200\n${r.stdout.replace(/(account: \S+ \/ )\S+/g, '$1<password hidden>').trim().split('\n').slice(0, 12).join('\n')}`);

  const server = spawn('node', [...node, main], { cwd: folder, env, stdio: 'ignore' });
  try {
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(`${base}/api/health`)).ok) break;
      } catch {
        // not up yet
      }
      await new Promise((res) => setTimeout(res, 500));
    }
    const check = async (label, ok, detail = '') => log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ' — ' + detail : ''}`);

    log('\n## Checks against the running package');
    const health = await fetch(`${base}/api/health`);
    await check('GET /api/health → 200', health.status === 200);
    const home = await fetch(base);
    await check('GET / serves the SPA', home.status === 200 && (await home.text()).includes('id="app"'));
    const deep = await fetch(`${base}/assets/list`);
    await check('a deep link serves the SPA', deep.status === 200);
    await check('security headers present', Boolean(home.headers.get('content-security-policy')) && home.headers.get('x-content-type-options') === 'nosniff');
    await check('test-only routes absent: GET /api/_test/users → 404', (await fetch(`${base}/api/_test/users`)).status === 404);
    await check('without a session: GET /api/assets → 401', (await fetch(`${base}/api/assets`)).status === 401);

    const signin = await fetch(`${base}/api/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'qa.admin', password }) });
    await check('sign-in with the printed one-time password → 200', signin.status === 200);
    const cookie = (signin.headers.get('set-cookie') ?? '').split(';')[0];
    const get = (p) => fetch(`${base}${p}`, { headers: { cookie } }).then((x) => x.json());

    const cats = await get('/api/categories');
    log('\n## Demo categories (FR-024 AC1)');
    for (const c of cats) log(`  ${c.nameAr}  /  ${c.nameEn}   (active assets: ${c.activeAssets})`);
    const wanted = [['أعمدة', 'pole'], ['أشجار', 'tree'], ['لوحات', 'sign']];
    await check('three demo categories exist with an Arabic and an English name', cats.length >= 3 && cats.every((c) => c.nameAr && c.nameEn), `${cats.length} categories`);
    await check('they are the light poles, trees and guide signs', wanted.every(([ar, en]) => cats.some((c) => c.nameAr.includes(ar) && c.nameEn.toLowerCase().includes(en))));

    const list = await get('/api/assets');
    log('\n## Demo assets (NFR-009)');
    await check('about 200 active assets are seeded', list.total >= 190, `total ${list.total}`);
    const inside = list.points.every(([, lng, lat]) => lng > 34 && lng < 56 && lat > 16 && lat < 33);
    await check('every seeded point is within the Kingdom\'s extent', inside);
    await check('all three statuses are present', ['GOOD', 'MAINT', 'OUT'].every((s) => list.byStatus[s] > 0), JSON.stringify(list.byStatus));

    // An asset with an image through the real upload path of the package.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
    const form = new FormData();
    form.append('data', JSON.stringify({ name: 'QA image asset', categoryId: cats[0].id, status: 'GOOD', lat: 24.7136, lng: 46.6753 }));
    form.append('image', new Blob([png], { type: 'image/png' }), 'p.png');
    const created = await fetch(`${base}/api/assets`, { method: 'POST', headers: { cookie, origin: base }, body: form });
    const asset = await created.json();
    await check('an asset with an image is created through the package (sharp works)', created.status === 201 && /\/api\/images\/[0-9a-f]{32}\.png$/.test(asset.image ?? ''), asset.image ?? JSON.stringify(asset));
    if (asset.image) {
      const img = await fetch(`${base}${asset.image}`, { headers: { cookie } });
      await check('the image is served to a signed-in user as image/png, private cache', img.status === 200 && img.headers.get('content-type') === 'image/png' && /private/.test(img.headers.get('cache-control') ?? ''));
    }

    // NFR-006: the map opens on Saudi Arabia (streets basemap, as a user sees it).
    log('\n## Map opens on Saudi Arabia (NFR-006)');
    const { chromium } = require(join(root, 'node_modules', '@playwright', 'test'));
    const browser = await chromium.launch();
    for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
      const ctx = await browser.newContext({ viewport, baseURL: base });
      await ctx.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: base }]);
      const page = await ctx.newPage();
      await page.goto('/assets');
      await page.waitForSelector('[data-testid="map"][data-zoom]', { timeout: 30000 });
      await page.waitForTimeout(12000); // let the streets tiles arrive
      const zoom = Number(await page.getAttribute('[data-testid="map"]', 'data-zoom'));
      await page.screenshot({ path: join(out, `map-opens-on-ksa-${name}.png`) });
      await check(`${name} ${viewport.width}×${viewport.height}: the first view is the whole Kingdom (zoom ${zoom}, expected 3–6.5)`, zoom >= 3 && zoom <= 6.5, `screenshot docs/05-testing/evidence/map-opens-on-ksa-${name}.png`);
      await ctx.close();
    }
    await browser.close();
  } finally {
    server.kill();
    await new Promise((res) => setTimeout(res, 1500));
  }
  writeFileSync(join(out, 'package-clean-run.txt'), lines.join('\n') + '\n');
  console.log(lines.filter((l) => l.startsWith('FAIL')).length ? 'SOME CHECKS FAILED' : 'ALL CHECKS PASSED');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
