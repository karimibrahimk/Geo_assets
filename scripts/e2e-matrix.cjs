// T-29: runs the whole Playwright suite on every browser project (Chromium, Firefox, WebKit, Chrome, Edge, phone viewport).
// Usage: node scripts/e2e-matrix.cjs [playwright args]   (after `npm run build`)
const { spawnSync } = require('node:child_process');
const r = spawnSync('npx', ['playwright', 'test', ...process.argv.slice(2)], { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, E2E_MATRIX: '1' } });
process.exit(r.status ?? 1);
