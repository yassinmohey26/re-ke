import { getPriceForGuests, parsePricingTiers, type PricingTier } from './pricing-table';
import { applyDiscount, getDiscountPercent, getSalePriceOverride, roundMoney, type TourDiscount } from './tour-discount';
import {
  computeTierPrice,
  findTierForChild,
  findTierForInfant,
  resolveChildDiscounts,
  type TourChildDiscount,
} from './child-discounts';

type PersonType = 'adult' | 'child' | 'infant';

export function getTourPricingTiers(
  discount: { pricingTiers?: { min: number; max: number; price: number }[] } | null | undefined,
  baseDescription: string | null | undefined,
): PricingTier[] {
  const rows = discount?.pricingTiers;
  if (Array.isArray(rows) && rows.length > 0) {
    return rows.map(row => ({
      minGuests: Number(row.min),
      maxGuests: Number(row.max),
      pricePerPerson: Number(row.price),
    }));
  }
  return parsePricingTiers(baseDescription ?? '');
}

/** Group-size row for this many adults; groups above the last row use the last row. */
function findTierIndex(tiers: PricingTier[], adultCount: number): number {
  const index = tiers.findIndex(tier => adultCount >= tier.minGuests && adultCount <= tier.maxGuests);
  if (index >= 0 || tiers.length === 0 || adultCount < tiers[0].minGuests) return index;
  return tiers.length - 1;
}

export function resolveTourUnitPrices(args: {
  basePrice: number | null;
  adultCount: number;
  groupTiers?: PricingTier[];
  discount?: TourDiscount | null;
  participantPrices?: Partial<Record<PersonType, { price: number }>>;
  childDiscounts?: TourChildDiscount[];
}) {
  const groupTiers = args.groupTiers ?? [];
  const participantPrices = args.participantPrices ?? {};
  const discount = args.discount?.active ? args.discount : null;
  const foundTier = findTierIndex(groupTiers, args.adultCount);
  const tierIndex = foundTier >= 0 ? foundTier : undefined;
  const adultBeforeDiscount = groupTiers.length > 0
    ? getPriceForGuests(groupTiers, args.basePrice, args.adultCount)
    : participantPrices.adult?.price ?? args.basePrice;
  // Without a row for this group size, a typed-in price only fits tours that have no rows at all.
  const usesTypedPrices = discount?.type === 'fixed' || (discount != null && getSalePriceOverride(discount, tierIndex) != null);
  const adult = adultBeforeDiscount == null
    ? null
    : groupTiers.length > 0 && tierIndex == null && discount?.type === 'fixed'
      ? adultBeforeDiscount
      : applyDiscount(adultBeforeDiscount, discount, tierIndex);

  // Child and infant prices set in euros drop by the same share as the adult price.
  const share = !discount || adult == null || !adultBeforeDiscount
    ? 1
    : usesTypedPrices ? adult / adultBeforeDiscount : 1 - discount.percentage / 100;
  const childTiers = resolveChildDiscounts(args.childDiscounts);
  const resolvePerson = (type: 'child' | 'infant', tier: TourChildDiscount) => {
    const own = participantPrices[type]?.price ?? (tier.discount_type === 'fixed_price' ? tier.discount_value ?? 0 : null);
    if (own != null) return { before: own, price: roundMoney(own * share) };
    return {
      before: adultBeforeDiscount == null ? null : computeTierPrice(tier, adultBeforeDiscount),
      price: adult == null ? null : computeTierPrice(tier, adult),
    };
  };
  const child = resolvePerson('child', findTierForChild(childTiers)!);
  const infant = resolvePerson('infant', findTierForInfant(childTiers)!);
  if (discount?.type === 'fixed' && discount.childPrice != null && child.before != null) {
    child.price = Math.min(discount.childPrice, child.before);
  }

  return {
    adultBeforeDiscount,
    adult,
    childBeforeDiscount: child.before,
    child: child.price,
    infant: infant.price,
    /** Sale percentage for this group size, or null when its price is not reduced. */
    discountPercent: adult == null || adultBeforeDiscount == null || adult >= adultBeforeDiscount
      ? null
      : discount && !usesTypedPrices ? discount.percentage : getDiscountPercent(adult, adultBeforeDiscount),
    tierIndex,
  };
}

export interface TourStartingPrice {
  price: number;
  original: number;
  hasSale: boolean;
  discountPercent: number | null;
}

export function getTourStartingPrice(args: {
  basePrice: number | null;
  maxGuests: number;
  discount?: TourDiscount | null;
  baseDescription?: string | null;
  participantPrices?: Partial<Record<PersonType, { price: number }>>;
}): TourStartingPrice | null {
  const groupTiers = getTourPricingTiers(args.discount, args.baseDescription);
  let best: TourStartingPrice | null = null;
  for (let adults = 1; adults <= Math.min(args.maxGuests, 8); adults++) {
    const unit = resolveTourUnitPrices({
      basePrice: args.basePrice,
      adultCount: adults,
      groupTiers,
      discount: args.discount,
      participantPrices: args.participantPrices,
    });
    if (unit.adult == null || !Number.isFinite(unit.adult)) continue;
    if (best == null || unit.adult < best.price) {
      const original = unit.adultBeforeDiscount ?? unit.adult;
      best = { price: unit.adult, original, hasSale: unit.adult < original, discountPercent: unit.discountPercent };
    }
  }
  return best;
}
