const STORAGE_KEY = 'ramadanLog';

export const FAST_STATUS = { FASTED: 'fasted', MISSED: 'missed' };
export const MISS_REASONS = ['sick', 'travel', 'other'];

// Log shape: { [hijriYear]: { [day]: DayEntry } }
// DayEntry: { fast?: 'fasted'|'missed', reason?: string, madeUp?: boolean,
//             taraweeh?: boolean, tahajjud?: boolean }

export function emptyLog() {
  return {};
}

function cloneYear(log, year) {
  return { ...(log[year] || {}) };
}

function setDay(log, year, day, patch) {
  const yearLog = cloneYear(log, year);
  const prev = yearLog[day] || {};
  const next = { ...prev, ...patch };
  // Drop empty entries so the log stays compact.
  const meaningful = Object.values(next).some(
    (v) => v !== undefined && v !== false && v !== null,
  );
  if (meaningful) yearLog[day] = next;
  else delete yearLog[day];
  return { ...log, [year]: yearLog };
}

export function markFast(log, year, day, status, reason) {
  if (status !== FAST_STATUS.FASTED && status !== FAST_STATUS.MISSED) return log;
  const patch = { fast: status };
  if (status === FAST_STATUS.MISSED) {
    patch.reason = MISS_REASONS.includes(reason) ? reason : 'other';
    patch.madeUp = getDay(log, year, day).madeUp || false;
  } else {
    patch.reason = undefined;
    patch.madeUp = undefined;
  }
  return setDay(log, year, day, patch);
}

export function clearFast(log, year, day) {
  return setDay(log, year, day, { fast: undefined, reason: undefined, madeUp: undefined });
}

export function setMadeUp(log, year, day, madeUp) {
  const entry = getDay(log, year, day);
  if (entry.fast !== FAST_STATUS.MISSED) return log;
  return setDay(log, year, day, { madeUp: !!madeUp });
}

export function toggleTaraweeh(log, year, day) {
  return setDay(log, year, day, { taraweeh: !getDay(log, year, day).taraweeh });
}

export function toggleTahajjud(log, year, day) {
  return setDay(log, year, day, { tahajjud: !getDay(log, year, day).tahajjud });
}

export function getDay(log, year, day) {
  return (log[year] && log[year][day]) || {};
}

export function fastedCount(log, year) {
  const yearLog = log[year] || {};
  return Object.values(yearLog).filter((d) => d.fast === FAST_STATUS.FASTED).length;
}

// Missed fasts not yet made up — the qada ledger.
export function qadaLedger(log, year) {
  const yearLog = log[year] || {};
  return Object.entries(yearLog)
    .filter(([, d]) => d.fast === FAST_STATUS.MISSED && !d.madeUp)
    .map(([day, d]) => ({ day: Number(day), reason: d.reason || 'other' }))
    .sort((a, b) => a.day - b.day);
}

export function qadaCount(log, year) {
  return qadaLedger(log, year).length;
}

export function taraweehCount(log, year) {
  const yearLog = log[year] || {};
  return Object.values(yearLog).filter((d) => d.taraweeh).length;
}

export function tahajjudCount(log, year) {
  const yearLog = log[year] || {};
  return Object.values(yearLog).filter((d) => d.tahajjud).length;
}

// --- persistence (thin localStorage wrapper) ---

export function loadLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyLog();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : emptyLog();
  } catch {
    return emptyLog();
  }
}

export function saveLog(log) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  } catch {}
}
