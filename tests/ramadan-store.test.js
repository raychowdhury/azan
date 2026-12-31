import { describe, expect, it } from 'vitest';
import {
  emptyLog,
  markFast,
  clearFast,
  setMadeUp,
  toggleTaraweeh,
  toggleTahajjud,
  getDay,
  fastedCount,
  qadaLedger,
  qadaCount,
  taraweehCount,
  tahajjudCount,
  FAST_STATUS,
} from '../src/features/ramadan/store.js';

const Y = 1447;

describe('ramadan store', () => {
  it('marks a fasted day and counts it', () => {
    let log = markFast(emptyLog(), Y, 1, FAST_STATUS.FASTED);
    expect(getDay(log, Y, 1).fast).toBe('fasted');
    expect(fastedCount(log, Y)).toBe(1);
    expect(qadaCount(log, Y)).toBe(0);
  });

  it('records a missed day with a reason into the qada ledger', () => {
    let log = markFast(emptyLog(), Y, 3, FAST_STATUS.MISSED, 'sick');
    const ledger = qadaLedger(log, Y);
    expect(ledger).toEqual([{ day: 3, reason: 'sick' }]);
    expect(qadaCount(log, Y)).toBe(1);
    expect(fastedCount(log, Y)).toBe(0);
  });

  it('defaults an unknown reason to "other"', () => {
    const log = markFast(emptyLog(), Y, 5, FAST_STATUS.MISSED, 'banana');
    expect(getDay(log, Y, 5).reason).toBe('other');
  });

  it('drops a day from the ledger once made up', () => {
    let log = markFast(emptyLog(), Y, 7, FAST_STATUS.MISSED, 'travel');
    expect(qadaCount(log, Y)).toBe(1);
    log = setMadeUp(log, Y, 7, true);
    expect(qadaCount(log, Y)).toBe(0);
    log = setMadeUp(log, Y, 7, false);
    expect(qadaCount(log, Y)).toBe(1);
  });

  it('ignores made-up toggling on non-missed days', () => {
    let log = markFast(emptyLog(), Y, 2, FAST_STATUS.FASTED);
    log = setMadeUp(log, Y, 2, true);
    expect(getDay(log, Y, 2).madeUp).toBeUndefined();
  });

  it('switching missed -> fasted clears the ledger entry', () => {
    let log = markFast(emptyLog(), Y, 9, FAST_STATUS.MISSED, 'sick');
    log = markFast(log, Y, 9, FAST_STATUS.FASTED);
    expect(qadaCount(log, Y)).toBe(0);
    expect(fastedCount(log, Y)).toBe(1);
  });

  it('clearFast removes the entry entirely', () => {
    let log = markFast(emptyLog(), Y, 4, FAST_STATUS.FASTED);
    log = clearFast(log, Y, 4);
    expect(getDay(log, Y, 4).fast).toBeUndefined();
    expect(fastedCount(log, Y)).toBe(0);
  });

  it('toggles taraweeh and tahajjud independently', () => {
    let log = toggleTaraweeh(emptyLog(), Y, 1);
    expect(getDay(log, Y, 1).taraweeh).toBe(true);
    log = toggleTahajjud(log, Y, 1);
    expect(getDay(log, Y, 1).tahajjud).toBe(true);
    expect(taraweehCount(log, Y)).toBe(1);
    expect(tahajjudCount(log, Y)).toBe(1);
    log = toggleTaraweeh(log, Y, 1);
    expect(getDay(log, Y, 1).taraweeh).toBe(false);
    expect(taraweehCount(log, Y)).toBe(0);
    // tahajjud entry still present
    expect(getDay(log, Y, 1).tahajjud).toBe(true);
  });

  it('keeps years isolated', () => {
    let log = markFast(emptyLog(), 1447, 1, FAST_STATUS.FASTED);
    log = markFast(log, 1448, 1, FAST_STATUS.MISSED, 'travel');
    expect(fastedCount(log, 1447)).toBe(1);
    expect(qadaCount(log, 1447)).toBe(0);
    expect(qadaCount(log, 1448)).toBe(1);
  });
});
