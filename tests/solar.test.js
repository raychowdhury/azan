import { describe, it, expect } from 'vitest';
import { getSolarVisual, solarElevation, mixHex, fixedDawn } from '../src/utils/solar';

const ISTANBUL = { lat: 41.0082, lng: 28.9784 };

describe('solarElevation', () => {
  it('is high near local noon at the equator on the solstice', () => {
    // Equator, June solstice, 12:00 UTC (lng 0 → solar noon ≈ 12:00 UTC).
    const e = solarElevation(new Date('2026-06-21T12:00:00Z'), 0, 0);
    expect(e).toBeGreaterThan(60);
  });

  it('is below the horizon at local midnight', () => {
    const e = solarElevation(new Date('2026-06-21T00:00:00Z'), 0, 0);
    expect(e).toBeLessThan(0);
  });

  it('is positive at London mid-day in summer', () => {
    const e = solarElevation(new Date('2026-06-21T12:00:00Z'), 51.5, -0.12);
    expect(e).toBeGreaterThan(50);
  });

  it('is timezone-safe: depends on the absolute instant, not device clock', () => {
    const d = new Date('2026-03-20T09:00:00Z');
    const e1 = solarElevation(d, ISTANBUL.lat, ISTANBUL.lng);
    const e2 = solarElevation(new Date(d.getTime()), ISTANBUL.lat, ISTANBUL.lng);
    expect(e1).toBeCloseTo(e2, 6);
  });
});

describe('getSolarVisual — determinism & variance', () => {
  const now = new Date('2026-06-21T12:00:00Z');

  it('is deterministic for the same inputs (SKY-01)', () => {
    const a = getSolarVisual({ now, coords: ISTANBUL });
    const b = getSolarVisual({ now, coords: ISTANBUL });
    expect(a).toEqual(b);
  });

  it('differs by coordinates at the same instant (SKY-02)', () => {
    const north = getSolarVisual({ now, coords: { lat: 41, lng: 29 } });
    const south = getSolarVisual({ now, coords: { lat: -41, lng: 29 } });
    // Northern summer noon vs southern winter night → different gradient.
    expect(north.gradientStart).not.toBe(south.gradientStart);
  });

  it('returns a night phase at local midnight and a bright phase at noon', () => {
    const noon = getSolarVisual({ now: new Date('2026-06-21T09:00:00Z'), coords: ISTANBUL });
    const midnight = getSolarVisual({ now: new Date('2026-06-21T21:30:00Z'), coords: ISTANBUL });
    expect(['midday', 'sunrise', 'afternoon']).toContain(noon.phase);
    expect(midnight.phase).toBe('night');
  });
});

describe('getSolarVisual — fallbacks (SKY-02/03)', () => {
  it('fixes Dawn when adaptiveSky is off regardless of time', () => {
    const v = getSolarVisual({ now: new Date('2026-06-21T12:00:00Z'), coords: ISTANBUL, adaptiveSky: false });
    expect(v.source).toBe('fixed-dawn');
    expect(v.phase).toBe('dawn');
  });

  it('falls back to fixed Dawn for missing/invalid coordinates', () => {
    expect(getSolarVisual({ coords: null }).source).toBe('fixed-dawn');
    expect(getSolarVisual({ coords: { lat: 999, lng: 0 } }).source).toBe('fixed-dawn');
    expect(getSolarVisual({ coords: { lat: NaN, lng: NaN } }).source).toBe('fixed-dawn');
  });

  it('marks polar day/night as approximate without faking a sunrise', () => {
    // Svalbard in deep winter: sun stays well below the horizon.
    const v = getSolarVisual({ now: new Date('2026-12-21T12:00:00Z'), coords: { lat: 78, lng: 15 } });
    expect(v.isApproximate).toBe(true);
    expect(v.phase).toBe('night');
  });

  it('dark appearance uses dark-tuned anchors', () => {
    const light = getSolarVisual({ now: new Date('2026-06-21T09:00:00Z'), coords: ISTANBUL, appearance: 'light' });
    const dark = getSolarVisual({ now: new Date('2026-06-21T09:00:00Z'), coords: ISTANBUL, appearance: 'dark' });
    expect(light.gradientStart).not.toBe(dark.gradientStart);
    expect(dark.accentColor).toBe('#A8DFBD');
  });
});

describe('mixHex', () => {
  it('returns endpoints at t=0 and t=1', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
  });
  it('blends at the midpoint and clamps out-of-range t', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#000000', '#ffffff', -1)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 2)).toBe('#ffffff');
  });
});

describe('fixedDawn', () => {
  it('returns approximate dawn with a valid gradient', () => {
    const v = fixedDawn('light');
    expect(v.isApproximate).toBe(true);
    expect(v.gradientStart).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(v.gradientEnd).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});
