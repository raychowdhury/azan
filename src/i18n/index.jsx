import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import ar from './ar.json';
import bn from './bn.json';
import { localizeDigits } from '../utils/digits';

// Lightweight in-house i18n. No runtime dependency. Add new locales by:
// 1. Drop {locale}.json next to en.json with the same keys.
// 2. Register it in CATALOGS + LANGUAGES below.
// 3. Add it to the catalogs list in scripts/check-i18n.mjs.
// Future locales planned: ur, id, tr, fr, ms.

const CATALOGS = { en, ar, bn };

export const LANGUAGES = [
  { id: 'en', label: 'English',  nativeLabel: 'English', shortLabel: 'EN',  dir: 'ltr' },
  { id: 'ar', label: 'Arabic',   nativeLabel: 'العربية', shortLabel: 'ع',   dir: 'rtl' },
  { id: 'bn', label: 'Bangla',   nativeLabel: 'বাংলা',   shortLabel: 'বাং', dir: 'ltr' },
];

const STORAGE_KEY = 'lang';
const I18nContext = createContext(null);

function detectInitialLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && CATALOGS[stored]) return stored;
  } catch {}
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'en') || 'en';
  const prefix = nav.slice(0, 2).toLowerCase();
  return CATALOGS[prefix] ? prefix : 'en';
}

function format(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? `{${key}}`));
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(detectInitialLanguage);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
    const meta = LANGUAGES.find(l => l.id === lang) ?? LANGUAGES[0];
    document.documentElement.setAttribute('lang', meta.id);
    document.documentElement.setAttribute('dir', meta.dir);
  }, [lang]);

  const t = useCallback((key, vars) => {
    const catalog = CATALOGS[lang] ?? CATALOGS.en;
    const value = catalog[key] ?? CATALOGS.en[key] ?? key;
    // Localize digits in the final string so interpolated numbers (e.g. {minutes})
    // render in the active locale's native script. Display-only — never affects
    // stored timings or calculation.
    return localizeDigits(format(value, vars), lang);
  }, [lang]);

  // Localize a bare number/string for direct render (prayer times, counters…).
  const n = useCallback((v) => localizeDigits(v, lang), [lang]);

  const value = useMemo(() => ({
    lang,
    setLang,
    t,
    n,
    languages: LANGUAGES,
    dir: (LANGUAGES.find(l => l.id === lang) ?? LANGUAGES[0]).dir,
  }), [lang, t, n]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useT must be used inside <I18nProvider>');
  return ctx;
}
