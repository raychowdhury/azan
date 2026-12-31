import { describe, expect, it } from 'vitest';
import {
  ramadanNotificationsForDay,
  RAMADAN_ID_OFFSET,
} from '../src/features/ramadan/notifications.js';

function at(h, m = 0) {
  const d = new Date('2027-02-20T00:00:00');
  d.setHours(h, m, 0, 0);
  return d;
}

const RAMADAN = { isRamadan: true, day: 5, isLastTen: false, isOddNight: false };
const ODD_LAST_TEN = { isRamadan: true, day: 27, isLastTen: true, isOddNight: true };
const NOW = at(3); // 3am

describe('ramadan notifications builder', () => {
  it('produces nothing outside Ramadan', () => {
    const out = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18), isha: at(20),
      ramadanState: { isRamadan: false }, now: NOW,
    });
    expect(out).toEqual([]);
  });

  it('schedules imsak (pre-Fajr) and iftar (Maghrib)', () => {
    const out = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18), isha: at(20),
      ramadanState: RAMADAN, imsakMinutes: 15, now: NOW,
    });
    const kinds = out.map((n) => n.kind);
    expect(kinds).toContain('imsak');
    expect(kinds).toContain('iftar');
    const imsak = out.find((n) => n.kind === 'imsak');
    expect(imsak.at.getHours()).toBe(4);
    expect(imsak.at.getMinutes()).toBe(45);
    expect(imsak.idOffset).toBe(RAMADAN_ID_OFFSET);
  });

  it('skips past-due notifications', () => {
    // now = 19:00, after both imsak and maghrib
    const out = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18), isha: at(20),
      ramadanState: RAMADAN, now: at(19),
    });
    expect(out.map((n) => n.kind)).not.toContain('imsak');
    expect(out.map((n) => n.kind)).not.toContain('iftar');
  });

  it('adds a qiyam nudge only on odd nights of the last ten', () => {
    const odd = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18), isha: at(20),
      ramadanState: ODD_LAST_TEN, now: NOW,
    });
    expect(odd.map((n) => n.kind)).toContain('qiyam');

    const normal = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18), isha: at(20),
      ramadanState: RAMADAN, now: NOW,
    });
    expect(normal.map((n) => n.kind)).not.toContain('qiyam');
  });

  it('honors imsakMinutes = 0 (no imsak)', () => {
    const out = ramadanNotificationsForDay({
      fajr: at(5), maghrib: at(18),
      ramadanState: RAMADAN, imsakMinutes: 0, now: NOW,
    });
    expect(out.map((n) => n.kind)).not.toContain('imsak');
  });
});
