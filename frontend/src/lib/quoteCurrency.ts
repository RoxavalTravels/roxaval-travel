// Quotations are always costed in USD. An admin may present one in EUR or AED:
// the saved amounts are then the USD figures converted at a USD -> currency rate,
// and that rate is stored with the quotation so it can be reopened and edited in USD.
// Rates come from Settings "euroRates" (EUR received for 1 unit of the source currency).

export const QUOTE_CURRENCIES = ['USD', 'EUR', 'AED'] as const;
export type QuoteCurrency = (typeof QUOTE_CURRENCIES)[number];

export const isQuoteCurrency = (c: string): c is QuoteCurrency => (QUOTE_CURRENCIES as readonly string[]).includes(c);

const round2 = (n: number) => Math.round((n + Number.EPSILON * Math.max(1, Math.abs(n))) * 100) / 100;

/** Units of `currency` per 1 USD, or null when Settings has no usable rate for it. */
export function usdRate(currency: string, euroRates: Record<string, number> | undefined): number | null {
  if (currency === 'USD') return 1;
  const usd = euroRates?.USD;
  if (!usd || !(usd > 0)) return null;
  if (currency === 'EUR') return usd;
  const src = euroRates?.[currency]; // EUR per 1 unit of `currency`
  if (!src || !(src > 0)) return null;
  return Math.round((usd / src) * 1e6) / 1e6;
}

export const fromUsd = (usd: number, rate: number) => round2(usd * rate);
export const toUsd = (amount: number, rate: number) => round2(amount / rate);

type Money = { basePrice: number; markupAmount?: number; discount: number; totalPrice: number };

/**
 * Converts one USD pricing block. The total stays equal to base + markup - discount (after conversion)
 * whenever it was that in USD, so the lines a customer reads always add up to the cent.
 */
export function convertPricingFromUsd<T extends Money>(p: T, rate: number): T {
  if (rate === 1) return p;
  const base = fromUsd(p.basePrice, rate);
  const markup = fromUsd(p.markupAmount ?? 0, rate);
  const discount = fromUsd(p.discount, rate);
  const derivedUsd = round2(p.basePrice + (p.markupAmount ?? 0) - p.discount);
  const total = Math.abs(derivedUsd - p.totalPrice) < 0.005 ? Math.max(0, round2(base + markup - discount)) : fromUsd(p.totalPrice, rate);
  return { ...p, basePrice: base, ...(p.markupAmount !== undefined ? { markupAmount: markup } : {}), discount, totalPrice: total };
}

/** Reverse of the above, used when a saved EUR/AED quotation is reopened for editing. */
export function convertPricingToUsd<T extends Money>(p: T, rate: number): T {
  if (rate === 1) return p;
  return {
    ...p,
    basePrice: toUsd(p.basePrice, rate),
    ...(p.markupAmount !== undefined ? { markupAmount: toUsd(p.markupAmount, rate) } : {}),
    discount: toUsd(p.discount, rate),
    totalPrice: toUsd(p.totalPrice, rate),
  };
}
