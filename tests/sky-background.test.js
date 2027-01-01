import { describe, it, expect } from 'vitest';
import { skyBackground, getSolarVisual, fixedDawn } from '../src/utils/solar';

// Average channel value as a crude lightness proxy (0..255).
const lum = (hex) => {
  const n = hex.replace('#', '');
  return (parseInt(n.slice(0, 2), 16) + parseInt(n.slice(2, 4), 16) + parseInt(n.slice(4, 6), 16)) / 3;
};

// Phase gradient anchors used across the app (mirror of ANCHORS in solar.js).
const DAY_LIGHT   = ['#DCEFF8', '#E5F6EF'];
const NIGHT_LIGHT = ['#142D43', '#233A56'];
const DAY_DARK    = ['#1B3A4A', '#1E3B33'];
const NIGHT_DARK  = ['#0C1A2A', '#142D43'];

describe('skyBackground (medium glass-ready wash)', () => {
  it('returns a valid hex pair', () => {
    const { bgStart, bgEnd } = skyBackground(DAY_LIGHT[0], DAY_LIGHT[1], 'light');
    expect(bgStart).toMatch(/^#[0-9a-f]{6}$/i);
    expect(bgEnd).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('light mode: day stays bright, night is a present (not flat-dark) mid tone', () => {
    const day = skyBackground(DAY_LIGHT[0], DAY_LIGHT[1], 'light');
    const night = skyBackground(NIGHT_LIGHT[0], NIGHT_LIGHT[1], 'light');
    expect(lum(day.bgStart)).toBeGreaterThan(235);      // day ≈ bright
    expect(lum(night.bgStart)).toBeLessThan(220);       // night clearly tinted (glass has colour to refract)
    expect(lum(night.bgStart)).toBeGreaterThan(150);    // but still a light-mode page, not a dark theme
  });

  it('light mode: day and night differ clearly but not harshly', () => {
    const day = skyBackground(DAY_LIGHT[0], DAY_LIGHT[1], 'light');
    const night = skyBackground(NIGHT_LIGHT[0], NIGHT_LIGHT[1], 'light');
    const d = Math.abs(lum(day.bgStart) - lum(night.bgStart));
    expect(d).toBeGreaterThan(35);
    expect(d).toBeLessThan(110);
  });

  it('dark mode: stays dark at every phase', () => {
    const day = skyBackground(DAY_DARK[0], DAY_DARK[1], 'dark');
    const night = skyBackground(NIGHT_DARK[0], NIGHT_DARK[1], 'dark');
    expect(lum(day.bgStart)).toBeLessThan(90);
    expect(lum(night.bgStart)).toBeLessThan(60);
    expect(day.bgStart).not.toBe(night.bgStart);        // still shifts hue
  });

  it('getSolarVisual / fixedDawn both expose a background wash', () => {
    const v = getSolarVisual({ now: new Date('2027-01-01T12:00:00Z'), coords: { lat: 40.7, lng: -74 }, appearance: 'light' });
    expect(v.source).toBe('computed');
    expect(v.bgStart).toMatch(/^#[0-9a-f]{6}$/i);
    expect(v.bgEnd).toMatch(/^#[0-9a-f]{6}$/i);
    const f = fixedDawn('light');
    expect(f.bgStart).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
