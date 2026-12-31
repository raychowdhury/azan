import { describe, it, expect } from 'vitest';
import { computeLayout, RAIL_MIN_WIDTH } from '../src/utils/foldLayout';

describe('computeLayout', () => {
  it('narrow single-segment → bottom bar, no fold', () => {
    expect(computeLayout({ width: 390, twoSegments: false })).toEqual({ fold: '1', navPlacement: 'bar' });
  });

  it('wide single-segment → rail', () => {
    expect(computeLayout({ width: 900, twoSegments: false })).toEqual({ fold: '1', navPlacement: 'rail' });
  });

  it('two segments always reports a fold and uses the rail even when narrow', () => {
    expect(computeLayout({ width: 500, twoSegments: true })).toEqual({ fold: '2', navPlacement: 'rail' });
  });

  it('switches to the rail exactly at the threshold', () => {
    expect(computeLayout({ width: RAIL_MIN_WIDTH - 1, twoSegments: false }).navPlacement).toBe('bar');
    expect(computeLayout({ width: RAIL_MIN_WIDTH, twoSegments: false }).navPlacement).toBe('rail');
  });
});
