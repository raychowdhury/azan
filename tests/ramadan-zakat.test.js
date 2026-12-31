import { describe, expect, it } from 'vitest';
import {
  calculateZakat,
  nisabValue,
  ZAKAT_RATE,
  SILVER_NISAB_GRAMS,
  GOLD_NISAB_GRAMS,
} from '../src/features/ramadan/zakat.js';

describe('zakat calculator', () => {
  it('computes nisab from metal prices', () => {
    const n = nisabValue({ goldPricePerGram: 80, silverPricePerGram: 1 });
    expect(n.gold).toBeCloseTo(GOLD_NISAB_GRAMS * 80);
    expect(n.silver).toBeCloseTo(SILVER_NISAB_GRAMS * 1);
  });

  it('charges 2.5% when wealth meets nisab', () => {
    const r = calculateZakat({
      assets: { cash: 10000 },
      silverPricePerGram: 1, // silver nisab ≈ 612
    });
    expect(r.meetsNisab).toBe(true);
    expect(r.zakatDue).toBeCloseTo(10000 * ZAKAT_RATE);
  });

  it('charges nothing below nisab', () => {
    const r = calculateZakat({
      assets: { cash: 100 },
      silverPricePerGram: 1,
    });
    expect(r.meetsNisab).toBe(false);
    expect(r.zakatDue).toBe(0);
  });

  it('subtracts liabilities from wealth', () => {
    const r = calculateZakat({
      assets: { cash: 5000, investments: 5000 },
      liabilities: 2000,
      silverPricePerGram: 1,
    });
    expect(r.netWealth).toBe(8000);
    expect(r.zakatDue).toBeCloseTo(8000 * ZAKAT_RATE);
  });

  it('ignores negative/garbage inputs', () => {
    const r = calculateZakat({
      assets: { cash: -50, gold: 'abc', silver: 1000 },
      silverPricePerGram: 1,
    });
    expect(r.totalAssets).toBe(1000);
  });

  it('switches threshold when nisabBasis is gold', () => {
    const r = calculateZakat({
      assets: { cash: 5000 },
      goldPricePerGram: 80, // gold nisab ≈ 87.48*80 = 6998 > 5000
      silverPricePerGram: 1,
      nisabBasis: 'gold',
    });
    expect(r.meetsNisab).toBe(false);
    expect(r.zakatDue).toBe(0);
  });
});
