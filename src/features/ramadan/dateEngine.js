import moment from 'moment-hijri';
import { toHijri, fromHijri } from '../hijri/converter';

export const RAMADAN_MONTH = 9;
export const LAST_TEN_START = 21;
export const ODD_NIGHTS = [21, 23, 25, 27, 29];
export const LAYLAT_QADR_LIKELY_DAY = 27;

// Length of a Hijri month = (first day of next month) − 1 day.
// moment-hijri's iDaysInMonth() returns NaN, so derive it instead.
function ramadanLength(hijriYear) {
  const firstOfShawwal = fromHijri(hijriYear, RAMADAN_MONTH + 1, 1);
  const lastOfRamadan = moment(firstOfShawwal).subtract(1, 'day');
  return lastOfRamadan.iDate();
}

export function getRamadanState(date = new Date(), offsetDays = 0) {
  const hijri = toHijri(date, offsetDays);
  const isRamadan = hijri.month === RAMADAN_MONTH;

  if (!isRamadan) {
    return {
      isRamadan: false,
      day: null,
      monthLength: null,
      daysRemaining: null,
      isLastTen: false,
      isOddNight: false,
      isLaylatQadrLikely: false,
    };
  }

  const day = hijri.day;
  const monthLength = ramadanLength(hijri.year);

  return {
    isRamadan: true,
    day,
    monthLength,
    daysRemaining: Math.max(0, monthLength - day),
    isLastTen: day >= LAST_TEN_START,
    isOddNight: ODD_NIGHTS.includes(day),
    isLaylatQadrLikely: day === LAYLAT_QADR_LIKELY_DAY,
  };
}
