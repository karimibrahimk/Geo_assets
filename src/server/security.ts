/**
 * Security headers (T-32, NFR-003, NFR-004, ADR-0007). One policy for every response. The map needs its own tile and
 * style hosts (OpenFreeMap, and Esri when a key is configured: ADR-0005), blob workers and inline styles (MapLibre, React
 * style attributes); scripts come from our own origin only.
 */
const MAP_HOSTS = ['https://tiles.openfreemap.org', 'https://basemapstyles-api.arcgis.com', 'https://*.arcgis.com', 'https://*.arcgisonline.com'];

export function contentSecurityPolicy(): string {
  const hosts = MAP_HOSTS.join(' ');
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${hosts}`,
    `connect-src 'self' ${hosts}`,
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': contentSecurityPolicy(),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()',
};
