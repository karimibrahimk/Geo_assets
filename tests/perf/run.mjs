// T-34: performance measurement (tech spec §8; NFR-001, NFR-002, NFR-014, NFR-015).
// Usage: node tests/perf/run.mjs [10000|50000]   (default 10000). Writes docs/05-testing/performance-<N>.md.
// It builds nothing: run `npm run build` first. It seeds its own database in test-results/perf-<N>, starts the server on
// its own port, signs in through the test-only route, and measures in Chromium with the network emulated at 10 Mbit/s down,
// 2 Mbit/s up, 50 ms latency, viewport 1440 x 900, new profile, empty cache. The basemap is "No basemap": tiles come from an
// external provider outside our control and are excluded from the page-load figure (tech spec §8).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { chromium } from '@playwright/test';

const assets = Number(process.argv[2] ?? 10000);
const users = assets >= 50000 ? 250 : 50;
const port = 5190 + (assets >= 50000 ? 1 : 0);
const base = `http://localhost:${port}`;
const dir = `test-results/perf-${assets}`;
const env = { ...process.env, PORT: String(port), DATA_DIR: dir, LOG_DIR: `${dir}/logs`, GEOASSETS_TEST_ROUTES: '1' };
const node = ['--disable-warning=ExperimentalWarning', 'src/server/main.ts'];

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const args of [['migrate'], ['seed', '--assets', String(assets), '--users', String(users)]]) {
  const r = spawnSync('node', [...node, ...args], { env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${args[0]} failed: ${r.stderr || r.stdout}`);
}
const server = spawn('node', node, { env, stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${base}/api/health`)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 500));
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const RUNS = 5;

async function newPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: base });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 50, downloadThroughput: (10 * 1024 * 1024) / 8, uploadThroughput: (2 * 1024 * 1024) / 8 });
  await page.addInitScript(() => localStorage.setItem('ga-basemap', 'none'));
  const user = await (await context.request.post('/api/_test/users', { data: { username: `perf${Date.now()}${Math.floor(Math.random() * 1000)}`, role: 'VIEWER' } })).json();
  const signin = await context.request.post('/api/session', { data: { username: user.username, password: 'correct horse battery staple' } });
  if (!signin.ok()) throw new Error('sign-in failed');
  return { context, page };
}

const browser = await chromium.launch();
const results = { page: [], list: [], filter: [], search: [], api: [] };
let total = 0;
for (let i = 0; i < RUNS; i++) {
  const { context, page } = await newPage(browser);
  // Page load: from the start of navigation until the map has every point and the tiles show the counts.
  const t0 = Date.now();
  await page.goto('/assets');
  await page.waitForFunction(() => {
    const map = document.querySelector('[data-testid=map]');
    const all = document.querySelector('[data-testid=kpi-all-value]');
    return map && all && Number(map.getAttribute('data-point-count')) > 0 && Number(all.textContent) === Number(map.getAttribute('data-point-count'));
  });
  results.page.push(Date.now() - t0);
  total = Number(await page.getByTestId('kpi-all-value').innerText());

  // Search: from the input change until the list-count text, the map points and the tiles all show the new results.
  const s0 = Date.now();
  await page.getByTestId('search').fill('A-0001');
  await page.waitForFunction(() => {
    const url = new URL(location.href);
    const map = document.querySelector('[data-testid=map]');
    const all = document.querySelector('[data-testid=kpi-all-value]');
    const count = document.querySelector('[data-testid=result-count] b');
    return url.searchParams.get('q') === 'A-0001' && map && all && count && Number(map.getAttribute('data-point-count')) === Number(all.textContent) && Number(count.textContent) === Number(all.textContent) && Number(all.textContent) < 100000;
  });
  // wait until the new response (fewer than the total) has landed
  await page.waitForFunction((n) => Number(document.querySelector('[data-testid=kpi-all-value]')?.textContent) < n, total);
  results.search.push(Date.now() - s0);

  // Filter: a status tile click.
  await page.getByTestId('search').fill('');
  await page.waitForFunction((n) => Number(document.querySelector('[data-testid=kpi-all-value]')?.textContent) === n, total);
  const f0 = Date.now();
  await page.getByTestId('kpi-OUT').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('st') === 'OUT');
  await page.waitForFunction((n) => {
    const map = document.querySelector('[data-testid=map]');
    const count = document.querySelector('[data-testid=result-count] b');
    // the new response has landed (fewer than all) and the map and the list count agree
    return map && count && Number(count.textContent) < n && Number(map.getAttribute('data-point-count')) === Number(count.textContent);
  }, total);
  results.filter.push(Date.now() - f0);

  // List first page.
  const l0 = Date.now();
  await page.goto('/assets/list');
  await page.waitForSelector('[data-testid=asset-table] tbody tr');
  results.list.push(Date.now() - l0);

  // The server alone: GET /api/assets with the network emulation off.
  const a0 = Date.now();
  await context.request.get('/api/assets?q=a-0001');
  results.api.push(Date.now() - a0);
  await context.close();
}
await browser.close();
stop();

const row = (name, xs, limit) => `| ${name} | ${xs.join(' / ')} | **${median(xs)}** | ${limit ? (median(xs) <= limit ? 'PASS' : 'FAIL') : 'reported'} |`;
const report = `# Performance report — ${assets.toLocaleString('en')} assets

| | |
|---|---|
| Date | ${new Date().toISOString().slice(0, 10)} |
| Data | \`seed --assets ${assets} --users ${users}\`: ${assets} active assets (+ archived), ${users} accounts, ${total} counted on the map |
| Server | published build run from source on this machine; CPU ${cpus()[0]?.model.trim()} × ${cpus().length}, RAM ${(totalmem() / 1024 ** 3).toFixed(1)} GB |
| Client | Chromium (Playwright), new profile, empty cache, 1440 × 900 |
| Network | emulated 10 Mbit/s down, 2 Mbit/s up, 50 ms latency |
| Basemap | "No basemap": tiles from the external provider are excluded (tech spec §8) |
| Runs | ${RUNS}, median reported |

| Measurement (ms) | Runs | Median | Limit |
|---|---|---|---|
${row('Page load: navigation → map has all points and the tiles show the counts (NFR-002, limit 3000)', results.page, assets <= 10000 ? 3000 : 0)}
${row('Search: input change → list count, map and tiles agree (NFR-014, limit 2000)', results.search, assets <= 10000 ? 2000 : 0)}
${row('Filter: status tile click → list count and map agree (NFR-014, limit 2000)', results.filter, assets <= 10000 ? 2000 : 0)}
${row('List: first page of rows (FR-016 AC2)', results.list, assets <= 10000 ? 3000 : 0)}
${row('Server alone: GET /api/assets?q= (no network emulation)', results.api, 0)}

${assets > 10000 ? 'At the larger volume (NFR-015) the numbers are measured and documented; they are not a pass / fail limit.' : 'Pass = median ≤ 3 s (page load) and ≤ 2 s (search / filter) at the initial volume (tech spec §8).'}
`;
mkdirSync('docs/05-testing', { recursive: true });
writeFileSync(`docs/05-testing/performance-${assets}.md`, report);
console.log(report);
