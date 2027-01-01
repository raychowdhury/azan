// Display-only digit localization.
//
// This NEVER participates in storage, parsing, or prayer-time calculation —
// it only rewrites ASCII digits into a locale's native script at render time.
// Timings, offsets and comparisons always stay in ASCII (see utils/prayers.js).
//
// Only Bangla is mapped here on purpose: English keeps ASCII, and Arabic already
// ships its static numerals inside ar.json, so we do not retro-convert it.

const DIGIT_MAPS = {
  bn: ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
};

// Convert ASCII digits 0-9 in a value to the locale's native digits.
// Every other character (':', '%', '°', '-', '+', letters, placeholders) is
// left untouched. Returns the input unchanged when the locale has no mapping.
export function localizeDigits(value, lang) {
  if (value == null) return value;
  const map = DIGIT_MAPS[lang];
  const str = String(value);
  if (!map) return str;
  return str.replace(/[0-9]/g, d => map[Number(d)]);
}

export function hasDigitMap(lang) {
  return Boolean(DIGIT_MAPS[lang]);
}
