import { describe, it, expect } from 'vitest';
import { localizeDigits, hasDigitMap } from '../src/utils/digits';
import { formatTime } from '../src/utils/prayers';

describe('localizeDigits', () => {
  it('maps ASCII digits to Bangla for bn', () => {
    expect(localizeDigits('0123456789', 'bn')).toBe('০১২৩৪৫৬৭৮৯');
  });

  it('leaves non-digit characters untouched (colon, percent, degree, sign)', () => {
    expect(localizeDigits('05:12 AM', 'bn')).toBe('০৫:১২ AM');
    expect(localizeDigits('243°', 'bn')).toBe('২৪৩°');
    expect(localizeDigits('-30 to +30', 'bn')).toBe('-৩০ to +৩০');
    expect(localizeDigits('2.5%', 'bn')).toBe('২.৫%');
  });

  it('returns the input unchanged for locales without a map (en, ar)', () => {
    expect(localizeDigits('05:12', 'en')).toBe('05:12');
    expect(localizeDigits('05:12', 'ar')).toBe('05:12');
  });

  it('coerces numbers to strings', () => {
    expect(localizeDigits(2026, 'bn')).toBe('২০২৬');
    expect(localizeDigits(7, 'en')).toBe('7');
  });

  it('passes through null / undefined without throwing', () => {
    expect(localizeDigits(null, 'bn')).toBe(null);
    expect(localizeDigits(undefined, 'bn')).toBe(undefined);
  });

  it('reports which locales have a digit map', () => {
    expect(hasDigitMap('bn')).toBe(true);
    expect(hasDigitMap('en')).toBe(false);
    expect(hasDigitMap('ar')).toBe(false);
  });
});

describe('formatTime with lang', () => {
  it('keeps ASCII when no lang is passed (unchanged behavior)', () => {
    expect(formatTime('05:12', false)).toBe('5:12 AM');
    expect(formatTime('17:03', true)).toBe('17:03');
  });

  it('localizes digits for bn but leaves the clock structure intact', () => {
    expect(formatTime('05:12', true, 'bn')).toBe('০৫:১২');
    expect(formatTime('17:03', false, 'bn')).toBe('৫:০৩ PM');
  });

  it('does not alter en/ar output', () => {
    expect(formatTime('05:12', true, 'en')).toBe('05:12');
    expect(formatTime('05:12', true, 'ar')).toBe('05:12');
  });
});
