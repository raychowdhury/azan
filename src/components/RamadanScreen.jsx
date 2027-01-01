import React, { useEffect, useMemo, useState } from 'react';
import { parseTime, formatTime, pad } from '../utils/prayers';
import { localizeDigits } from '../utils/digits';
import { toHijri } from '../features/hijri/converter';
import { getRamadanState } from '../features/ramadan/dateEngine';
import {
  loadLog,
  saveLog,
  markFast,
  clearFast,
  setMadeUp,
  toggleTaraweeh,
  toggleTahajjud,
  getDay,
  fastedCount,
  qadaLedger,
  taraweehCount,
  tahajjudCount,
  FAST_STATUS,
  MISS_REASONS,
} from '../features/ramadan/store';
import { calculateZakat } from '../features/ramadan/zakat';

function useCountdown(targetDate) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!targetDate) return null;
  let diff = Math.floor((targetDate.getTime() - now) / 1000);
  if (diff < 0) diff = 0;
  return { h: Math.floor(diff / 3600), m: Math.floor((diff % 3600) / 60), s: diff % 60, done: diff === 0 };
}

export default function RamadanScreen({ timings, use24h = false, hijriOffset = 0, t, lang = 'en' }) {
  const ramadan = useMemo(() => getRamadanState(new Date(), hijriOffset), [hijriOffset]);
  const hijriYear = useMemo(() => toHijri(new Date(), hijriOffset).year, [hijriOffset]);
  const [log, setLog] = useState(() => loadLog());

  const maghrib = timings?.Maghrib ? parseTime(timings.Maghrib) : null;
  const iftarCountdown = useCountdown(maghrib);

  const update = (fn) => {
    setLog((prev) => {
      const next = fn(prev);
      saveLog(next);
      return next;
    });
  };

  const day = ramadan.day;
  const today = day != null ? getDay(log, hijriYear, day) : {};
  const ledger = qadaLedger(log, hijriYear);

  // ── Zakat mini-estimator ──
  const [cash, setCash] = useState('');
  const [silverPrice, setSilverPrice] = useState('');
  const zakat = useMemo(
    () => calculateZakat({
      assets: { cash: Number(cash) || 0 },
      silverPricePerGram: Number(silverPrice) || 0,
    }),
    [cash, silverPrice],
  );

  const money = (v) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

  return (
    <div className="ramadan-screen" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {!ramadan.isRamadan && (
        <div className="ramadan-card" style={cardStyle}>
          <div style={titleStyle}>{t('ramadan.notNow.title')}</div>
          <div style={subStyle}>{t('ramadan.notNow.body')}</div>
        </div>
      )}

      {ramadan.isRamadan && (
        <>
          {/* Iftar countdown hero */}
          <div className="ramadan-card" style={{ ...cardStyle, textAlign: 'center' }}>
            <div style={subStyle}>
              {t('ramadan.dayLabel', { day, total: ramadan.monthLength })}
              {' · '}
              {t('ramadan.daysLeft', { count: ramadan.daysRemaining })}
            </div>
            <div style={{ ...titleStyle, marginTop: 6 }}>{t('ramadan.iftarIn')}</div>
            {iftarCountdown && (
              <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2, marginTop: 4 }}>
                {localizeDigits(`${pad(iftarCountdown.h)}:${pad(iftarCountdown.m)}:${pad(iftarCountdown.s)}`, lang)}
              </div>
            )}
            {maghrib && (
              <div style={subStyle}>◈ {t('ramadan.iftarAt')} {formatTime(timings.Maghrib, use24h, lang)}</div>
            )}
          </div>

          {/* Last-ten / Laylat al-Qadr banner */}
          {ramadan.isLastTen && (
            <div className="ramadan-card" style={{ ...cardStyle, borderColor: 'rgba(212,175,90,.5)' }}>
              <div style={titleStyle}>
                {ramadan.isLaylatQadrLikely ? t('ramadan.laylatQadr.title') : t('ramadan.lastTen.title')}
              </div>
              <div style={subStyle}>
                {ramadan.isOddNight ? t('ramadan.oddNight.body') : t('ramadan.lastTen.body')}
              </div>
            </div>
          )}

          {/* Fasting tracker */}
          <div className="ramadan-card" style={cardStyle}>
            <div style={titleStyle}>{t('ramadan.fast.title')}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button
                style={chip(today.fast === FAST_STATUS.FASTED)}
                onClick={() => update((l) => markFast(l, hijriYear, day, FAST_STATUS.FASTED))}
              >
                {t('ramadan.fast.fasted')}
              </button>
              <button
                style={chip(today.fast === FAST_STATUS.MISSED)}
                onClick={() => update((l) => markFast(l, hijriYear, day, FAST_STATUS.MISSED, today.reason || 'other'))}
              >
                {t('ramadan.fast.missed')}
              </button>
              {today.fast && (
                <button style={chip(false)} onClick={() => update((l) => clearFast(l, hijriYear, day))}>
                  {t('ramadan.fast.clear')}
                </button>
              )}
            </div>

            {today.fast === FAST_STATUS.MISSED && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {MISS_REASONS.map((r) => (
                  <button
                    key={r}
                    style={chip(today.reason === r, true)}
                    onClick={() => update((l) => markFast(l, hijriYear, day, FAST_STATUS.MISSED, r))}
                  >
                    {t(`ramadan.reason.${r}`)}
                  </button>
                ))}
              </div>
            )}

            <div style={{ ...subStyle, marginTop: 12 }}>
              {t('ramadan.fast.summary', { fasted: fastedCount(log, hijriYear), qada: ledger.length })}
            </div>
          </div>

          {/* Qada ledger */}
          {ledger.length > 0 && (
            <div className="ramadan-card" style={cardStyle}>
              <div style={titleStyle}>{t('ramadan.qada.title')}</div>
              <div style={subStyle}>{t('ramadan.qada.hint')}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {ledger.map((entry) => (
                  <div key={entry.day} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={subStyle}>
                      {t('ramadan.qada.day', { day: entry.day })} · {t(`ramadan.reason.${entry.reason}`)}
                    </span>
                    <button style={chip(false, true)} onClick={() => update((l) => setMadeUp(l, hijriYear, entry.day, true))}>
                      {t('ramadan.qada.madeUp')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Taraweeh / Tahajjud */}
          <div className="ramadan-card" style={cardStyle}>
            <div style={titleStyle}>{t('ramadan.nightPrayers.title')}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button style={chip(today.taraweeh)} onClick={() => update((l) => toggleTaraweeh(l, hijriYear, day))}>
                {t('ramadan.taraweeh')} {today.taraweeh ? '✓' : ''}
              </button>
              <button style={chip(today.tahajjud)} onClick={() => update((l) => toggleTahajjud(l, hijriYear, day))}>
                {t('ramadan.tahajjud')} {today.tahajjud ? '✓' : ''}
              </button>
            </div>
            <div style={{ ...subStyle, marginTop: 10 }}>
              {t('ramadan.nightPrayers.summary', {
                taraweeh: taraweehCount(log, hijriYear),
                tahajjud: tahajjudCount(log, hijriYear),
              })}
            </div>
          </div>

          {/* Iftar dua */}
          <div className="ramadan-card" style={cardStyle}>
            <div style={titleStyle}>{t('ramadan.dua.title')}</div>
            <div dir="rtl" style={{ fontSize: 20, lineHeight: 1.9, marginTop: 8 }}>
              {t('ramadan.dua.arabic')}
            </div>
            <div style={{ ...subStyle, marginTop: 6 }}>{t('ramadan.dua.meaning')}</div>
          </div>

          {/* Zakat mini-estimator */}
          <div className="ramadan-card" style={cardStyle}>
            <div style={titleStyle}>{t('ramadan.zakat.title')}</div>
            <div style={subStyle}>{t('ramadan.zakat.hint')}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              <label style={subStyle}>
                {t('ramadan.zakat.cash')}
                <input type="number" inputMode="decimal" value={cash} onChange={(e) => setCash(e.target.value)} style={inputStyle} />
              </label>
              <label style={subStyle}>
                {t('ramadan.zakat.silverPrice')}
                <input type="number" inputMode="decimal" value={silverPrice} onChange={(e) => setSilverPrice(e.target.value)} style={inputStyle} />
              </label>
            </div>
            <div style={{ ...titleStyle, marginTop: 12 }}>
              {zakat.meetsNisab
                ? t('ramadan.zakat.due', { amount: money(zakat.zakatDue) })
                : t('ramadan.zakat.below')}
            </div>
          </div>
        </>
      )}

      {/* Trust surface — always shown */}
      <div className="ramadan-card" style={{ ...cardStyle, opacity: 0.85 }}>
        <div style={titleStyle}>{t('ramadan.trust.title')}</div>
        <div style={subStyle}>{t('ramadan.trust.body')}</div>
      </div>
    </div>
  );
}

const cardStyle = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 16,
  padding: 16,
};
const titleStyle = { fontSize: 16, fontWeight: 600 };
const subStyle = { fontSize: 13, opacity: 0.7, lineHeight: 1.5 };
const inputStyle = {
  width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(0,0,0,0.2)',
  color: 'inherit', fontSize: 15,
};

function chip(active, small = false) {
  return {
    padding: small ? '6px 10px' : '10px 14px',
    borderRadius: 12,
    border: active ? '1px solid rgba(212,175,90,.7)' : '1px solid rgba(255,255,255,0.12)',
    background: active ? 'rgba(212,175,90,.18)' : 'rgba(255,255,255,0.04)',
    color: 'inherit',
    fontSize: small ? 13 : 14,
    cursor: 'pointer',
  };
}
