const BASE = 'https://api.aladhan.com/v1';
const TIMEOUT_MS = 10000;

async function request(url, errMsg) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`${errMsg} (HTTP ${res.status})`);
    const data = await res.json();
    if (data.code !== 200) throw new Error(errMsg);
    return data.data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Network timeout. Check your connection.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchByCity(city, country, method, school = '0') {
  const params = new URLSearchParams({ city, country: country || '', method, school });
  return request(`${BASE}/timingsByCity?${params}`, `City not found: "${city}". Try a different name.`);
}

export async function fetchByCoords(lat, lng, method, school = '0') {
  const params = new URLSearchParams({ latitude: lat, longitude: lng, method, school });
  return request(`${BASE}/timings?${params}`, 'Could not fetch prayer times for your location.');
}

// Which Gregorian month(s) the 7-day view needs. Near the end of the month we
// also pull the next month so the rolling week can cross the boundary instead
// of showing only the remaining days (e.g. a single row on the 31st).
export function weeklyMonths(now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const months = [{ month: now.getMonth() + 1, year: now.getFullYear() }];
  if (now.getDate() + 6 > daysInMonth) {
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    months.push({ month: next.getMonth() + 1, year: next.getFullYear() });
  }
  return months;
}

// The 7 days starting at `now`, matched on the full date. Pass the city-local
// "now": near midnight the city can be a day ahead of or behind the device.
export function weekFrom(days, now = new Date()) {
  if (!Array.isArray(days)) return [];
  const pad = (n) => String(n).padStart(2, '0');
  const key = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
  const start = Math.max(0, days.findIndex((d) => d.date.gregorian.date === key));
  return days.slice(start, start + 7);
}

async function fetchCalendar(endpoint, baseParams, errMsg, now) {
  const days = [];
  for (const { month, year } of weeklyMonths(now)) {
    const params = new URLSearchParams({ ...baseParams, month, year });
    try {
      const data = await request(`${endpoint}?${params}`, errMsg);
      if (Array.isArray(data)) days.push(...data);
    } catch (e) {
      // The current month must load; a missing next month just trims the tail.
      if (!days.length) throw e;
    }
  }
  return days;
}

export async function fetchWeeklyByCity(city, country, method, school = '0', now = new Date()) {
  return fetchCalendar(`${BASE}/calendarByCity`, { city, country: country || '', method, school }, 'Could not fetch weekly prayer times.', now);
}

export async function fetchWeeklyByCoords(lat, lng, method, school = '0', now = new Date()) {
  return fetchCalendar(`${BASE}/calendar`, { latitude: lat, longitude: lng, method, school }, 'Could not fetch weekly prayer times.', now);
}

// Nominatim (OpenStreetMap) city autocomplete. Free, no API key.
// Rate-limited to ~1 req/sec — caller should debounce.
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

export async function searchCities(query, signal) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({
    q,
    format: 'json',
    addressdetails: '1',
    'accept-language': 'en',
    limit: '6',
    featuretype: 'city',
  });
  try {
    const res = await fetch(`${NOMINATIM}?${params}`, {
      signal,
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json
      .map((row) => {
        const a = row.address || {};
        const city = a.city || a.town || a.village || a.municipality || a.hamlet || row.name;
        const region = a.state || a.region || a.county;
        const country = a.country;
        if (!city || !country) return null;
        return {
          city,
          region,
          country,
          countryCode: a.country_code ? String(a.country_code).toUpperCase() : '',
          lat: Number(row.lat),
          lng: Number(row.lon),
          displayName: row.display_name,
        };
      })
      .filter(Boolean);
  } catch (e) {
    if (e.name === 'AbortError') return [];
    return [];
  }
}
