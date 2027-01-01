// Pure solar-visual model for the Dawn countdown card.
//
// Astronomy is kept entirely separate from prayer scheduling (DESIGN_SPEC §5):
// the sun position here drives ONLY the card's color + marker. Changing madhab
// or a manual prayer offset must never move the sun, because this module never
// reads prayer times — only coordinates and an absolute instant.
//
// Deterministic and network-free: given the same { now, coords } it always
// returns the same visual. Timezone-safe because solar position is derived from
// the absolute UTC instant plus longitude, not the device/local clock.

const RAD = Math.PI / 180;

// ── Palette anchors (DESIGN_SPEC §5). Light = approved board; dark = companion.
// Each anchor: gradient [start,end], foreground text, progress track tint.
const ANCHORS = {
  light: {
    night:     { grad: ['#142D43', '#233A56'], text: '#F4F7F5', track: 'rgba(244,247,245,0.22)' },
    dawn:      { grad: ['#E4EAF9', '#FCE7EF'], text: '#17352A', track: 'rgba(23,53,42,0.14)' },
    sunrise:   { grad: ['#FFEBDD', '#FFF4E1'], text: '#17352A', track: 'rgba(23,53,42,0.14)' },
    midday:    { grad: ['#DCEFF8', '#E5F6EF'], text: '#17352A', track: 'rgba(23,53,42,0.14)' },
    afternoon: { grad: ['#E8F3DB', '#FFF3D9'], text: '#17352A', track: 'rgba(23,53,42,0.14)' },
    sunset:    { grad: ['#FCE1D2', '#F6D8DF'], text: '#17352A', track: 'rgba(23,53,42,0.14)' },
  },
  dark: {
    night:     { grad: ['#0C1A2A', '#142D43'], text: '#F4F7F5', track: 'rgba(244,247,245,0.20)' },
    dawn:      { grad: ['#263249', '#3C2D43'], text: '#F4F7F5', track: 'rgba(244,247,245,0.18)' },
    sunrise:   { grad: ['#3A2A22', '#4A3526'], text: '#F4F7F5', track: 'rgba(244,247,245,0.18)' },
    midday:    { grad: ['#1B3A4A', '#1E3B33'], text: '#F4F7F5', track: 'rgba(244,247,245,0.18)' },
    afternoon: { grad: ['#2A3A24', '#3A3420'], text: '#F4F7F5', track: 'rgba(244,247,245,0.18)' },
    sunset:    { grad: ['#3A2420', '#3A2430'], text: '#F4F7F5', track: 'rgba(244,247,245,0.18)' },
  },
};

const ACCENT = { light: '#2C7955', dark: '#A8DFBD' };

// ── Page-background wash: a MEDIUM time-of-day tint behind the content. It is
// blended toward the theme's base canvas enough to stay tasteful, but kept
// present enough that the Liquid-Glass panels layered on top have real colour to
// refract and frost. Content sits on translucent glass surfaces, so the wash
// reads as the coloured depth *through* the glass rather than a flat fill.
const BG_BASE   = { light: '#FFFFFF', dark: '#101D27' };
const BG_SOFTEN = { light: 0.66, dark: 0.38 }; // fraction blended toward the base
export function skyBackground(gradStart, gradEnd, mode) {
  const base = BG_BASE[mode];
  const k = BG_SOFTEN[mode];
  return { bgStart: mixHex(gradStart, base, k), bgEnd: mixHex(gradEnd, base, k) };
}

// Fixed Dawn fallback (adaptive off, or missing/invalid solar data).
export function fixedDawn(appearance = 'light') {
  const mode = appearance === 'dark' ? 'dark' : 'light';
  const a = ANCHORS[mode].dawn;
  const { bgStart, bgEnd } = skyBackground(a.grad[0], a.grad[1], mode);
  return {
    phase: 'dawn',
    gradientStart: a.grad[0],
    gradientEnd: a.grad[1],
    bgStart,
    bgEnd,
    textColor: a.text,
    accentColor: ACCENT[mode],
    trackColor: a.track,
    pathProgress: 0.18,
    markerX: 0.18,
    markerY: 0.32,
    markerKind: 'sun',
    isApproximate: true,
    source: 'fixed-dawn',
  };
}

// ── Hex interpolation in linear-ish sRGB (good enough for gradient blends).
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function mixHex(a, b, t) {
  const f = Math.max(0, Math.min(1, t));
  const ra = hexToRgb(a), rb = hexToRgb(b);
  return rgbToHex([ra[0] + (rb[0] - ra[0]) * f, ra[1] + (rb[1] - ra[1]) * f, ra[2] + (rb[2] - ra[2]) * f]);
}

// ── Julian day from an absolute instant.
function toJulian(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

// ── Solar declination + equation of time from an instant (low-precision NOAA).
function sunParams(date) {
  const n = toJulian(date) - 2451545.0;
  const L = (280.460 + 0.9856474 * n) % 360;          // mean longitude (deg)
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;  // mean anomaly (rad)
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD; // ecliptic long
  const epsilon = (23.439 - 0.0000004 * n) * RAD;      // obliquity
  const decl = Math.asin(Math.sin(epsilon) * Math.sin(lambda)) / RAD; // declination (deg)
  // Right ascension (deg, same quadrant as lambda) → equation of time (minutes).
  let ra = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda)) / RAD;
  ra = ((ra % 360) + 360) % 360;
  const Lnorm = ((L % 360) + 360) % 360;
  let d = Lnorm - ra;                                   // deg; wrap to [-180,180]
  d = ((d + 180) % 360 + 360) % 360 - 180;
  const eqTime = 4 * d;                                 // minutes (~[-17,17])
  return { decl, eqTime };
}

// Solar elevation (deg) at an absolute instant for a location.
export function solarElevation(date, lat, lng) {
  const { decl, eqTime } = sunParams(date);
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const tst = (utcMin + eqTime + 4 * lng + 1440) % 1440; // true solar time (min)
  const H = (tst / 4) - 180;                              // hour angle (deg)
  const sinElev = Math.sin(lat * RAD) * Math.sin(decl * RAD)
    + Math.cos(lat * RAD) * Math.cos(decl * RAD) * Math.cos(H * RAD);
  return Math.asin(Math.max(-1, Math.min(1, sinElev))) / RAD;
}

// Noon elevation (max for the day) — used to normalise daytime blends.
function noonElevation(date, lat) {
  const { decl } = sunParams(date);
  return 90 - Math.abs(lat - decl);
}

// Map elevation + trend to a blend of two adjacent anchors.
function blendFor(elev, rising, maxElev) {
  const hi = Math.max(4, maxElev); // avoid divide-by-zero at high latitudes
  if (elev <= -12) return ['night', 'night', 0];
  if (rising) {
    if (elev <= -4) return ['night', 'dawn', (elev + 12) / 8];
    if (elev <= 2) return ['dawn', 'sunrise', (elev + 4) / 6];
    return ['sunrise', 'midday', Math.min(1, (elev - 2) / (hi - 2))];
  }
  // descending
  if (elev >= 2) return ['midday', 'afternoon', Math.min(1, 1 - (elev - 2) / (hi - 2))];
  if (elev >= -4) return ['afternoon', 'sunset', (2 - elev) / 6];
  return ['sunset', 'night', (-4 - elev) / 8];
}

function labelFor(a, b, t) {
  return t < 0.5 ? a : b;
}

/**
 * getSolarVisual — the card's complete visual state for an instant/location.
 * @param {{ now?: Date, coords?: {lat:number,lng:number}|null, appearance?: 'light'|'dark', adaptiveSky?: boolean }} opts
 */
export function getSolarVisual({ now = new Date(), coords = null, appearance = 'light', adaptiveSky = true } = {}) {
  const mode = appearance === 'dark' ? 'dark' : 'light';

  if (!adaptiveSky) return fixedDawn(mode);

  const lat = Number(coords?.lat);
  const lng = Number(coords?.lng);
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!validCoords || !(now instanceof Date) || Number.isNaN(now.getTime())) {
    return fixedDawn(mode);
  }

  const elev = solarElevation(now, lat, lng);
  const later = new Date(now.getTime() + 10 * 60000);
  const rising = solarElevation(later, lat, lng) > elev;
  const maxElev = noonElevation(now, lat);

  // Polar day/night: sun never crosses the horizon region → approximate but keep
  // a sensible phase (deep night or bright midday) rather than faking a sunrise.
  const isApproximate = maxElev <= 0 || maxElev - Math.abs(elev) < 0;

  const [aKey, bKey, t] = blendFor(elev, rising, maxElev);
  const A = ANCHORS[mode][aKey], B = ANCHORS[mode][bKey];

  // Marker geometry (schematic arc): x = chronological progress, y = elevation.
  const markerY = Math.max(0, Math.min(1, (elev + 6) / (Math.max(6, maxElev) + 6)));
  const dayFrac = Math.max(0, Math.min(1, (elev - (-12)) / (Math.max(1, maxElev) - (-12))));
  const markerX = rising ? dayFrac * 0.5 : 1 - dayFrac * 0.5;
  const markerKind = elev > -0.833 ? 'sun' : 'moon';

  const gradientStart = mixHex(A.grad[0], B.grad[0], t);
  const gradientEnd = mixHex(A.grad[1], B.grad[1], t);
  const { bgStart, bgEnd } = skyBackground(gradientStart, gradientEnd, mode);

  return {
    phase: labelFor(aKey, bKey, t),
    gradientStart,
    gradientEnd,
    bgStart,
    bgEnd,
    textColor: mixHex(A.text, B.text, t),
    accentColor: ACCENT[mode],
    trackColor: t < 0.5 ? A.track : B.track,
    pathProgress: markerX,
    markerX,
    markerY,
    markerKind,
    isApproximate,
    source: 'computed',
  };
}
