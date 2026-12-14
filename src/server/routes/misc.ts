import type { FastifyInstance } from 'fastify';
import type { Config } from '../config.ts';
import type { Db } from '../db/database.ts';
import { dashboard } from '../domain/dashboard.ts';

/**
 * `GET /api/config` (anyone): the basemap list (ADR-0005). Streets and dark streets always; satellite only when a key
 * is configured, and then the default. The key is visible to browsers by design (limited to basemaps in the provider's dashboard).
 * `GET /api/dashboard` (signed in): counts of active assets (F-05).
 */
export interface BasemapConfig {
  id: 'satellite' | 'streets' | 'dark' | 'none';
  /** MapLibre style address; null for "no basemap". */
  style: string | null;
}

export function basemaps(config: Pick<Config, 'esriApiKey'>): { basemaps: BasemapConfig[]; default: BasemapConfig['id']; esriKey?: string } {
  const list: BasemapConfig[] = [
    { id: 'streets', style: 'https://tiles.openfreemap.org/styles/liberty' },
    { id: 'dark', style: 'https://tiles.openfreemap.org/styles/dark' },
    { id: 'none', style: null },
  ];
  if (config.esriApiKey) {
    list.unshift({ id: 'satellite', style: 'https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery' });
    return { basemaps: list, default: 'satellite', esriKey: config.esriApiKey };
  }
  return { basemaps: list, default: 'streets' };
}

export function miscRoutes(api: FastifyInstance, { db, config }: { db: Db; config: Config }): void {
  api.get('/config', { config: { access: 'public' } }, async () => basemaps(config));
  api.get('/dashboard', { config: { access: 'user' } }, async () => dashboard(db));
}
