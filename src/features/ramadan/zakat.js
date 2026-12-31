// Zakat al-mal: 2.5% of zakatable wealth held above the nisab for a lunar year.
// Nisab is the lower of the gold (87.48 g) and silver (612.36 g) thresholds —
// silver almost always yields the lower bar, which is the safer (more giving)
// choice, so we default to silver but expose both.
export const ZAKAT_RATE = 0.025;
export const GOLD_NISAB_GRAMS = 87.48;
export const SILVER_NISAB_GRAMS = 612.36;

export function nisabValue({ goldPricePerGram = 0, silverPricePerGram = 0 } = {}) {
  return {
    gold: GOLD_NISAB_GRAMS * Math.max(0, goldPricePerGram),
    silver: SILVER_NISAB_GRAMS * Math.max(0, silverPricePerGram),
  };
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// assets: { cash, gold (value), silver (value), investments, receivables }
// liabilities: short-term debts due.
export function calculateZakat({
  assets = {},
  liabilities = 0,
  goldPricePerGram = 0,
  silverPricePerGram = 0,
  nisabBasis = 'silver',
} = {}) {
  const totalAssets =
    num(assets.cash) +
    num(assets.gold) +
    num(assets.silver) +
    num(assets.investments) +
    num(assets.receivables);

  const netWealth = Math.max(0, totalAssets - num(liabilities));
  const nisab = nisabValue({ goldPricePerGram, silverPricePerGram });
  const threshold = nisabBasis === 'gold' ? nisab.gold : nisab.silver;
  const meetsNisab = threshold > 0 && netWealth >= threshold;
  const zakatDue = meetsNisab ? netWealth * ZAKAT_RATE : 0;

  return {
    totalAssets,
    netWealth,
    nisab,
    threshold,
    meetsNisab,
    zakatDue,
  };
}
