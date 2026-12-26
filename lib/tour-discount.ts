export type DiscountType = 'percentage' | 'fixed';

export interface PricingTierEntry {
  min: number;
  max: number;
  price: number;
  vehicle?: 'sedan' | 'minibus' | 'speedboat' | 'boat';
}

/**
 * Sale settings stored in the `tours.discount` JSON column.
 * - percentage: `percentage` is taken off every price.
 * - fixed: the final prices are typed in (`salePrice`, or `tierPrices` when the
 *   tour has group-size prices). A group size left empty keeps its normal price.
 * Rows saved before `type` existed are percentage sales that may also carry
 * `tierPrices` overrides.
 */
export interface TourDiscount {
  active: boolean;
  type?: DiscountType;
  percentage: number;
  salePrice?: number | null;
  /** Optional final child price of a fixed sale. */
  childPrice?: number | null;
  tierPrices?: (number | null)[];
  childTiers?: { label: string; price: string }[];
  pricingTiers?: PricingTierEntry[];
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** "25" stays "25", 22.5 becomes "22.50". */
export function formatMoney(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function toPrice(value: unknown): number | null {
  if (value == null || value === '') return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? roundMoney(price) : null;
}

/** Reads the discount column. Used by the website, checkout and dashboard API. */
export function parseDiscount(value: unknown): TourDiscount | null {
  if (!value) return null;
  if (typeof value === 'string') {
    try {
      return parseDiscount(JSON.parse(value));
    } catch {
      return null;
    }
  }
  if (typeof value !== 'object') return null;

  const raw = value as Record<string, unknown>;
  const pricingTiers = Array.isArray(raw.pricingTiers) ? raw.pricingTiers as PricingTierEntry[] : undefined;
  const childTiers = Array.isArray(raw.childTiers) ? raw.childTiers as TourDiscount['childTiers'] : undefined;
  const percentage = Number(raw.percentage ?? 0);
  if (raw.active !== true || !Number.isFinite(percentage)) {
    return { active: false, percentage: 0, childTiers, pricingTiers };
  }
  return {
    active: true,
    type: raw.type === 'fixed' ? 'fixed' : 'percentage',
    percentage: Math.min(100, Math.max(0, percentage)),
    salePrice: toPrice(raw.salePrice),
    childPrice: toPrice(raw.childPrice),
    tierPrices: Array.isArray(raw.tierPrices) ? raw.tierPrices.map(toPrice) : undefined,
    childTiers,
    pricingTiers,
  };
}

/** The final price typed in for this price, or null when none applies. */
export function getSalePriceOverride(discount: TourDiscount, tierIndex?: number): number | null {
  if (tierIndex != null) return discount.tierPrices?.[tierIndex] ?? null;
  return discount.type === 'fixed' ? discount.salePrice ?? null : null;
}

/** Applies the sale to one adult price. A sale never raises a price. */
export function applyDiscount(price: number, discount: TourDiscount | null | undefined, tierIndex?: number): number {
  if (!discount?.active) return price;
  const override = getSalePriceOverride(discount, tierIndex);
  if (override != null) return Math.min(override, price);
  if (discount.type === 'fixed') return price;
  return Math.round(price * (1 - discount.percentage / 100));
}

/** Whole-number percentage shown on the sale badge; null means no badge. */
export function getDiscountPercent(price: number, original: number): number | null {
  if (!(original > 0) || price >= original) return null;
  const percent = Math.round((1 - price / original) * 100);
  return percent > 0 ? percent : null;
}
