import { readFileSync } from 'node:fs';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';

/**
 * "Inside KSA" check (ADR-0006, BR-11): point in the geoBoundaries SAU ADM0 polygon as published.
 * A point on the border line counts as inside. The polygon follows the coastline (no territorial waters).
 */
export interface KsaBorder {
  contains(lat: number, lng: number): boolean;
}

export function loadKsaBorder(path: string): KsaBorder {
  const collection = JSON.parse(readFileSync(path, 'utf8')) as FeatureCollection<Polygon | MultiPolygon>;
  const areas = collection.features.map((f) => f.geometry);
  if (areas.length === 0) {
    throw new Error(`Border file has no polygon: ${path}`);
  }

  // A bounding box first: most "outside" points are rejected without walking the coastline.
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const area of areas) {
    const rings = area.type === 'Polygon' ? area.coordinates : area.coordinates.flat();
    for (const ring of rings) {
      for (const [lng, lat] of ring) {
        if (lat === undefined || lng === undefined) continue;
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
      }
    }
  }

  return {
    contains(lat, lng) {
      if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) return false;
      return areas.some((area) => booleanPointInPolygon([lng, lat], area));
    },
  };
}
