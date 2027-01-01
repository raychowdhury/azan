import { describe, it, expect } from 'vitest';
import { weeklyMonths, weekFrom } from '../src/utils/api';

describe('weeklyMonths — rolling 7-day window across month boundaries', () => {
  it('mid-month needs only the current month', () => {
    expect(weeklyMonths(new Date(2026, 0, 15))).toEqual([{ month: 1, year: 2026 }]);
  });

  it('includes exactly 7 days without spilling (25th of a 31-day month)', () => {
    // 25..31 inclusive = 7 days, so no next month needed
    expect(weeklyMonths(new Date(2026, 0, 25))).toEqual([{ month: 1, year: 2026 }]);
  });

  it('pulls the next month when the week spills over (26th)', () => {
    expect(weeklyMonths(new Date(2026, 0, 26))).toEqual([
      { month: 1, year: 2026 },
      { month: 2, year: 2026 },
    ]);
  });

  it('rolls across the year boundary (Dec 31)', () => {
    expect(weeklyMonths(new Date(2026, 11, 31))).toEqual([
      { month: 12, year: 2026 },
      { month: 1, year: 2027 },
    ]);
  });

  it('respects short months (Feb 23, non-leap year)', () => {
    expect(weeklyMonths(new Date(2026, 1, 23))).toEqual([
      { month: 2, year: 2026 },
      { month: 3, year: 2026 },
    ]);
  });
});

describe('weekFrom — the week starts on the given day, not the device day', () => {
  const day = (y, m, d) => ({
    date: { gregorian: { day: String(d).padStart(2, '0'), date: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}` } },
  });
  const month = (y, m, n) => Array.from({ length: n }, (_, i) => day(y, m, i + 1));
  const days = [...month(2026, 12, 31), ...month(2027, 1, 31)];
  const dates = (w) => w.map((d) => d.date.gregorian.date);

  it('starts on 1 Jan for a city already in the new year', () => {
    const w = dates(weekFrom(days, new Date(2027, 0, 1, 5)));
    expect(w[0]).toBe('01-01-2027');
    expect(w).toHaveLength(7);
  });

  it('starts on 31 Dec for a city still in the old year', () => {
    const w = dates(weekFrom(days, new Date(2026, 11, 31, 23)));
    expect(w[0]).toBe('31-12-2026');
    expect(w[6]).toBe('06-01-2027');
  });

  it('handles missing data', () => {
    expect(weekFrom(null, new Date())).toEqual([]);
  });
});
