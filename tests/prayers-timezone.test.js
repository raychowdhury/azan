import { describe, it, expect } from 'vitest';
import {
  parseTime,
  getNextPrayer,
  getNextPrayerDate,
  getActivePrayer,
  getPrayerProgress,
} from '../src/utils/prayers';

// Representative day (times as returned by Aladhan, "HH:MM")
const TIMINGS = {
  Fajr: '05:41',
  Sunrise: '07:20',
  Dhuhr: '11:52',
  Asr: '14:20',
  Maghrib: '16:38',
  Isha: '18:05',
};

// Build a Date at a given local wall-clock time on a fixed day.
const at = (h, m = 0) => {
  const d = new Date(2026, 11, 31, h, m, 0, 0);
  return d;
};

describe('prayers — injectable now (TIME-02 display correctness)', () => {
  it('parseTime anchors the timing to the provided base day', () => {
    const base = at(14, 0);
    const t = parseTime('16:38', base);
    expect(t.getFullYear()).toBe(2026);
    expect(t.getMonth()).toBe(11);
    expect(t.getDate()).toBe(31);
    expect(t.getHours()).toBe(16);
    expect(t.getMinutes()).toBe(38);
  });

  it('getNextPrayer returns the first timing strictly after now', () => {
    expect(getNextPrayer(TIMINGS, at(14, 0))).toBe('Asr');       // 14:00 → Asr 14:20
    expect(getNextPrayer(TIMINGS, at(5, 0))).toBe('Fajr');       // before dawn → Fajr
    expect(getNextPrayer(TIMINGS, at(12, 0))).toBe('Asr');       // after Dhuhr → Asr
  });

  it('rolls over to Fajr after Isha (late night)', () => {
    expect(getNextPrayer(TIMINGS, at(22, 59))).toBe('Fajr');
  });

  it('getNextPrayerDate rolls to +1 day when the target has passed', () => {
    const now = at(22, 59);
    const target = getNextPrayerDate(TIMINGS, 'Fajr', now);
    expect(target.getHours()).toBe(5);
    expect(target.getMinutes()).toBe(41);
    expect(target.getTime()).toBeGreaterThan(now.getTime());
    // Next calendar day (rolls across month boundary cleanly)
    const dayMs = 24 * 60 * 60 * 1000;
    expect(Math.round((target - now) / dayMs)).toBe(0); // ~7h away, same ~day window
    expect(target - now).toBeLessThan(dayMs);
  });

  it('getActivePrayer returns the most recent passed prayer', () => {
    expect(getActivePrayer(TIMINGS, at(15, 0))).toBe('Asr');   // between Asr & Maghrib
    expect(getActivePrayer(TIMINGS, at(6, 0))).toBe('Fajr');   // after Fajr, before Sunrise
    expect(getActivePrayer(TIMINGS, at(4, 0))).toBe(null);     // before Fajr
  });

  it('getPrayerProgress reports the correct surrounding window', () => {
    const p = getPrayerProgress(TIMINGS, at(15, 29)); // midway-ish Asr→Maghrib
    expect(p.prevKey).toBe('Asr');
    expect(p.nextKey).toBe('Maghrib');
    expect(p.progress).toBeGreaterThan(0);
    expect(p.progress).toBeLessThanOrEqual(100);
  });

  it('before Fajr the window runs from last night\'s Isha to Fajr', () => {
    const p = getPrayerProgress(TIMINGS, at(5, 0));
    expect(p.prevKey).toBe('Isha');
    expect(p.nextKey).toBe('Fajr');
    // 18:05 → 05:41 is 696 min; 655 min have elapsed at 05:00
    expect(p.progress).toBeCloseTo((655 / 696) * 100, 1);
  });

  it('after Isha the window runs from Isha to tomorrow\'s Fajr', () => {
    const p = getPrayerProgress(TIMINGS, at(22, 59));
    expect(p.prevKey).toBe('Isha');
    expect(p.nextKey).toBe('Fajr');
    expect(p.progress).toBeCloseTo((294 / 696) * 100, 1);
  });

  it('the progress window always ends at the prayer being counted down to', () => {
    for (let h = 0; h < 24; h += 1) {
      const now = at(h, 30);
      expect(getPrayerProgress(TIMINGS, now).nextKey).toBe(getNextPrayer(TIMINGS, now));
    }
  });

  it('TIME-02: same timings + different city clock → different next prayer', () => {
    // Device clock reads 14:59 but the viewed city is actually at 22:59.
    const deviceClock = getNextPrayer(TIMINGS, at(14, 59)); // Maghrib (wrong for the city)
    const cityClock = getNextPrayer(TIMINGS, at(22, 59));   // correct: tomorrow's Fajr
    expect(deviceClock).toBe('Maghrib');
    expect(cityClock).toBe('Fajr');
    expect(deviceClock).not.toBe(cityClock);
  });

  it('remaining time is frame-independent (city-frame subtraction)', () => {
    // target and now in the same (city) frame → correct remaining seconds
    const now = at(14, 59);
    const target = getNextPrayerDate(TIMINGS, 'Maghrib', now); // 16:38 same day
    const remainingMin = Math.round((target - now) / 60000);
    expect(remainingMin).toBe(99); // 16:38 - 14:59 = 1h39m
  });

  it('defaults preserve existing behavior when now is omitted', () => {
    expect(() => getNextPrayer(TIMINGS)).not.toThrow();
    expect(typeof getNextPrayer(TIMINGS)).toMatch(/string|object/); // key or null
  });
});
