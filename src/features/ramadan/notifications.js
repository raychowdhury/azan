import { getRamadanState } from './dateEngine.js';

// Ramadan notifications live in their own per-day id band (70-79) so they don't
// collide with prayer notifications (0-55) inside NOTIFICATION_ID_BASE.
export const RAMADAN_ID_OFFSET = 70;
export const DEFAULT_IMSAK_MINUTES = 15;

// Pure: given a day's Fajr/Maghrib/Isha Date objects + that day's Ramadan state,
// return notification descriptors. App layer maps these to localized text + ids.
export function ramadanNotificationsForDay({
  fajr,
  maghrib,
  isha,
  ramadanState,
  imsakMinutes = DEFAULT_IMSAK_MINUTES,
  now = new Date(),
} = {}) {
  if (!ramadanState?.isRamadan) return [];

  const out = [];

  if (fajr && imsakMinutes > 0) {
    const at = new Date(fajr.getTime() - imsakMinutes * 60 * 1000);
    if (at > now) {
      out.push({ kind: 'imsak', idOffset: RAMADAN_ID_OFFSET, at, minutes: imsakMinutes });
    }
  }

  if (maghrib && maghrib > now) {
    out.push({ kind: 'iftar', idOffset: RAMADAN_ID_OFFSET + 1, at: maghrib });
  }

  // Qiyam nudge only on the odd nights of the last ten.
  if (ramadanState.isLastTen && ramadanState.isOddNight && isha && isha > now) {
    out.push({
      kind: 'qiyam',
      idOffset: RAMADAN_ID_OFFSET + 2,
      at: isha,
      night: ramadanState.day,
    });
  }

  return out;
}

// Convenience for callers that have a base date instead of a precomputed state.
export function ramadanStateForDate(date, offsetDays = 0) {
  return getRamadanState(date, offsetDays);
}
