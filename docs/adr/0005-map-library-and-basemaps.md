# 0005. Map library and basemap sources

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3), **revised 2026-12-14: keyless Esri is not permitted; the keyed free tier needs BO approval** (see Decision)      Date: 2026-12-13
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
| E0. Esri World Imagery through the keyless `server.arcgisonline.com` URL (used by the **prototype only**) | **Not permitted**: an account and a token are required (licence check below) | — | No | Good (same imagery as E1) |
| **E1. Esri World Imagery through ArcGIS Location Platform (basemap styles service, API key)** | Esri terms; free-tier commercial conditions **not verified yet** | Free **2,000,000 tiles / month**, then **$0.15 per 1,000 tiles**, only if pay-as-you-go is turned on (or session model: 1,000 sessions free, then $4.00 / 1,000) | Yes (free account + key; with pay-as-you-go off, the cap is hard and no bill is possible) | 30–15 cm for > 1,000 metro areas, 0.6–1.2 m elsewhere; Riyadh's class not verified |
| M. Mapbox Satellite | Mapbox terms | 50,000 GL map loads/month free (tiles included), or 750,000 raster tiles free then $0.25 / 1,000 | Yes | Not verified |
| G. Google Map Tiles API (2D satellite) | Google Maps Platform terms; billing account required | 100,000 calls/month free, then $0.60 / 1,000 | Yes + billing | Not verified |
| T. MapTiler satellite | Free plan non-commercial only | From $30/month | Yes | Not verified |
| S2. EOX Sentinel-2 cloudless | 2016 mosaic CC BY 4.0; 2018–2025 **non-commercial** (CC BY-NC-SA) | Free under CC | No | ~10 m pixels — too coarse to see a light pole (zoom 17–19) |
| N. Saudi national source (GEOSA) | No public basemap API or terms found | — | — | Would need direct contact |
| X. No satellite (streets only) | — | 0 | No | Changes the approved design DD-11 (satellite default) |

Expected use under E1: one map session loads roughly a few hundred tiles; 2,000,000 tiles/month ≈ several thousand
map sessions/month, well above what 50 (or 250) internal users generate. Exceeding it costs money, so E1 must be
set up with usage monitoring; with pay-as-you-go left off the free tier is a hard cap (verified 2026-12-14).

## Licence check of the keyless Esri source (G3 review 1, DEC-52 item 5; checked 2026-12-14)
The BO said that earlier use, or the absence of an API key, is **not proof of permission**. Esri's own pages say:

| Source | What it says |
|---|---|
| World Imagery item page (ArcGIS Online) | Licence: Esri Master License Agreement / Esri terms of use |
| Esri terms of use summary (Apr 2025) | "If you do not have Esri software, you must purchase an ArcGIS Online subscription". Living Atlas content may not be used commercially without the right licence |
| Esri developer documentation (basemaps FAQ) | "An ArcGIS Location Platform or ArcGIS Online account is required". Requests need an access token |
| Esri product terms (E300) | Value-added applications are allowed under a licensed account. Revenue-generating apps must authenticate |
| ArcGIS Location Platform pricing | Free tier: 2,000,000 basemap tiles / month. Pay-as-you-go is **off by default**, and turning it on needs a payment method. Without it, the service stops at the free limit and **nothing is billed** |

**Conclusion:** keyless use (E0) is not permitted for this product. The team decision of 2026-12-13 is withdrawn (see History).

## Decision (revised 2026-12-14, G3 review 2): needs BO approval
- **Unchanged parts:**
  - map library: **MapLibre GL JS**;
  - streets and dark streets: **OpenFreeMap**;
  - "no basemap" fallback with retry.
- **Satellite: E1.** Esri World Imagery through a free ArcGIS Location Platform account and an API key. Satellite stays the default basemap (DD-11).
  - **Cost control:** stay on the free tier and leave pay-as-you-go **off**. This is a hard cap, so no bill is possible.
  - **Above 2,000,000 tiles a month:** the satellite stops and the map falls back to streets or "no basemap". This fallback is already designed.
  - **Why BO approval is needed:** it means an account with an external provider, even at zero cost (DEC-19, NFR-010).
  - **Who opens the account:** the BO or the team lead, not the AI.
  - **The key is never committed:**
    - It is read from an environment variable or a user secret.
    - It reaches the browser through `GET /api/config`.
    - A basemap key is visible to browsers by design. So in the Esri dashboard it is limited to basemaps only, and to the app's own address.
  - **Attribution on the map:** "Powered by Esri" and "Esri, Vantor, Earthstar Geographics, and the GIS User Community".
  - **Built by:** **T-39**, a new task. T-38 stays Dropped, because IDs are never reused.
- **If the BO does not approve E1: option X.**
  - Streets become the default basemap and satellite is hidden.
  - The approved gallery keeps streets, dark streets and "no basemap".
  - T-39 is marked Dropped, with the BO decision.
- **E0 (keyless) is not used in the product.**
  - The online review prototype (GitHub Pages) still uses the keyless address, for design review only. It is not the product.
  - If the BO asks, it is switched to the keyed source or taken down.

## Consequences
- Basemaps (provider addresses, attribution) are defined in one configuration. The key comes only from configuration and is never in git.
- Attribution stays visible on every map. Design-system §5 already records this deviation.
- Before the account is opened, the free allowance and the terms are checked again on that day.

## History
- **2026-12-13, first draft:** recommended E1 (keyed), with BO approval.
- **2026-12-13, team decision:** E0, keyless, as the team standard. **Withdrawn on 2026-12-14** after the licence check above.

## Sources (fetched 2026-12-13)
MapLibre licence and RTL note: github.com/maplibre/maplibre-gl-js (LICENSE.txt), maplibre.org/maplibre-gl-js/docs/API/functions/setRTLTextPlugin ·
Mapbox: github.com/mapbox/mapbox-gl-js/blob/main/LICENSE.txt, mapbox.com/pricing · Esri: esri.com/en-us/arcgis/products/arcgis-location-platform/services/basemaps-mapping,
location.arcgis.com/pricing, doc.arcgis.com/en/data-appliance/latest/imagery-elevation/world-imagery.htm, community.esri.com (keyless-use question, no official answer) ·
MapTiler: maptiler.com/cloud/terms, maptiler.com/cloud/pricing · Google: developers.google.com/maps/billing-and-pricing/pricing ·
EOX: cloudless.eox.at/documentation/license · OpenFreeMap: openfreemap.org · OSM tiles: operations.osmfoundation.org/policies/tiles ·
Protomaps: docs.protomaps.com/basemaps/downloads · 2026-12-14 licence check: Esri terms-of-use summary (Apr 2025), developers.arcgis.com basemaps FAQ, Esri E300 product terms, location.arcgis.com pricing and pay-as-you-go pages · Bing Maps retirement: blogs.bing.com/maps/2025-01 (closed to new customers; not an option).

## Acceptance note (G3, DEC-55, 2026-12-14)
The BO confirmed the licence findings and **approved E1**: the ArcGIS Location Platform free tier, with the key, attribution and fallback described above. Pay-as-you-go stays **off**, and no paid service is used without prior approval. T-39 is now a core task. The account is opened by the BO / team lead; the key never enters git.
