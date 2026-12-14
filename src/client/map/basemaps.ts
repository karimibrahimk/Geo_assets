import type { StyleSpecification } from 'maplibre-gl';

/** Basemap list from `GET /api/config` (ADR-0005). Satellite appears only when the server has an Esri key (T-39). */
export type BasemapId = 'satellite' | 'streets' | 'dark' | 'none';

export interface BasemapConfig {
  basemaps: { id: BasemapId; style: string | null }[];
  default: BasemapId;
  esriKey?: string;
}

export const BASEMAP_KEY = 'ga-basemap';

/** The map style for a basemap. "No basemap" is a plain background (the fallback when tiles cannot load). */
export function styleFor(config: BasemapConfig, id: BasemapId, background: string): string | StyleSpecification {
  const entry = config.basemaps.find((b) => b.id === id);
  if (!entry || entry.style === null) {
    return { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': background } }] };
  }
  if (id === 'satellite' && config.esriKey) return `${entry.style}?token=${encodeURIComponent(config.esriKey)}`;
  return entry.style;
}

/** The remembered choice if the server still offers it; otherwise the server default. */
export function pickBasemap(config: BasemapConfig, remembered: string | null): BasemapId {
  return config.basemaps.some((b) => b.id === remembered) ? (remembered as BasemapId) : config.default;
}

/** Kingdom bounds for the home view [[west, south], [east, north]]. */
export const KSA_BOUNDS: [[number, number], [number, number]] = [
  [34.5, 16.3],
  [55.7, 32.2],
];
