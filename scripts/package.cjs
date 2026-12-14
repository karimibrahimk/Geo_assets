// T-35: builds the release package (ADR-0014, ADR-0019). Usage: node scripts/package.cjs
// npm run build -> a staging folder with the compiled server, the built SPA, the border file, the production
// dependencies and the run guide -> release/geoassets-<version>.zip. No test-only code and no key is included.
const { spawnSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const name = `geoassets-${pkg.version}`;
const stage = join(root, 'release', name);
const zip = join(root, 'release', `${name}.zip`);

function run(cmd, args, cwd) {
  // npm is a .cmd file on Windows and needs a shell; tar is a program and must not go through one (spaces in paths).
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' && cmd === 'npm' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed`);
}

run('npm', ['run', 'build'], root);
rmSync(stage, { recursive: true, force: true });
rmSync(zip, { force: true });
mkdirSync(join(stage, 'data'), { recursive: true });
cpSync(join(root, 'dist'), join(stage, 'dist'), { recursive: true });
cpSync(join(root, 'data', 'ksa-adm0.geojson'), join(stage, 'data', 'ksa-adm0.geojson'));
cpSync(join(root, 'data', 'README.md'), join(stage, 'data', 'README.md'));
for (const f of ['package.json', 'package-lock.json']) cpSync(join(root, f), join(stage, f));
cpSync(join(root, 'docs', '06-release', 'run-guide.md'), join(stage, 'RUN-GUIDE.md'));
writeFileSync(join(stage, 'start.cmd'), '@echo off\r\nnode --disable-warning=ExperimentalWarning dist\\server\\src\\server\\main.js %*\r\n');
writeFileSync(join(stage, 'start.sh'), '#!/bin/sh\nexec node --disable-warning=ExperimentalWarning dist/server/src/server/main.js "$@"\n');

// Production dependencies only (no dev tools, no test code).
run('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], stage);

if (existsSync(join(stage, 'dist', 'server', 'src', 'server', 'testing'))) throw new Error('The package must not contain the test-only routes (P-13).');
// Windows: PowerShell's Compress-Archive (the bundled tar.exe crashed on this tree). Elsewhere: zip.
if (process.platform === 'win32') run('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${stage}' -DestinationPath '${zip}' -Force`], root);
else run('zip', ['-qr', `${name}.zip`, name], join(root, 'release'));
console.log(`Package: ${zip} (built for ${process.platform}-${process.arch}: the image library is platform-specific)`);
