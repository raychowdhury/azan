import { localizeDigits } from './digits';

export const PRAYERS = [
  { key: 'Fajr',    name: 'Fajr',    arabic: 'الفجر',  icon: '🌙', obligatory: true  },
  { key: 'Sunrise', name: 'Sunrise', arabic: 'الشروق', icon: '🌅', obligatory: false },
  { key: 'Dhuhr',   name: 'Dhuhr',   arabic: 'الظهر',  icon: '☀️', obligatory: true  },
  { key: 'Asr',     name: 'Asr',     arabic: 'العصر',  icon: '🌤️', obligatory: true  },
  { key: 'Maghrib', name: 'Maghrib', arabic: 'المغرب', icon: '🌇', obligatory: true  },
  { key: 'Isha',    name: 'Isha',    arabic: 'العشاء', icon: '🌑', obligatory: true  },
];

export const METHODS = [
  { value: '3',  label: 'Muslim World League' },
  { value: '2',  label: 'ISNA (North America)' },
  { value: '1',  label: 'University of Islamic Sciences, Karachi' },
  { value: '4',  label: 'Umm Al-Qura University, Makkah' },
  { value: '5',  label: 'Egyptian General Authority of Survey' },
  { value: '7',  label: 'Institute of Geophysics, Tehran' },
  { value: '8',  label: 'Gulf Region' },
  { value: '9',  label: 'Kuwait' },
  { value: '10', label: 'Qatar' },
  { value: '11', label: 'Majlis Ugama Islam Singapura' },
  { value: '12', label: 'UOIF — France' },
  { value: '13', label: 'DIANET — Turkey' },
  { value: '14', label: 'Spiritual Administration, Russia' },
  { value: '15', label: 'Moonsighting Committee Worldwide' },
];

export function pad(n) {
  return String(n).padStart(2, '0');
}

// Parse an "HH:MM" timing onto a base day. `base` lets callers anchor the time
// to a specific local day/frame (e.g. a city-local "now") so comparisons stay
// consistent for cities in another timezone; defaults to the device's today.
export function parseTime(timeStr, base = new Date()) {
  const clean = timeStr.replace(/\s*\(.*\)/, '');
  const [h, m] = clean.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

export function formatTime(timeStr, use24h = false, lang) {
  // A missing time shows an em dash rather than throwing or inventing a value.
  if (!timeStr) return '—';
  const clean = timeStr.replace(/\s*\(.*\)/, '');
  const [h, m] = clean.split(':').map(Number);
  let out;
  if (use24h) {
    out = `${pad(h)}:${pad(m)}`;
  } else {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    out = `${h12}:${pad(m)} ${ampm}`;
  }
  // Optional display-only digit localization; parsing/comparison always use ASCII.
  return lang ? localizeDigits(out, lang) : out;
}

export function getNextPrayer(timings, now = new Date()) {
  for (const p of PRAYERS) {
    if (!timings[p.key]) continue;
    const pTime = parseTime(timings[p.key], now);
    if (pTime > now) return p.key;
  }
  // After Isha — roll over to tomorrow's Fajr
  return timings.Fajr ? 'Fajr' : null;
}

// Returns a JS Date for the next prayer, accounting for after-Isha rollover.
// `now` is anchored in the same frame as the returned Date.
export function getNextPrayerDate(timings, key = getNextPrayer(timings), now = new Date()) {
  if (!key || !timings[key]) return null;
  const target = parseTime(timings[key], now);
  if (target <= now) target.setDate(target.getDate() + 1);
  return target;
}

export function getActivePrayer(timings, now = new Date()) {
  let active = null;
  for (const p of PRAYERS) {
    if (!timings[p.key]) continue;
    const pTime = parseTime(timings[p.key], now);
    if (pTime <= now) active = p.key;
    else break;
  }
  return active;
}

// Calculate bearing from user coords to Makkah
export function calculateQibla(lat, lon) {
  const makkahLat = 21.4225 * (Math.PI / 180);
  const makkahLon = 39.8262 * (Math.PI / 180);
  const userLat = lat * (Math.PI / 180);
  const userLon = lon * (Math.PI / 180);
  const dLon = makkahLon - userLon;
  const y = Math.sin(dLon) * Math.cos(makkahLat);
  const x =
    Math.cos(userLat) * Math.sin(makkahLat) -
    Math.sin(userLat) * Math.cos(makkahLat) * Math.cos(dLon);
  const bearing = Math.atan2(y, x) * (180 / Math.PI);
  return (bearing + 360) % 360;
}

// Returns progress % and prev/next prayer keys. The window always ends at the
// prayer getNextPrayer() reports; overnight it runs Isha → Fajr, using today's
// times for the neighbouring day (they differ by a minute or two at most).
export function getPrayerProgress(timings, now = new Date()) {
  const times = PRAYERS.filter(p => timings[p.key]).map(p => ({
    key: p.key,
    time: parseTime(timings[p.key], now),
  }));

  if (times.length < 2) return null;
  const shifted = (p, days) => {
    const time = new Date(p.time);
    time.setDate(time.getDate() + days);
    return { ...p, time };
  };
  times.unshift(shifted(times[times.length - 1], -1));
  times.push(shifted(times[1], 1));

  for (let i = 1; i < times.length; i++) {
    if (times[i].time > now) {
      const prev = times[i - 1];
      const next = times[i];
      const total = next.time - prev.time;
      const elapsed = now - prev.time;
      return {
        progress: Math.min(100, Math.max(0, (elapsed / total) * 100)),
        prevKey: prev.key,
        nextKey: next.key,
      };
    }
  }
  return null;
}
