import { describe, it, expect } from 'vitest';
import { weeklyMonths } from '../src/utils/api';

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
