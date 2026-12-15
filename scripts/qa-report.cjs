// Phase 05: builds docs/05-testing/test-cases.md and test-report.md from the approved spec, the TC table below and the
// real results of the automated runs. A test case is PASS only when every test it points at exists and passed
// (no PASS without evidence). Usage:
//   node scripts/qa-report.cjs <vitest.json> <playwright-matrix.json> [--commit <sha>] [--date YYYY-MM-DD]
// Manual evidence (screenshots, command output) is listed in docs/05-testing/evidence/manual.json.
const { readFileSync, writeFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [vitestFile, pwFile] = args.filter((a, i) => !a.startsWith('--') && !String(args[i - 1] ?? '').startsWith('--'));
const commit = flag('--commit', 'unknown');
const date = flag('--date', new Date().toISOString().slice(0, 10));

// ---- results ----
const results = []; // { kind: 'S' | 'E', project, file, title, status }
const vitest = JSON.parse(readFileSync(vitestFile, 'utf8'));
for (const f of vitest.testResults) {
  for (const t of f.assertionResults) results.push({ kind: 'S', project: 'vitest', file: f.name.replace(/\\/g, '/').split('/').slice(-3).join('/'), title: t.fullName, status: t.status });
}
const pw = JSON.parse(readFileSync(pwFile, 'utf8'));
(function walk(suite, file) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const last = t.results[t.results.length - 1];
      results.push({ kind: 'E', project: t.projectName, file: (spec.file ?? file ?? '').replace(/\\/g, '/'), title: `${(suite.title && suite.title !== (spec.file ?? '') ? suite.title + ' ' : '')}${spec.title}`, status: t.status === 'expected' ? 'passed' : t.status === 'skipped' ? 'skipped' : last?.status ?? t.status });
    }
  }
  for (const s of suite.suites ?? []) walk(s, s.file ?? file);
})({ suites: pw.suites }, '');
const manual = existsSync(join(root, 'docs/05-testing/evidence/manual.json')) ? JSON.parse(readFileSync(join(root, 'docs/05-testing/evidence/manual.json'), 'utf8')) : {};

// NFR-007: computed from the run itself. Every project of the matrix must have run and passed everything.
{
  const projects = ['chromium', 'firefox', 'webkit', 'chrome', 'edge', 'chromium-phone'];
  const parts = projects.map((p) => {
    const l = results.filter((r) => r.kind === 'E' && r.project === p);
    return { p, total: l.length, passed: l.filter((r) => r.status === 'passed').length };
  });
  const ok = parts.every((x) => x.total > 0 && x.passed === x.total);
  manual.browsers = { result: ok ? 'PASS' : 'FAIL', evidence: 'Playwright matrix: ' + parts.map((x) => `${x.p} ${x.passed}/${x.total}`).join(', ') };
}

// ---- the spec: FR lines, their ACs, rules ----
const spec = readFileSync(join(root, 'docs/01-business/approved-business-spec.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
const frs = {};
let cur = null;
for (const line of spec) {
  const m = line.match(/^\*\*(FR-\d{3}): (MUST|COULD)[^*]*\*\*.*?(?:Rules: (.*))?$/);
  if (m) {
    cur = { id: m[1], level: m[2], rules: (m[3] ?? '').replace(/—/g, '').trim() || '—', acs: {} };
    frs[m[1]] = cur;
    continue;
  }
  if (/^\*\*FR-\d{3}: Dropped/.test(line) || /^### /.test(line) || /^## /.test(line)) cur = null;
  const a = line.match(/^- (AC\d+) (.*)$/);
  if (a && cur) cur.acs[a[1]] = a[2];
}

// ---- matchers: 'S file|title' (vitest) or 'E file|title' (Playwright); both are case-insensitive regular expressions ----
const T = []; // test cases
let n = 0;
const nextId = () => `TC-${String(++n).padStart(3, '0')}`;
/** An acceptance criterion: text from the spec. */
function ac(fr, acId, role, ...matchers) {
  T.push({ id: nextId(), ref: `${fr} ${acId}`, fr, role, text: frs[fr]?.acs[acId] ?? `(missing ${fr} ${acId})`, br: frs[fr]?.rules ?? '—', mandatory: frs[fr]?.level === 'MUST', matchers });
}
/** An added case (negative, permission, boundary, NFR, security). */
function extra(ref, role, text, br, mandatory, ...matchers) {
  T.push({ id: nextId(), ref, fr: ref, role, text, br, mandatory, matchers });
}

// F-01
ac('FR-001', 'AC1', 'Visitor', 'E auth.spec|AC1: a visitor');
ac('FR-001', 'AC2', 'Admin / Viewer', 'S auth.test|AC2: username in any letter case', 'E auth.spec|AC2: any letter case');
ac('FR-001', 'AC3', 'Any', 'S auth.test|AC3: a password that differs', 'E auth.spec|AC3 / AC4');
ac('FR-001', 'AC4', 'Any', 'S auth.test|AC4: wrong username', 'E auth.spec|AC3 / AC4');
ac('FR-001', 'AC5', 'Any', 'S auth.test|AC5: after sign-out', 'E auth.spec|AC5: after sign-out');
ac('FR-002', 'AC1', 'Admin', 'E auth.spec|FR-003 AC2: a Viewer has no Categories', 'E users.spec|Viewer opens /users', 'E categories.spec|Viewer opens /categories');
ac('FR-003', 'AC1', 'Viewer', 'S assets.test|a Viewer reads but cannot change', 'E assets.spec|number of markers equals', 'E assets.spec|FR-033: selecting a pin');
ac('FR-003', 'AC2', 'Viewer', 'E auth.spec|FR-003 AC2: a Viewer has no Categories', 'E assets.spec|FR-033: selecting a pin');
ac('FR-003', 'AC3', 'Viewer', 'E users.spec|Viewer opens /users', 'E categories.spec|Viewer opens /categories', 'E assets.spec|a Viewer cannot open the form');
ac('FR-003', 'AC4', 'Viewer', 'S guard.test|FR-003 AC4', 'S users-manage.test|a Viewer gets 403 on every change route', 'S assets.test|a Viewer cannot create');
ac('FR-004', 'AC1', 'Admin', 'S users.test|AC1: valid values', 'E users.spec|AC1: an Admin adds a user');
ac('FR-004', 'AC2', 'Admin', 'S users.test|AC2: a username that exists', 'E users.spec|AC2: a username that exists');
ac('FR-004', 'AC3', 'Admin', 'S users.test|AC3 / BR-19', 'E users.spec|AC3: empty and spaces-only');
ac('FR-004', 'AC4', 'Admin', 'S users.test|AC4: no email or mobile', 'E users.spec|AC4: the form has no email');
ac('FR-004', 'AC5', 'Admin', 'S users.test|AC5 / AC6 \\(BR-05\\)');
ac('FR-004', 'AC6', 'Admin', 'S users.test|AC5 / AC6 \\(BR-05\\)', 'E users.spec|AC6: a 2-character');
ac('FR-005', 'AC1', 'Admin', 'S users-manage.test|AC1: name and role are stored', 'E users-manage.spec|FR-005 AC1 / AC3');
ac('FR-005', 'AC2', 'Admin', 'S users-manage.test|FR-005 AC2', 'S guard.test|FR-005 AC2', 'E guard.spec|FR-005 AC2');
ac('FR-005', 'AC3', 'Admin', 'S users-manage.test|AC3: a username in the request', 'E users-manage.spec|FR-005 AC1 / AC3');
ac('FR-005', 'AC4', 'Admin', 'S users-manage.test|AC4: an own role change', 'E users-manage.spec|FR-005 AC4 / FR-006 AC4');
ac('FR-005', 'AC5', 'Admin', 'S users-manage.test|AC5 / BR-19', 'E users-manage.spec|FR-005 AC5');
ac('FR-006', 'AC1', 'Admin', 'S users-manage.test|AC1 / AC3: deactivated user cannot sign in', 'E users-manage.spec|FR-006 AC1 / AC3');
ac('FR-006', 'AC2', 'Deactivated user', 'S users-manage.test|open session gets 401', 'S guard.test|FR-006 AC2', 'E guard.spec|FR-006 AC2', 'E users-manage.spec|a deactivated user');
ac('FR-006', 'AC3', 'Admin', 'S users-manage.test|AC1 / AC3: deactivated user cannot sign in', 'E users-manage.spec|FR-006 AC1 / AC3');
ac('FR-006', 'AC4', 'Admin', 'S users-manage.test|AC4: own deactivation', 'E users-manage.spec|FR-005 AC4 / FR-006 AC4');
ac('FR-006', 'AC5', 'Admin', 'S users-manage.test|AC5 / BR-03: deactivating the last', 'S users-manage.test|parallel: two Admins deactivate each other', 'S users-manage.test|parallel: two Admins demote each other');
ac('FR-007', 'AC1', 'Admin', 'S users-manage.test|AC1: the old password stops working', 'E users-manage.spec|FR-007 AC1 / AC2');
ac('FR-007', 'AC2', 'Admin', 'S users-manage.test|AC4: an own reset', 'E users-manage.spec|FR-005 AC4 / FR-006 AC4 / FR-007 AC4');
ac('FR-007', 'AC3', 'Visitor', 'E auth.spec|AC1: a visitor is sent to sign-in; the page has no recovery');
ac('FR-007', 'AC4', 'Any', 'E users-manage.spec|FR-005 AC4 / FR-006 AC4 / FR-007 AC4', 'S guard.test|every API route has a reviewed access policy');
ac('FR-008', 'AC1', 'Visitor', 'E auth.spec|AC1: a visitor is sent to sign-in; the page has no recovery');
ac('FR-009', 'AC1', 'Admin', 'S users-manage.test|FR-009 AC1', 'E users-manage.spec|FR-009: there is no delete control');
// F-02
ac('FR-010', 'AC1', 'Admin', 'S assets.test|FR-010 AC1 / FR-017 / FR-018', 'E assets.spec|FR-010 / FR-017 / FR-018 / FR-030 \\(keyboard\\)');
ac('FR-010', 'AC2', 'Admin', 'S assets.test|BR-17 / BR-19: name trimmed', 'E assets.spec|FR-010 AC / FR-021 AC1 / FR-030 AC3');
ac('FR-010', 'AC3', 'Admin', 'S assets.test|BR-17 / BR-19: name trimmed', 'S assets.test|notes: 1000 accepted');
ac('FR-010', 'AC4', 'Admin', 'S images.test|a plain JSON request still works and has no image', 'S assets.test|notes: 1000 accepted');
ac('FR-010', 'AC5', 'Admin', 'E assets.spec|FR-010 / FR-017 / FR-018 / FR-030 \\(keyboard\\)', 'S assets.test|FR-017 AC2 / FR-018: a number, date');
ac('FR-010', 'AC6', 'Admin', 'S assets.test|BR-17 / BR-19: name trimmed');
ac('FR-011', 'AC1', 'Admin', 'S assets.test|FR-011 AC1 / AC3', 'E assets.spec|FR-035 AC5 / FR-011');
ac('FR-011', 'AC2', 'Admin', 'S assets.test|FR-011 AC1 / AC3', 'S assets.test|FR-017 AC2 / FR-018', 'E assets.spec|FR-035 AC5 / FR-011');
ac('FR-011', 'AC3', 'Admin', 'S assets.test|FR-011: a refused edit keeps the old values', 'S assets.test|FR-021 AC1');
ac('FR-011', 'AC4', 'Admin', 'S assets.test|FR-011 AC1 / AC3', 'E assets.spec|FR-035 AC5 / FR-011');
ac('FR-012', 'AC1', 'Admin', 'E assets.spec|FR-012: delete asks first');
ac('FR-012', 'AC2', 'Admin', 'E assets.spec|FR-012: delete asks first', 'S assets.test|FR-012 / BR-12: archive');
ac('FR-012', 'AC3', 'Admin', 'S assets.test|FR-012 / BR-12: archive');
ac('FR-012', 'AC4', 'Any', 'S assets.test|FR-012 / BR-12: archive', 'E assets.spec|FR-012: delete asks first');
ac('FR-013', 'AC1', 'Any', 'E assets.spec|FR-013 AC1 / AC2');
ac('FR-013', 'AC2', 'Any', 'E assets.spec|FR-013 AC1 / AC2');
ac('FR-014', 'AC1', 'Admin', 'E qa-gaps.spec|FR-014 AC1');
ac('FR-014', 'AC2', 'Admin', 'S assets.test|FR-014 AC2');
ac('FR-015', 'AC1', 'Admin', 'S images.test|AC1: a PNG is saved', 'E images.spec|AC1: a PNG is attached');
ac('FR-015', 'AC2', 'Admin', 'S images.test|AC2: a text file renamed', 'S images.test|AC2: a good JPEG signature', 'E images.spec|AC2: a text file renamed', 'E images.spec|AC2: another type');
ac('FR-015', 'AC3', 'Admin', 'S images.test|AC3: over 5,242,880 bytes', 'E images.spec|AC3: an image over 5 MB');
ac('FR-015', 'AC4', 'Admin', 'S images.test|AC4: a refused replacement', 'S images.test|replace: the new image shows', 'S images.test|remove: the row is cleared', 'E images.spec|AC4: replace');
ac('FR-016', 'AC1', 'Any', 'E assets.spec|FR-016: 50 rows per page', 'E assets.spec|FR-051: every date in the list');
ac('FR-016', 'AC2', 'Any', 'E assets.spec|FR-016: 50 rows per page', 'M perf-10000');
ac('FR-016', 'AC3', 'Any', 'E assets.spec|FR-013: "Show on map" from the LIST', 'E assets.spec|FR-013: "Show on map" opens');
ac('FR-016', 'AC4', 'Any', 'E qa-gaps.spec|FR-016 AC4');
ac('FR-017', 'AC1', 'Admin', 'S assets.test|FR-010 AC1 / FR-017', 'S assets.test|FR-017: 20 parallel creates', 'S assets.test|FR-012 / BR-12: archive');
ac('FR-017', 'AC2', 'Admin', 'S assets.test|FR-017 AC2 / FR-018', 'E assets.spec|FR-035 AC5 / FR-011');
ac('FR-018', 'AC1', 'Admin', 'S assets.test|P-11: the date is the Riyadh date', 'S domain.test|00:01 Riyadh is already the next day');
ac('FR-018', 'AC2', 'Admin', 'S assets.test|FR-011 AC1 / AC3', 'E assets.spec|FR-035 AC5 / FR-011');
// F-03
ac('FR-020', 'AC1', 'Admin', 'S categories.test|AC1 \\+ BR-17', 'E categories.spec|AC1 / AC5 / BR-17');
ac('FR-020', 'AC2', 'Admin', 'S categories.test|AC2 / BR-19');
ac('FR-020', 'AC3', 'Admin', 'S categories.test|AC3: the same Arabic name', 'E categories.spec|AC3 / AC4');
ac('FR-020', 'AC4', 'Admin', 'S categories.test|AC4: the English name is unique', 'E categories.spec|AC3 / AC4');
ac('FR-020', 'AC5', 'Admin', 'S categories.test|AC3: the same Arabic name', 'E categories.spec|AC1 / AC5 / BR-17');
ac('FR-020', 'AC6', 'Admin', 'S categories.test|AC6: 50 characters accepted', 'E categories.spec|AC2 / AC6');
ac('FR-021', 'AC1', 'Admin', 'S assets.test|FR-021 AC1', 'E assets.spec|FR-010 AC / FR-021 AC1 / FR-030 AC3');
ac('FR-022', 'AC1', 'Admin', 'S categories.test|AC1: renamed; its assets', 'E categories.spec|FR-022: rename');
ac('FR-022', 'AC2', 'Admin', 'S categories.test|AC2: a name used by another category', 'E categories.spec|FR-022: rename');
ac('FR-022', 'AC3', 'Admin', 'S categories.test|AC3: a change of letter case only', 'E categories.spec|FR-022: rename');
ac('FR-022', 'AC4', 'Admin', 'S categories.test|AC4: 51 characters or only spaces');
ac('FR-023', 'AC1', 'Admin', 'S categories.test|AC1: a category with an active asset', 'E categories.spec|FR-023: a category with assets');
ac('FR-023', 'AC2', 'Admin', 'S categories.test|AC2: an unused category is removed', 'E categories.spec|FR-023: a category with assets');
ac('FR-024', 'AC1', 'Admin', 'S categories.test|FR-024 AC1', 'S database.test|migrate then seed twice', 'M seed-demo');
// F-04
ac('FR-030', 'AC1', 'Admin', 'E qa-gaps.spec|FR-030 AC1', 'E assets.spec|FR-010 / FR-017 / FR-018 / FR-030 \\(keyboard\\)');
ac('FR-030', 'AC2', 'Admin', 'E qa-gaps.spec|FR-030 AC2');
ac('FR-030', 'AC3', 'Admin', 'S assets.test|FR-030 AC3 / FR-036', 'E assets.spec|FR-010 AC / FR-021 AC1 / FR-030 AC3');
ac('FR-031', 'AC1', 'Any', 'E assets.spec|FR-031 AC1 / FR-032', 'E assets.spec|number of markers equals');
ac('FR-031', 'AC2', 'Any', 'M perf-10000');
ac('FR-031', 'AC3', 'Any', 'E assets.spec|FR-031 AC3');
ac('FR-032', 'AC1', 'Any', 'E assets.spec|FR-031 AC1 / FR-032');
ac('FR-032', 'AC2', 'Any', 'E qa-gaps.spec|FR-032 AC2');
ac('FR-033', 'AC1', 'Any', 'E assets.spec|FR-033: selecting a pin');
ac('FR-033', 'AC2', 'Admin / Viewer', 'E assets.spec|FR-033: selecting a pin');
ac('FR-034', 'AC1', 'Any', 'S assets.test|partial match on the number', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
ac('FR-034', 'AC2', 'Any', 'S assets.test|FR-034 AC2', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
ac('FR-034', 'AC3', 'Any', 'S assets.test|AC3: انارة', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
ac('FR-034', 'AC4', 'Any', 'S assets.test|AC4: with or without diacritics', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
ac('FR-034', 'AC5', 'Any', 'S assets.test|AC5: filters combine', 'E assets.spec|FR-034 AC5: list count = map points');
ac('FR-034', 'AC6', 'Any', 'S assets.test|AC6: from after to', 'S assetQuery.test|FR-034 AC6', 'E assets.spec|FR-034 AC6 / FR-051');
ac('FR-034', 'AC7', 'Any', 'S assets.test|AC7 / AC8', 'E assets.spec|T-25: the view switch');
ac('FR-034', 'AC8', 'Any', 'S assets.test|AC7 / AC8', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
ac('FR-035', 'AC1', 'Admin', 'S assets.test|AC1: lists every same-category', 'S nearby.test|has the 72 shared vectors', 'E assets.spec|FR-035: editing the category');
ac('FR-035', 'AC2', 'Admin', 'S assets.test|AC2: the asset itself is excluded', 'E assets.spec|FR-035: editing the category');
ac('FR-035', 'AC3', 'Admin', 'E assets.spec|FR-035: editing the category');
ac('FR-035', 'AC4', 'Admin', 'S assets.test|AC2: the asset itself is excluded', 'S assets.test|9.9 and 10.1 m');
ac('FR-035', 'AC5', 'Admin', 'E assets.spec|FR-035 AC5 / FR-011');
ac('FR-036', 'AC1', 'Admin', 'S assets.test|FR-011: a refused edit keeps the old values', 'E assets.spec|FR-036: a location outside');
ac('FR-036', 'AC2', 'Admin', 'S assets.test|FR-030 AC3 / FR-036');
ac('FR-036', 'AC3', 'Any', 'S assets.test|FR-030 AC3 / FR-036');
ac('FR-037', 'AC1', 'Any', 'E assets.spec|AC1 / AC2: with permission the map moves');
ac('FR-037', 'AC2', 'Admin', 'E assets.spec|AC1 / AC2: with permission the map moves');
ac('FR-037', 'AC3', 'Admin', 'E assets.spec|AC3: permission refused');
// F-05
ac('FR-040', 'AC1', 'Any', 'S dashboard.test|FR-040…042: counts exclude archived', 'E assets.spec|FR-040…042: the numbers equal the API');
ac('FR-040', 'AC2', 'Any', 'S dashboard.test|FR-040 AC2 / FR-041 AC2');
ac('FR-041', 'AC1', 'Any', 'S dashboard.test|FR-040…042: counts exclude archived', 'E assets.spec|FR-040…042: the numbers equal the API');
ac('FR-041', 'AC2', 'Any', 'S dashboard.test|FR-040 AC2 / FR-041 AC2', 'E assets.spec|FR-041 AC2: a category with no active assets');
ac('FR-042', 'AC1', 'Any', 'S dashboard.test|FR-040…042: counts exclude archived', 'E assets.spec|FR-040…042: the numbers equal the API');
ac('FR-042', 'AC2', 'Any', 'S dashboard.test|FR-040…042: counts exclude archived', 'E assets.spec|FR-040…042: the numbers equal the API');
// F-06
ac('FR-050', 'AC1', 'Any', 'E shell.spec|first visit is Arabic RTL');
ac('FR-050', 'AC2', 'Any', 'E shell.spec|first visit is Arabic RTL', 'E assets.spec|FR-050 AC2 / AC4', 'E users.spec|English: texts', 'E categories.spec|English: texts', 'S i18n.test|Arabic and English have exactly the same keys');
ac('FR-050', 'AC3', 'Any', 'E shell.spec|first visit is Arabic RTL');
ac('FR-050', 'AC4', 'Any', 'E assets.spec|FR-050 AC2 / AC4');
ac('FR-051', 'AC1', 'Any', 'E assets.spec|FR-051: every date in the list', 'E assets.spec|FR-034 AC6 / FR-051', 'S dates.test|formats ISO as DD/MM/YYYY');
// F-07
ac('FR-060', 'AC1', 'Any', 'E responsive.spec|no screen scrolls sideways \\(Admin\\)', 'E responsive.spec|no screen scrolls sideways \\(Viewer\\)', 'E responsive.spec|FR-060 AC1');
ac('FR-060', 'AC2', 'Any', 'E responsive.spec|FR-060 AC2');
ac('FR-060', 'AC3', 'Any', 'E states.spec|offline: the banner shows', 'S api.test|a change request is never retried');
// Boundaries, security, permissions, concurrency, NFRs (added by QA)
extra('NFR-001', 'Admin', 'The initial volume (50 accounts, 10,000 assets) is seeded and every screen works on it (measured in NFR-002 / NFR-014).', 'NFR-001', true, 'M perf-10000');
extra('NFR-002', 'Any', 'Page load ≤ 3 s at 10,000 assets (10 Mbit/s, 50 ms, new profile, no basemap), median of 5.', 'NFR-002', true, 'M perf-10000');
extra('NFR-014', 'Any', 'Search and filter results ≤ 2 s at 10,000 assets, median of 5.', 'NFR-014', true, 'M perf-10000');
extra('NFR-015', 'Any', 'At 250 accounts and 50,000 assets the architecture works without redesign; load and search are measured and documented.', 'NFR-015', true, 'M perf-50000');
extra('NFR-003', 'All roles', 'Every API route has a declared access policy; anonymous, Viewer, Admin and deactivated callers are each checked on every route; a route without a policy stops the app.', 'BR-02', true, 'S guard.test|every API route has a reviewed access policy', 'S guard.test|a route without a policy stops the app', 'S guard.test|permission matrix.*anonymous$', 'S guard.test|permission matrix.*viewer$', 'S guard.test|permission matrix.*admin$', 'S guard.test|permission matrix.*deactivated$');
extra('NFR-004', 'Any', 'Passwords are stored only as a salted PBKDF2 hash and never appear in a response or a log; the session cookie is HttpOnly and SameSite=Strict; every answer has the security headers; a change request must be JSON or an Origin-checked upload.', 'ADR-0007', true, 'S users.test|the password is stored as a hash', 'S auth.test|only the SHA-256 of the token', 'S auth.test|passwords and session tokens never reach the logs', 'S security.test|every answer carries the security headers', 'S security.test|a change request must be JSON', 'S security.test|the session cookie is HttpOnly', 'S images.test|multipart without an Origin', 'S domain.test|hash format is pbkdf2-sha512', 'M security-review');
extra('NFR-005', 'Admin', 'Main tasks take few steps: sign in (3 actions), register an asset (name, category, status, location, save), find an asset (type in the search box). AR/EN, RTL/LTR.', 'NFR-005', true, 'E a11y.spec|sign in with the keyboard only', 'E a11y.spec|pick a location and save with the keyboard only', 'E assets.spec|FR-034 AC3 / AC4 / AC2');
extra('NFR-006', 'Any', 'The map opens on Saudi Arabia and covers it well (screenshot with the streets basemap).', 'NFR-006', true, 'E qa-gaps.spec|BUG-02 / NFR-006: on a phone', 'E qa-gaps.spec|BUG-02 / NFR-006: on a desktop', 'M map-opens-on-ksa');
extra('NFR-007', 'Any', 'Latest stable Chrome, Edge and Firefox (desktop) and the phone viewport pass the whole suite; Safari is out of scope for this run by the user\'s decision, WebKit runs as a stand-in and is NOT counted as Safari.', 'NFR-007', true, 'M browsers');
extra('NFR-008', 'Operator', 'Operational, security and user-change events are logged with fixed ids; no password, cookie, session id or key appears; every request line has a request id.', 'NFR-008', true, 'S logs.test|writes the security, user-change and concurrency events', 'S logs.test|every request line has a request id', 'S auth.test|passwords and session tokens never reach the logs');
extra('NFR-009', 'Operator', 'The seed command makes realistic KSA demo data (categories, users, assets inside the border) and can be run twice.', 'NFR-009', true, 'S database.test|migrate then seed twice', 'M seed-demo');
extra('NFR-010', 'Owner', 'No paid map/GIS service is required: OpenFreeMap streets work without a key; the Esri satellite option appears only when a key is configured.', 'NFR-010', true, 'S dashboard.test|config: with no key, satellite is absent', 'E assets.spec|ADR-0005: with no satellite key');
extra('NFR-011', 'Operator', 'The deliverable runs from a clean folder following the run guide (verified in QA on the release zip; repeated in Phase 06).', 'NFR-011', true, 'M package-clean-run');
extra('NFR-012', 'Admin', 'Two users saving the same asset, category or user: the second save is refused (STALE), their input stays, the latest values can be viewed, a retry works; an asset archived meanwhile disables saving; two parallel saves → exactly one succeeds.', 'NFR-012', true, 'S concurrency.test|asset edit / asset edit', 'S concurrency.test|asset edit / archive', 'S concurrency.test|category rename / rename', 'S concurrency.test|user edit / deactivate', 'S images.test|two replacements from the same version', 'E assets.spec|a second browser saves first', 'E assets.spec|an asset archived meanwhile disables saving', 'E users-manage.spec|P-04: a user changed meanwhile');
extra('NFR-013', 'Any', 'Accessibility basics: no serious or critical axe issue on every screen and dialog in AR and EN; keyboard-only sign-in, search, filter and registration; visible focus; field labels; status not by colour alone.', 'NFR-013', true, 'E a11y.spec|sign-in \\(AR and EN\\)', 'E a11y.spec|map, list, details, form, dashboard', 'E a11y.spec|dialogs and open panels', 'E a11y.spec|Viewer: map and dashboard', 'E a11y.spec|sign in with the keyboard only', 'E a11y.spec|filter by category and status', 'E a11y.spec|pick a location and save with the keyboard only', 'E a11y.spec|visible focus');
extra('SEC-01', 'Visitor', 'Sign-in is throttled: the 11th attempt in 15 minutes is refused with the same message even with the right password.', 'NFR-003', true, 'S auth.test|throttling');
extra('SEC-02', 'Any', 'A session idle for more than 8 hours has ended; activity keeps it alive; a forged token is refused like no token.', 'NFR-003', true, 'S guard.test|a session idle for exactly 8 h', 'S guard.test|activity keeps a session alive', 'S guard.test|an unknown or forged token');
extra('SEC-03', 'Admin', 'Image names that are not 32 hex characters (path tricks) are not served; the image address needs a session; a missing file is a 404.', 'BR-10', true, 'S images.test|a name that is not a stored name', 'S images.test|only signed-in users', 'S images.test|a row whose file is gone', 'E images.spec|the image address needs a session');
extra('SEC-04', 'Admin', 'An upload with no Origin or another site\'s Origin is refused (403); multipart is accepted only on asset create and edit; form and text bodies are refused (415).', 'ADR-0007', true, 'S images.test|multipart without an Origin', 'S images.test|multipart is accepted only on the asset', 'S security.test|a change request must be JSON');
extra('BND-01', 'Admin', 'Image size boundary: 5,242,880 bytes passes the size check, 5,242,881 is refused with 413; a picture over 50 megapixels is refused; a real PNG named .jpg is accepted by its content.', 'BR-10', true, 'S images.test|AC3: over 5,242,880 bytes', 'S images.test|a picture over the decode limit', 'S images.test|the type comes from the bytes', 'S images.test|over the limit through a real connection');
extra('BND-02', 'Admin', 'Hidden data: a photo with GPS, device name and orientation is stored without any EXIF and the right way up; a PNG keeps its colours.', 'BR-10', true, 'S images.test|the stored JPEG has no GPS', 'S images.test|a PNG keeps its colours', 'E images.spec|BR-10: a phone photo');
extra('BND-03', 'Admin', 'Nearby distance boundary: 9.9 m warns, 10.1 m does not, in N / E / SW; 72 shared reference vectors agree.', 'BR-13', true, 'S assets.test|9.9 and 10.1 m', 'S nearby.test|has the 72 shared vectors');
extra('BND-04', 'Admin', 'Image consistency (P-07): a stale version deletes the new file and keeps the old image; the orphan sweeper removes only unreferenced files older than one hour.', 'BR-10', true, 'S images.test|a stale version: 409', 'S images.test|removes unreferenced files older than one hour');
extra('BND-05', 'Admin', 'Password policy: 14 characters refused, 15 and 128 accepted, 129 refused; not trimmed; a common password refused.', 'BR-05', true, 'S users.test|ADR-0007: password 14 refused', 'E users.spec|password policy');
extra('BND-06', 'Any', 'Concurrency: 20 parallel asset creates give 20 different numbers; two parallel creates of one username give one 201 and one 409; the same createRequestId twice gives one asset.', 'BR-06', true, 'S assets.test|FR-017: 20 parallel creates', 'S users.test|P-03: two parallel creates', 'S assets.test|P-09: the same createRequestId');
extra('STT-01', 'Any', 'A failed load, a forced 500, offline and a slow load each show the right state (message, trace id, banner, loading); the form input is kept and nothing is retried by itself.', 'FR-060 AC3', true, 'E states.spec|a failed load shows', 'E states.spec|a forced 500 on save', 'E states.spec|offline: the banner shows on every kind of screen', 'E states.spec|a slow load shows the loading state');
extra('STT-02', 'Any', 'Switching language or appearance is remembered on the device (reload).', 'BR-18', true, 'E shell.spec|first visit is Arabic RTL', 'E shell.spec|appearance switch is kept');

// ---- evaluate ----
const MATRIX = ['chromium', 'firefox', 'webkit', 'chrome', 'edge', 'chromium-phone'];
const rx = (s) => new RegExp(s, 'i');
function hits(matcher) {
  const [kindAndFile, title] = matcher.split('|');
  const kind = kindAndFile[0];
  const file = kindAndFile.slice(2);
  if (kind === 'M') return null;
  return results.filter((r) => r.kind === kind && (file === '' || rx(file).test(r.file)) && rx(title ?? '').test(r.title));
}
const trunc = (s, k = 70) => (s.length > k ? s.slice(0, k - 1) + '…' : s);
const rows = [];
const problems = [];
for (const tc of T) {
  const ev = [];
  let status = 'PASS';
  let browsers = null;
  for (const m of tc.matchers) {
    if (m.startsWith('M ')) {
      const key = m.slice(2);
      const mm = manual[key];
      if (!mm || mm.result !== 'PASS') {
        status = status === 'FAIL' ? 'FAIL' : mm?.result === 'FAIL' ? 'FAIL' : mm?.result === 'BLOCKED' ? 'BLOCKED' : 'NOT RUN';
        ev.push(`manual ${key}: ${mm ? mm.result : 'no evidence'}`);
      } else ev.push(`${mm.evidence}`);
      continue;
    }
    const h = hits(m);
    if (h.length === 0) {
      status = status === 'FAIL' ? 'FAIL' : 'NOT RUN';
      problems.push(`${tc.id} ${tc.ref}: no test matches "${m}"`);
      ev.push(`no test matches ${m}`);
      continue;
    }
    const primary = h.filter((r) => r.kind === 'S' || r.project === 'chromium');
    if (primary.length === 0) {
      status = status === 'FAIL' ? 'FAIL' : 'NOT RUN';
      ev.push(`not run on chromium: ${m}`);
      continue;
    }
    if (primary.some((r) => r.status !== 'passed')) {
      status = 'FAIL';
      ev.push(`FAILED: ${trunc(primary.find((r) => r.status !== 'passed').title)}`);
    } else ev.push(`${m.startsWith('S') ? 'unit/API' : 'E2E'}: ${trunc(primary[0].title, 60)}${primary.length > 1 ? ` (+${primary.length - 1})` : ''}`);
    if (m.startsWith('E')) {
      const per = MATRIX.map((p) => [p, h.filter((r) => r.project === p)]).filter(([, l]) => l.length > 0);
      const okAll = per.every(([, l]) => l.every((r) => r.status === 'passed'));
      browsers = browsers === false ? false : okAll;
    }
  }
  rows.push({ tc, status, ev, browsers });
}

// ---- manual evidence rows for NFR etc. are in manual.json; summary numbers ----
const count = (st) => rows.filter((r) => r.status === st).length;
const mand = rows.filter((r) => r.tc.mandatory);
const mandPass = mand.filter((r) => r.status === 'PASS').length;
const byProject = MATRIX.map((p) => {
  const l = results.filter((r) => r.kind === 'E' && r.project === p);
  return { p, total: l.length, passed: l.filter((r) => r.status === 'passed').length, failed: l.filter((r) => r.status === 'failed' || r.status === 'timedOut').length, flaky: l.filter((r) => r.status === 'flaky').length };
});
const unit = results.filter((r) => r.kind === 'S');

const esc = (s) => s.replace(/\|/g, '\\|');
let md = `# Test cases (Phase 05)

Generated by \`scripts/qa-report.cjs\` from the approved business spec (v1.3) and the real run results. The Given / When / Then text is the acceptance criterion as approved; nothing is reworded.
**A case is PASS only when every test it lists exists and passed in the run recorded in \`test-report.md\` (no PASS without evidence).** "Browsers" says whether the same E2E tests also passed on Firefox, WebKit, Chrome, Edge and the phone viewport (✓ all, ✗ at least one failed, — API / unit only).

| TC | Ref | Rules | Role | Given … When … Then … | Level | Result | Browsers | Evidence |
|---|---|---|---|---|---|---|---|---|
`;
for (const r of rows) {
  md += `| ${r.tc.id} | ${r.tc.ref} | ${esc(r.tc.br)} | ${r.tc.role} | ${esc(r.tc.text)} | ${r.tc.mandatory ? 'Mandatory' : 'Optional'} | **${r.status}** | ${r.browsers === null ? '—' : r.browsers ? '✓' : '✗'} | ${esc(r.ev.join('; '))} |\n`;
}
writeFileSync(join(root, 'docs/05-testing/test-cases.md'), md);

const summary = { date, commit, unit: { total: unit.length, passed: unit.filter((r) => r.status === 'passed').length }, e2e: byProject, tc: { total: rows.length, mandatory: mand.length, mandatoryPass: mandPass, pass: count('PASS'), fail: count('FAIL'), blocked: count('BLOCKED'), notRun: count('NOT RUN') } };
writeFileSync(join(root, 'docs/05-testing/evidence/results-summary.json'), JSON.stringify({ summary, results: results.map((r) => [r.kind, r.project, r.file, r.title, r.status]) }, null, 0));
writeFileSync(join(root, 'docs/05-testing/evidence/tc-status.json'), JSON.stringify({ summary, cases: rows.map((r) => ({ id: r.tc.id, ref: r.tc.ref, status: r.status })) }, null, 1));
console.log(JSON.stringify(summary, null, 1));
if (problems.length) console.log('PROBLEMS:\n' + problems.join('\n'));
