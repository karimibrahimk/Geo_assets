# GeoAssets — Run guide

Version 1.0.0 (REL-1). Verified on 2026-12-15 by unzipping the release package into an empty folder and following this guide (`docs/05-testing/evidence/package-clean-run.txt`).
The Node.js version: the package and the whole test suite ran on **Node.js 22.23.3**; `package.json` requires 22 or newer. Newer LTS versions (24, 26) have not been tested; the delivery runtime is the owner's decision.

## 1. What you need
- **Node.js** 22 or newer (see above). The app uses the `node:sqlite` module that ships with Node; nothing else is installed on the server.
- **Operating system and CPU:** the package contains `sharp` (asset images), which ships a prebuilt native part per operating system and CPU. Build the package (`node scripts/package.cjs`) on the same kind of machine it will run on, or build it on another one with `npm ci --omit=dev --os=<win32|linux|darwin> --cpu=<x64|arm64>` in the staging folder. The package script prints the platform it was built for.
- A folder the app may write to (database and logs). Nothing is written next to the program files.
- **HTTPS in front of the app** for anything but a trial on the same machine: the sign-in cookie is `Secure` everywhere except `localhost`. Use a reverse proxy (IIS, nginx, Caddy…) that terminates HTTPS and forwards to the app.
- Internet access from users' browsers to the map provider (OpenFreeMap; Esri only if a key is set). The app itself needs no outgoing internet.

## 2. Install
1. Unzip `geoassets-<version>.zip` to a folder, for example `C:\GeoAssets` or `/opt/geoassets`. It already contains the production dependencies (`node_modules`).
2. Open a terminal in that folder.
3. Create the database: `node --disable-warning=ExperimentalWarning dist/server/src/server/main.js migrate`
4. Create the first Admin (there is no default password): `... main.js setup-admin <username>`. The one-time password is printed once; keep it, then sign in and ask another Admin to reset it if you want a different one.
5. Optional demo data (3 demo categories, demo users, sample assets): `... main.js seed --assets 200`. The demo passwords are printed once.
6. Start: `start.cmd` (Windows) or `./start.sh`. The app answers on `http://localhost:5072` by default.

`start.cmd` / `start.sh` pass their arguments through, so `start.cmd migrate` runs a command instead of the server.

## 3. Settings (environment variables; none is required)
| Variable | Default | Meaning |
|---|---|---|
| `HOST` | `localhost` | Address to listen on. Keep `localhost` when a reverse proxy runs on the same machine |
| `PORT` | `5072` | Port |
| `DATA_DIR` | `data` | Folder of the database file `geoassets.db` and, later, asset images |
| `DB_PATH` | `DATA_DIR/geoassets.db` | Database file |
| `LOG_DIR` | `logs` | JSON log lines, one file per day, 30 kept |
| `KSA_BORDER_PATH` | `data/ksa-adm0.geojson` | Border polygon used to check locations (geoBoundaries SAU ADM0, CC BY 4.0; see `data/README.md`) |
| `ESRI_API_KEY` | not set | Satellite basemap key (ArcGIS Location Platform, basemaps only, limited to this app's address). Without it the satellite option is hidden and streets is the default. Never put it in a file that is committed |

The app refuses to start while migrations are pending and says so; run `migrate` first after an upgrade.

## 4. Reverse proxy
Forward everything (`/` and `/api`) to `http://localhost:5072`, keep the `Host` header, and send `X-Forwarded-For` (sign-in throttling uses the client address). Terminate HTTPS at the proxy. The app sets the security headers itself.

## 5. Backup and restore
- The whole state is the folder `DATA_DIR` (the database file, plus the asset images in `DATA_DIR/images/`; the two must be copied together). Stop the app, copy the folder, start the app; or copy `geoassets.db` while the app runs only through SQLite's own backup (`sqlite3 geoassets.db ".backup backup.db"`).
- Restore = stop the app, put the copy back, start the app.
- Logs in `LOG_DIR` do not need a backup.

## 6. Upgrade
Stop the app, unzip the new package over a new folder, copy nothing but your environment settings, point `DATA_DIR` at the existing data, run `migrate`, start.

## 7. Known limits (stated, not hidden)
- The border polygon follows the coastline; territorial waters are not included, so an offshore point is refused (ADR-0006).
- Arabic place names on the basemap may appear with unjoined letters until a right-to-left text plugin for the map library is approved; the application's own texts are not affected.
- Safari was **not** tested for this release (real Safari needs a Mac or iPhone). Chrome, Edge and Firefox were tested, and WebKit as a stand-in (DEC-51).
- Sessions end after 8 hours without activity; there is no absolute lifetime (ADR-0007). The sign-in throttle (10 failed attempts per username and address in 15 minutes) is kept in memory and resets when the app restarts.
- Satellite imagery needs an Esri key that this release was not tested with; without `ESRI_API_KEY` the option is hidden.

## 8. Troubleshooting
| Symptom | Cause and fix |
|---|---|
| The app stops at start with "The database has pending migrations (…). Run 'migrate' first." | A new version needs its schema change. Run `main.js migrate`, then start again (section 6) |
| "Address already in use" | Another program uses the port. Set `PORT` to a free one |
| Sign-in seems to do nothing from another computer, and works on the server itself | The sign-in cookie is `Secure` and browsers drop it over plain `http`. Put HTTPS in front (section 4); only `localhost` may use `http` |
| Every sign-in is refused with the same message although the password is right | The account may be deactivated, or 10 failed attempts were made in 15 minutes (restart the app to clear the throttle, or wait). Ask another Admin to check the account |
| You forgot the only Admin's password | Run `main.js setup-admin <new-username>` on the server: it creates another Admin and prints a one-time password. Then reset the old account from the Users screen |
| An image shows "Image unavailable" | The file in `DATA_DIR/images/` is missing (for example the folder was not restored together with the database). Restore the folder from the backup, or open the asset and choose a new image |
| An error that mentions `sharp` or `@img` when the first image is added | The package was built on a different operating system or CPU. Build it on the target kind of machine, or see the note in section 1 |
| The map shows grey squares or no streets | The browser cannot reach `tiles.openfreemap.org`. The application still works; choose "No basemap" in the map's basemap menu |
| A request failed and the screen shows a number | The number is the trace id: search for it in `LOG_DIR` (every log line of that request carries it) |
