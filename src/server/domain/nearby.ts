/**
 * Nearby check geometry (BR-13, ADR-0018, P-14): same category, active assets within 10.0 m. An indexed bounding box
 * first, then the haversine distance. The box is widened with the longitude scale of its own farthest latitude, so it
 * never cuts off a true neighbour at any latitude (the old fixed-scale box did).
 */
export const NEARBY_METRES = 10;
const EARTH_RADIUS_M = 6_371_008.8;
const rad = (deg: number): number => (deg * Math.PI) / 180;

export function haversineMetres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Degrees of latitude / longitude that surely cover `metres` around a point (a small safety margin of 5 %). */
export function boundingBox(lat: number, lng: number, metres = NEARBY_METRES): { minLat: number; maxLat: number; minLng: number; maxLng: number } {
  const dLat = ((metres * 1.05) / EARTH_RADIUS_M) * (180 / Math.PI);
  const farthestLat = Math.min(89.9, Math.abs(lat) + dLat);
  const dLng = dLat / Math.cos(rad(farthestLat));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

/** Distance in metres rounded to 0.1 m, which is what the Admin sees and what the 10.0 m limit is compared with. */
export const roundedMetres = (metres: number): number => Math.round(metres * 10) / 10;
