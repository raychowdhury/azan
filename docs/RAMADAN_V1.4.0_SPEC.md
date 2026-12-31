# Azan v1.4.0 — Ramadan Release Spec

> Status: DRAFT · Date: 2026-06-03 · Hard deadline: Ramadan 2027 (≈ mid-Feb 2027)
> Roadmap slot: v1.4.0 "Ramadan" (★ only hard-deadline milestone on the roadmap)

## 1. Positioning

**The Ramadan companion that respects you — private, accurate, gentle.**

Incumbents (Muslim Pro, Athan, Pillars) are bloated, ad-heavy, paywall-creeping,
and — since the Muslim Pro location-data-to-military scandal — widely distrusted.
Their notifications silently fail and their Suhoor/Iftar times drift (DST/high-lat
bugs). Azan already has what they lack: no privacy scandal, lean bundle,
Aladhan-cross-referenced accuracy, auto-method-by-country. v1.4.0 leans into that.

Three pillars:
1. **Private** — no data collection, on-device calc, no account. "We can't sell
   what we never collect."
2. **Accurate & reliable** — notifications that actually fire; visible calc method;
   mosque override; surfaced high-latitude fallback.
3. **Gentle** — quiet encouragement, no guilt-trip, no leaderboard shaming.

## 2. Scope

### 2.1 Table stakes (must match market — non-negotiable)
- **Ramadan calendar** — 30-day view, per-location Suhoor (imsak) + Iftar (Maghrib)
  times. Reuse `features/prayer-times` + `moment-hijri`; extend `HijriCalendar`.
- **Suhoor + Iftar notifications** — incl. configurable pre-Suhoor "imsak" warning
  (default 15 min before Fajr) and Iftar-time alert. Built on
  `@capacitor/local-notifications`; must coalesce with existing prayer notifs
  (see commit eeb1ed4 — don't regress the coalescing fix).
- **Fasting tracker** — mark each day fasted / not-fasted; show days fasted +
  days remaining. Local persistence only.
- **Iftar dua** — surfaced at Maghrib (notification tap → dua + sunnah of breaking
  fast). Reuse `features/audio` for optional recitation.
- **Zakat calculator** — simple nisab-based calc (gold/silver/cash). Self-contained.
- **One Ramadan countdown** — Iftar countdown on home screen + (if native widget
  feasible) lock-screen / Live Activity. Mirror existing countdown logic
  (commit 4e2b30e — reuse, don't reintroduce refetch loop).

### 2.2 Differentiators (the wedge — where we win)
- **Qada (missed-fast) tracker** — when a day is marked not-fasted, prompt optional
  reason (sick / travel / other); maintain a "to make up: N" ledger; tick off when
  made up. Gender-neutral. *(This is the empathy feature minus the sensitive piece.)*
- **Laylat al-Qadr "last 10 nights" mode** — auto-activates day 21; odd-night
  (21,23,25,27,29) qiyam reminders + a Laylat al-Qadr countdown. Market gap:
  competitors ship *content*, not a *mode*.
- **Taraweeh + Tahajjud one-tap logging** — single tap to log; feeds gentle
  monthly summary. Mainstream prayer apps omit this.
- **Trust surface** — a visible, plain-language privacy statement + "no account,
  no tracking" badge in onboarding/settings. Turns our clean record into a feature.

### 2.3 Explicitly parked (NOT in v1.4.0)
- **Women / menstruation-aware fasting + qada/fidyah ledger** — sensitive; needs
  scholarly review + careful UX. Revisit as its own milestone. *(User decision
  2026-06-03.)*
- **AI Quran Q&A / RAG** — that's the `claude/ai-explore` spike → v2.2.0 Quran
  reader. Stays parked.
- Live AI recitation error-detection (Tarteel moat, expensive).
- Video / streaming content, heavy gamification (badges/leaderboards).

## 3. Reliability hardening (ties to wounds #2–#5)
- **Notifications that fire** — audit scheduling against iOS limits; verify Suhoor
  alert fires after cold start / overnight. Missed Suhoor = critical bug class.
- **Visible calc method + mosque override** — surface which method is active and
  let user nudge to match local mosque.
- **High-latitude fallback** — surface (not bury) the high-lat method when
  Fajr/Isha calc degrades.

## 4. Architecture notes (no code yet)
- New feature dir: `src/features/ramadan/` — calendar model, fasting/qada store,
  last-10-nights logic, taraweeh/tahajjud log.
- Persistence: local only (Capacitor Preferences or existing storage util) — no
  backend, consistent with privacy pillar.
- Hijri/Ramadan date detection: `moment-hijri` (already a dep). Need reliable
  "is it Ramadan / day N / last 10 nights" derivation + moon-sighting tolerance.
- Notifications: extend `features/notifications`; respect coalescing (eeb1ed4).
- i18n: all new strings through `src/i18n` (CI has an i18n allowlist check —
  see commit 9b1f342; keep it green).

## 5. Open questions
- Native widget / Live Activity: feasible via Capacitor, or home-screen in-app
  countdown only for v1.4.0? (Pillars' widget dominance is the bar.)
- Moon-sighting: calculated Ramadan start vs local announcement — offer manual
  "Ramadan started today" override?
- Zakat scope: full asset types or cash/gold/silver MVP?
- Tone/copy: who writes the gentle-encouragement microcopy + dua text (scholarly
  source/attribution)?

## 6. Suggested build order
1. Ramadan date engine (is-Ramadan / day-N / last-10) + calendar view.
2. Suhoor/Iftar notifications + imsak warning (reliability-hardened).
3. Fasting tracker + qada ledger.
4. Iftar dua + Laylat al-Qadr mode.
5. Taraweeh/Tahajjud logging + monthly summary.
6. Zakat calc.
7. Trust surface + onboarding copy.
8. Widget/Live Activity (if feasible) — else ship in-app countdown.

Each step: build → test on sim/device → verify before commit (per project rule).
