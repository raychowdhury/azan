import { describe, expect, it } from 'vitest';
import { fromHijri } from '../src/features/hijri/converter.js';
import {
  getRamadanState,
  ODD_NIGHTS,
} from '../src/features/ramadan/dateEngine.js';

// Use a noon timestamp so the day can't slip across a timezone midnight.
function ramadanDay(year, day) {
  const d = fromHijri(year, 9, day);
  d.setHours(12, 0, 0, 0);
  return d;
}

describe('ramadan date engine', () => {
  it('detects a day inside Ramadan and reports the day number', () => {
    const s = getRamadanState(ramadanDay(1447, 15));
    expect(s.isRamadan).toBe(true);
    expect(s.day).toBe(15);
  });

  it('reports non-Ramadan dates as inactive', () => {
    // Shaban (month 8), day 10
    const d = fromHijri(1447, 8, 10);
    d.setHours(12, 0, 0, 0);
    const s = getRamadanState(d);
    expect(s.isRamadan).toBe(false);
    expect(s.day).toBeNull();
    expect(s.isLastTen).toBe(false);
  });

  it('computes month length and days remaining', () => {
    const s = getRamadanState(ramadanDay(1447, 1));
    expect([29, 30]).toContain(s.monthLength);
    expect(s.daysRemaining).toBe(s.monthLength - 1);
  });

  it('flags the last ten nights from day 21', () => {
    expect(getRamadanState(ramadanDay(1447, 20)).isLastTen).toBe(false);
    expect(getRamadanState(ramadanDay(1447, 21)).isLastTen).toBe(true);
    expect(getRamadanState(ramadanDay(1447, 27)).isLastTen).toBe(true);
  });

  it('flags odd nights and the likely Laylat al-Qadr', () => {
    for (const n of ODD_NIGHTS) {
      expect(getRamadanState(ramadanDay(1447, n)).isOddNight).toBe(true);
    }
    expect(getRamadanState(ramadanDay(1447, 22)).isOddNight).toBe(false);
    expect(getRamadanState(ramadanDay(1447, 27)).isLaylatQadrLikely).toBe(true);
    expect(getRamadanState(ramadanDay(1447, 25)).isLaylatQadrLikely).toBe(false);
  });

  it('respects the hijri offset (moon-sighting override)', () => {
    // Same instant, +1 day offset advances the reported Ramadan day.
    const base = ramadanDay(1447, 15);
    const shifted = getRamadanState(base, 1);
    expect(shifted.day).toBe(16);
  });
});
