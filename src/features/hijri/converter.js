import moment from 'moment-hijri';

export const HIJRI_MONTHS = [
  ['Muharram', 'محرم', 'মহররম'],
  ['Safar', 'صفر', 'সফর'],
  ['Rabi al-Awwal', 'ربيع الأول', 'রবিউল আউয়াল'],
  ['Rabi al-Thani', 'ربيع الثاني', 'রবিউস সানি'],
  ['Jumada al-Awwal', 'جمادى الأولى', 'জমাদিউল আউয়াল'],
  ['Jumada al-Thani', 'جمادى الثانية', 'জমাদিউস সানি'],
  ['Rajab', 'رجب', 'রজব'],
  ['Shaban', 'شعبان', 'শাবান'],
  ['Ramadan', 'رمضان', 'রমজান'],
  ['Shawwal', 'شوال', 'শাওয়াল'],
  ['Dhu al-Qadah', 'ذو القعدة', 'জিলকদ'],
  ['Dhu al-Hijjah', 'ذو الحجة', 'জিলহজ'],
];

export function toHijri(gregorianDate, offsetDays = 0) {
  const m = moment(gregorianDate).add(offsetDays, 'days');
  const month = m.iMonth() + 1;
  const [monthNameEn, monthNameAr, monthNameBn] = HIJRI_MONTHS[month - 1];
  return {
    year: m.iYear(),
    month,
    day: m.iDate(),
    monthNameEn,
    monthNameAr,
    monthNameBn,
  };
}

export function fromHijri(year, month, day) {
  return moment(`${year}-${month}-${day}`, 'iYYYY-iM-iD').toDate();
}
