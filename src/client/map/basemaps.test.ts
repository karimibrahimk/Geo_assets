import { describe, expect, it } from 'vitest';
import { pickBasemap, styleFor, type BasemapConfig } from './basemaps.ts';

// T-13 / ADR-0005: with no key the satellite option is absent and streets is the default.
const noKey: BasemapConfig = { basemaps: [{ id: 'streets', style: 'https://s/liberty' }, { id: 'dark', style: 'https://s/dark' }, { id: 'none', style: null }], default: 'streets' };
const keyed: BasemapConfig = { basemaps: [{ id: 'satellite', style: 'https://s/imagery' }, ...noKey.basemaps], default: 'satellite', esriKey: 'k e/y' };

describe('basemaps', () => {
  it('no key: a remembered satellite choice falls back to streets', () => expect(pickBasemap(noKey, 'satellite')).toBe('streets'));
  it('keeps a remembered choice the server offers', () => {
    expect(pickBasemap(noKey, 'dark')).toBe('dark');
    expect(pickBasemap(keyed, 'satellite')).toBe('satellite');
  });
  it('nothing remembered → the server default', () => {
    expect(pickBasemap(keyed, null)).toBe('satellite');
    expect(pickBasemap(noKey, null)).toBe('streets');
  });
  it('the satellite style carries the key; streets do not; "none" is a plain background', () => {
    expect(styleFor(keyed, 'satellite', '#eee')).toBe('https://s/imagery?token=k%20e%2Fy');
    expect(styleFor(keyed, 'streets', '#eee')).toBe('https://s/liberty');
    expect(styleFor(keyed, 'none', '#eee')).toMatchObject({ version: 8, layers: [{ type: 'background', paint: { 'background-color': '#eee' } }] });
  });
});
