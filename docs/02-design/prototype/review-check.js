// Review check for the prototype: screenshots (light/dark, desktop/mobile), business-rule scenarios and
// house-style checks (.claude/skills/geo-ui-house-style §7). Run: node review-check.js <output-folder>
// Needs Playwright (set PLAYWRIGHT_PATH if it is not resolvable).
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = require('url').pathToFileURL(require('path').join(__dirname, 'index.html')).href;
const OUT = process.argv[2], log = [], ok = (c,m) => log.push((c?'PASS ':'FAIL ')+m);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  let lastCtx = null;
  async function open(q, vw=1440, vh=900, mobile=false){ if (lastCtx) await lastCtx.close().catch(()=>{}); const ctx = lastCtx = await b.newContext({viewport:{width:vw,height:vh}, isMobile:mobile, hasTouch:mobile});
    const p = await ctx.newPage(); p.on('pageerror', e => log.push('PAGEERROR '+q+' '+e.message)); await p.goto(BASE+q, {waitUntil:'domcontentloaded', timeout:60000}); await p.waitForTimeout(1200);
    await p.waitForFunction(() => !window.map || (map.loaded && map.loaded()), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(1200); return p; }
  const shot = async (p, n) => p.screenshot({path: OUT+'/'+n+'.png'});
  const focusPole = async p => { await p.evaluate(() => map.jumpTo({center:[46.6855,24.7005], zoom:16})); await p.waitForFunction(() => map.loaded(), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(1200);
    await p.evaluate(() => select(assets.find(x => x.number==='A-000411'))); await p.waitForTimeout(700); };
  let p;
  p = await open('?theme=light'); await shot(p,'01-signin-light-ar');
  p = await open('?theme=dark&lang=en'); await shot(p,'01-signin-dark-en');
  p = await open('?as=admin1&theme=light#/assets'); await shot(p,'03-assets-map-light-ar'); await focusPole(p); await shot(p,'03-assets-map-street-zoom-light-ar');
  p = await open('?as=admin1&theme=dark&lang=en#/assets'); await focusPole(p); await shot(p,'03-assets-map-street-zoom-dark-en');
  await p.click('#bBase'); await p.waitForTimeout(300); await shot(p,'03-assets-basemap-gallery-dark-en'); await p.click('.thumb[data-b="dark"]'); await p.waitForTimeout(6000); await shot(p,'03-assets-map-streets-dark-en');
  p = await open('?as=admin1&theme=light&empty=1#/assets'); await shot(p,'03-assets-empty-light-ar');
  p = await open('?as=viewer1&theme=light&lang=en#/assets/list'); await shot(p,'04-list-viewer-light-en');
  p = await open('?as=admin1&theme=dark#/new'); await p.waitForTimeout(5000); await shot(p,'06-form-dark-ar');
  p = await open('?as=admin1&theme=light#/dashboard'); await shot(p,'07-dashboard-light-ar');
  p = await open('?as=admin1&theme=dark&lang=en#/dashboard'); await shot(p,'07-dashboard-dark-en');
  p = await open('?as=admin1&theme=dark&lang=en#/categories'); await p.click('[data-ren="1"]'); await p.waitForTimeout(400); await shot(p,'08-category-dialog-dark-en');
  ok(await p.evaluate(() => !document.querySelector('#dlg .iconpick') && !document.querySelector('th') ?.textContent.includes('Map icon')), 'default = approved: no category icon field (CR-01 is a future enhancement)');
  // future enhancements view (DEC-43/44/45): shown only on request, kept apart from the approved design
  p = await open('?as=admin1&theme=dark&lang=en&proposals=1#/categories'); await p.click('[data-ren="1"]'); await p.waitForTimeout(400); await shot(p,'fe-cr01-category-icon-dialog-dark-en');
  p = await open('?as=admin1&theme=light&proposals=1#/assets'); await focusPole(p); await shot(p,'fe-cr01-street-zoom-light-ar');
  p = await open('?as=admin1&theme=light#/users'); await shot(p,'09-users-light-ar');
  p = await open('?as=viewer1&theme=dark&lang=en#/categories'); await shot(p,'02-no-access-viewer-dark-en');
  // mobile
  for (const [q,n] of [['?as=viewer1&theme=light#/assets','m-assets-light-ar'],['?as=admin1&theme=dark#/assets/list','m-list-dark-ar'],['?as=admin1&theme=light&lang=en#/dashboard','m-dashboard-light-en'],['?as=admin1&theme=dark#/users','m-users-dark-ar']]) {
    p = await open(q, 390, 844, true); ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no horizontal scroll '+n); await shot(p, n); }
  // rule scenarios on the real page
  p = await open('?as=admin1&theme=light#/new'); await p.waitForTimeout(1500);
  await p.fill('#iname','عمود إنارة جديد'); await p.selectOption('#icat','1'); await p.check('input[name=ist][value=GOOD]');
  await p.evaluate(() => { draft.lat=24.70003; draft.lng=46.68502; }); await p.click('#af button[type=submit]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => dlg.open && /3\.9/.test(dlg.textContent)), 'BR-13 nearby warning 3.9 m'); await shot(p,'scenario-nearby-warning-light-ar');
  await p.click('#dlg [data-close]');
  await p.evaluate(() => { draft.lat=30.04; draft.lng=31.24; }); await p.click('#af button[type=submit]'); await p.waitForTimeout(300);
  ok(/المملكة/.test(await p.textContent('#e-loc')), 'BR-11 outside KSA rejected');
  await p.fill('#iname','   '); await p.click('#af button[type=submit]'); ok(/مطلوب/.test(await p.textContent('#e-name')), 'BR-19 blank name rejected');
  p = await open('?as=admin1&theme=light&lang=en#/categories'); await p.click('[data-del="2"]'); await p.waitForTimeout(300);
  ok(/cannot be deleted/.test(await p.textContent('#dlg')), 'BR-15 category with archived asset not deletable');
  p = await open('?as=admin1&theme=light#/assets');
  ok(await p.evaluate(() => { F.q='انارة'; const a=filtered().length; F.q='إنارة'; const b2=filtered().length; F.q='مُضيء'; F.q=''; return a===b2 && a>0; }), 'BR-16 letter-variant search');
  await p.click('#kpis .kt[data-st="OUT"]'); await p.waitForTimeout(800); ok(/42/.test(await p.textContent('#rc')), 'KPI tile filters status (42 out of service)');
  p = await open('?as=admin1&theme=light#/users'); const self = await p.$('[data-act="admin1"]'); ok(!self, 'BR-03 no deactivate on own account');

  // ---- house style checks (geo-ui-house-style §7) ----
  p = await open('?as=admin1&theme=light#/assets');
  ok(await p.evaluate(() => !document.querySelector('.topbar')), 'canvas page: no top bar on the map screen');
  await p.click('#menuBtn'); await p.waitForTimeout(350);
  const mapW = await p.evaluate(() => document.querySelector('#map canvas').width);
  ok(await p.evaluate(() => document.getElementById('drawer').classList.contains('on')), 'drawer opens from the title card');
  ok(await p.evaluate(w => document.querySelector('#map canvas').width === w, mapW), 'drawer does not resize the map');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.getElementById('drawer').classList.contains('on')), 'Esc closes the drawer');
  const fa = await p.evaluate(() => { const c = map.project([45.1, 24.25]), r = document.getElementById('map').getBoundingClientRect();
    return {x:c.x, y:c.y, w:r.width, h:r.height, ins:insets}; });
  ok(fa.x > fa.ins.left && fa.x < fa.w - fa.ins.right && fa.y > fa.ins.top && fa.y < fa.h - fa.ins.bottom && fa.ins.top > 0 && (fa.ins.right > 0 || fa.ins.left > 0), 'opening view centred in the free area '+JSON.stringify(fa));
  await p.click('[data-toggle="cat"]'); await p.click('.pillb[data-k="cat"][data-v="2"]'); await p.waitForTimeout(600);
  const cnt = await p.evaluate(() => ({rc: document.getElementById('rc').textContent, kpi: document.querySelector('#kpis .kt .v').textContent, src: map.getSource('assets')._data.features.length}));
  ok(/131/.test(cnt.rc) && cnt.kpi.trim()==='131' && cnt.src===131, 'accordion pill filter updates count, KPI tiles and map together '+JSON.stringify(cnt));
  ok(await p.evaluate(() => document.querySelectorAll('.frow[data-open=true]').length === 1), 'one accordion row open at a time');
  // default = approved behaviour (FR-034): one value per filter, plain status pins, no proposal tag
  await p.click('.pillb[data-k="cat"][data-v="3"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => F.cat === '3' && !document.querySelector('.propnote') && !/bi-/.test(pinHtml(assets[0])) && !/CR-0/.test(document.getElementById('protoNote').textContent)), 'default = approved: single-select filter, status-shape pins, no proposal marks');
  // CR-02 future enhancement, view only: several values in one filter = OR inside the filter, AND across filters
  p = await open('?as=admin1&theme=light&proposals=1#/assets');
  await p.click('[data-toggle="cat"]'); await p.click('.pillb[data-k="cat"][data-v="2"]'); await p.click('.pillb[data-k="cat"][data-v="3"]'); await p.waitForTimeout(400);
  await p.click('#kpis .kt[data-st="GOOD"]'); await p.click('#kpis .kt[data-st="OUT"]'); await p.waitForTimeout(600);
  const mc = await p.evaluate(() => { const exp = visibleAssets().filter(a => [2,3].includes(a.cat) && ['GOOD','OUT'].includes(a.status)).length;
    return {exp, rc: +document.querySelector('#rc b').textContent, src: map.getSource('assets')._data.features.length, tag: !!document.querySelector('.propnote .tag'),
      note: /CR-01/.test(document.getElementById('protoNote').textContent), pressed: [...document.querySelectorAll('#kpis .kt[aria-pressed=true]')].map(x => x.dataset.st).join(',')}; });
  ok(mc.exp > 0 && mc.rc === mc.exp && mc.src === mc.exp && mc.tag && mc.note && mc.pressed === 'GOOD,OUT', 'proposals=1: CR-02 multi-select (2 categories x 2 statuses) on count and map, marked as future enhancement '+JSON.stringify(mc));
  await shot(p, 'fe-cr02-multiselect-light-ar');
  p = await open('?as=admin1&theme=light#/assets'); await p.waitForTimeout(500);
  const before = await p.evaluate(() => insets.right + insets.left);
  await p.click('#foldBtn'); await p.waitForTimeout(500);
  const after = await p.evaluate(() => insets.right + insets.left);
  ok(after < before, 'folding the filters panel enlarges the free area ('+before+' -> '+after+')');
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => document.getElementById('fp').dataset.folded === 'true'), 'fold state survives a reload');
  await p.click('#foldBtn');
  await p.click('#bBase'); await p.click('.thumb[data-b="none"]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => basemap==='none' && !!map.getLayer('bg') && !!map.getSource('assets')), 'basemap gallery: "no basemap" works and assets stay');
  await p.click('.thumb[data-b="sat"]'); await p.waitForTimeout(800);
  await p.click('#bLayers'); await p.uncheck('#lyAssets'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.getElementById('map').classList.contains('hide-assets')), 'layers popover hides the asset layer');
  console.log(log.join('\n')); await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
