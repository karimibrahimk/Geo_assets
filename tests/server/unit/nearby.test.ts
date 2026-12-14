import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boundingBox, haversineMetres, roundedMetres, NEARBY_METRES } from '../../../src/server/domain/nearby.ts';

// T-19 / ADR-0018 / P-14: 9.9 / 10.0 / 10.1 m x 8 directions x 3 latitudes, from the shared vectors.
const { cases } = JSON.parse(readFileSync('shared/nearby-cases.json', 'utf8')) as {
  cases: { lat: number; lng: number; otherLat: number; otherLng: number; metres: number; bearing: number; within: boolean }[];
};

describe('nearby geometry', () => {
  it('has the 72 shared vectors', () => expect(cases).toHaveLength(72));

  it.each(cases.map((c) => [`${c.metres} m, bearing ${c.bearing}, lat ${c.lat}`, c] as const))('%s', (_name, c) => {
    const box = boundingBox(c.lat, c.lng);
    const inBox = c.otherLat >= box.minLat && c.otherLat <= box.maxLat && c.otherLng >= box.minLng && c.otherLng <= box.maxLng;
    const distance = roundedMetres(haversineMetres(c.lat, c.lng, c.otherLat, c.otherLng));
    // the box never cuts off a true neighbour (the old fixed-scale box did at high latitudes)
    if (c.within) expect(inBox).toBe(true);
    expect(distance <= NEARBY_METRES).toBe(c.within);
  });

  it('distance is symmetric and zero for the same point', () => {
    expect(haversineMetres(24.7, 46, 24.7, 46)).toBe(0);
    expect(haversineMetres(24.7, 46, 24.7001, 46.0001)).toBeCloseTo(haversineMetres(24.7001, 46.0001, 24.7, 46), 9);
  });
});
