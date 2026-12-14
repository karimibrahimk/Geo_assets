# 0020. Font and icons: Tajawal and Bootstrap Icons bundled with the app

Status: **accepted 2026-12-14** (user approval, T-03)      Date: 2026-12-14      Related: NFR-004, NFR-005, FR-050, ADR-0002, design-system v1.0.1

## Context
The approved design (G2) uses the Tajawal font (Arabic and Latin) and Bootstrap Icons. The prototype loaded both from
public CDNs (Google Fonts, jsDelivr). The security headers of tech spec §5 allow scripts, styles and fonts only from our
own origin (plus the map sources), and a CDN would also send every user's address to a third party. The packages were not
listed in the technical spec, so they needed approval (Ask first).

## Considered options
| Option | Pros | Cons | Cost / licence |
|---|---|---|---|
| **A. npm packages `@fontsource/tajawal` 5.3.1 + `bootstrap-icons` 1.13.2, bundled by Vite** | Same look as the approved design; served from our origin; works offline in a closed network; versions pinned in the lock file | Adds the font files (~ 4 weights) and the icon font to the build | OFL-1.1 (font), MIT (icons): free |
| B. Keep the CDNs | No build change | Breaks the CSP of §5; third-party requests; fails without internet | Free |
| C. System fonts and inline SVG icons | No new package | Changes the approved look (design rework) | Free |

## Decision + why
**A.** It keeps the approved design exactly and satisfies the security rule. Only the weights the design uses are
imported (400, 500, 700, 800). Licences checked on the npm registry on 2026-12-14; their licence files ship in the build.

## Consequences
- The CSP can stay `font-src 'self'` and `style-src 'self'`.
- A font or icon update is a normal dependency update through the lock file.
