# 0005. Map library and basemap sources

Status: proposed (G3) — satellite source chosen by the team (2026-12-13), see "Decision"      Date: 2026-12-13
Related: NFR-006, NFR-010, FR-030…FR-033, FR-050, DD-11 (satellite default), DEC-19, DEC-47 (3)

## Context
The map must open on Saudi Arabia and cover it well (NFR-006), show Arabic labels correctly, and respect licences,
terms and cost; no paid service without real need, and **any cost or subscription needs prior BO approval**
(DEC-19, NFR-010). The approved design (DD-11) has **satellite as the default basemap**, with streets, dark streets
and "no basemap" as alternatives. The internal tool has ~50 users (250 later).
Facts below were checked on the providers' official pages on 2026-12-13 (sources at the end); prices and free
allowances change — they are re-checked before any account is opened.

## Considered options — map library
| Option | Licence / cost | Account | Arabic RTL labels | Notes |
|---|---|---|---|---|
| **MapLibre GL JS** | BSD-3-Clause, free | No | Current versions shape Arabic and reorder bidirectional text themselves; the old RTL plugin is deprecated | Vector + raster tiles; built-in clustering; team standard; the approved prototype uses it |
| Leaflet | BSD-2-Clause, free | No | Raster labels are pre-drawn; vector needs a plugin (RTL then via MapLibre) | Simpler API, but no vector tiles / clustering built in |
| OpenLayers | BSD-2-Clause, free | No | Not verified | Powerful, heavier API; not the team's tool |
| Mapbox GL JS v2+ | Proprietary; needs a Mapbox account; 50,000 map loads/month free, then $5.00 / 1,000 | Yes | Built in since v3.33 | Cost + account for no gain over MapLibre |
| ArcGIS Maps SDK for JS | Esri terms; SDK free, services metered | Yes | Not verified | Ties the app to Esri services |

## Considered options — streets basemap
| Option | Terms | Cost / limits | Account | Attribution |
|---|---|---|---|---|
| **OpenFreeMap (vector, OSM data)** | Commercial use allowed | Free, no view / request limits; max 4 parallel requests; no SLA, donation-funded | No | "© OpenMapTiles, Data from OpenStreetMap" (shown by MapLibre) |
| OSM standard raster tiles | Allowed but "access may be withdrawn at any point"; no prefetch / bulk | Free, best effort | No | OSM attribution |
| Protomaps PMTiles, self-hosted KSA extract | ODbL produced work; open-source tooling | Free; we host the file (size of a KSA extract not yet measured) | No | OSM attribution |
| MapTiler Cloud streets | **Free plan is non-commercial / R&D only**; paid from $30/month | Paid for this use | Yes | © MapTiler + logo |

## Considered options — satellite basemap (the only part with a cost question)
| Option | Commercial / internal use | Free allowance → price | Account / key | Quality for Saudi cities |
|---|---|---|---|---|
| E0. Esri World Imagery through the keyless `server.arcgisonline.com` URL (used by the **prototype only**) | **Not clearly permitted** — Esri's terms reserve other uses to its agreements; no official permission for keyless use | — | No | Good (same imagery as E1) |
| **E1. Esri World Imagery through ArcGIS Location Platform (basemap styles service, API key)** | Esri terms; free-tier commercial conditions **not verified yet** | Free **2,000,000 tiles / month**, then **$0.15 per 1,000 tiles** (or session model: 1,000 sessions free, then $4.00 / 1,000) | Yes (free account + key) | 30–15 cm for > 1,000 metro areas, 0.6–1.2 m elsewhere; Riyadh's class not verified |
| M. Mapbox Satellite | Mapbox terms | 50,000 GL map loads/month free (tiles included), or 750,000 raster tiles free then $0.25 / 1,000 | Yes | Not verified |
| G. Google Map Tiles API (2D satellite) | Google Maps Platform terms; billing account required | 100,000 calls/month free, then $0.60 / 1,000 | Yes + billing | Not verified |
| T. MapTiler satellite | Free plan non-commercial only | From $30/month | Yes | Not verified |
| S2. EOX Sentinel-2 cloudless | 2016 mosaic CC BY 4.0; 2018–2025 **non-commercial** (CC BY-NC-SA) | Free under CC | No | ~10 m pixels — too coarse to see a light pole (zoom 17–19) |
| N. Saudi national source (GEOSA) | No public basemap API or terms found | — | — | Would need direct contact |
| X. No satellite (streets only) | — | 0 | No | Changes the approved design DD-11 (satellite default) |

Expected use under E1: one map session loads roughly a few hundred tiles; 2,000,000 tiles/month ≈ several thousand
map sessions/month, well above what 50 (or 250) internal users generate. Exceeding it costs money, so E1 must be
set up with usage monitoring and an alert (whether a hard spending cap exists is **not verified**).

## Recommendation (first draft, superseded by the team's decision below)
- Library: **MapLibre GL JS** (free, no account, Arabic labels, clustering, team standard).
- Streets and dark streets: **OpenFreeMap** (free, no account, commercial use allowed). The approved "no basemap"
  fallback with retry already covers its no-SLA risk; a self-hosted Protomaps extract is the fallback if it is ever
  unavailable for long.
- Satellite: **E1 — Esri World Imagery via a free ArcGIS Location Platform account and API key**, kept inside the free
  allowance with monitoring. Reason: best imagery for Saudi cities among the options, large free allowance, and it is
  the imagery the BO approved in the design. **Needs BO approval** because it requires an account with an external
  provider and could cost money if usage ever exceeds the free allowance (DEC-19).
- If the BO does not approve E1: **X for now** — streets as the default basemap, satellite hidden — and the decision
  can be revisited later (a new ADR); the code keeps basemaps as configuration so either choice is a setting.
- **E0 (keyless Esri URL) is not used in the product.** The public online prototype uses it for review only; see
  "Consequences".

## Decision (team, 2026-12-13)
- Library **MapLibre GL JS**; streets and dark streets **OpenFreeMap**; "no basemap" fallback with retry.
- Satellite: **E0 — Esri World Imagery tiles from `server.arcgisonline.com`, no account**, satellite as the default
  (DD-11). This is the **team's standard basemap set**, used the same way in its earlier products (`building_fix`,
  `mosque_manage`, `iscope_map`, `dashboard_eastern`).
- Why no BO approval: there is no cost and no subscription (the DEC-19 / NFR-010 trigger).
- **Known risk, kept visible:** Esri's terms do not clearly grant keyless use in a product (research above). Mitigation:
  attribution "Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community" + a link to Esri's terms on the
  map (as in `mosque_manage`); the source is one configuration entry, so moving to the keyed free tier (E1) later
  is a settings change, not a redesign; if Esri ever refuses keyless access, the app falls back to "no basemap" /
  streets automatically (approved fallback).

## Consequences
- Basemaps defined in one configuration file (provider URLs, attribution, API key from an environment variable —
  never committed).
- Attribution stays visible on every map (design-system §5 deviation already records this).
- **Prototype:** keeps the same keyless Esri source (same as the product).
- Before opening any account: re-check the free allowance and the commercial-use conditions of the free tier.

## Sources (fetched 2026-12-13)
MapLibre licence and RTL note: github.com/maplibre/maplibre-gl-js (LICENSE.txt), maplibre.org/maplibre-gl-js/docs/API/functions/setRTLTextPlugin ·
Mapbox: github.com/mapbox/mapbox-gl-js/blob/main/LICENSE.txt, mapbox.com/pricing · Esri: esri.com/en-us/arcgis/products/arcgis-location-platform/services/basemaps-mapping,
location.arcgis.com/pricing, doc.arcgis.com/en/data-appliance/latest/imagery-elevation/world-imagery.htm, community.esri.com (keyless-use question, no official answer) ·
MapTiler: maptiler.com/cloud/terms, maptiler.com/cloud/pricing · Google: developers.google.com/maps/billing-and-pricing/pricing ·
EOX: cloudless.eox.at/documentation/license · OpenFreeMap: openfreemap.org · OSM tiles: operations.osmfoundation.org/policies/tiles ·
Protomaps: docs.protomaps.com/basemaps/downloads · Bing Maps retirement: blogs.bing.com/maps/2025-01 (closed to new customers; not an option).
