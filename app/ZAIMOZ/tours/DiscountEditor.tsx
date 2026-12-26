'use client';

import { useAdminLocale } from '../AdminLanguageContext';
import type { TranslationKey } from '../admin-i18n';
import type { TourChildDiscount } from '@/lib/child-discounts';
import type { PricingTier } from '@/lib/pricing-table';
import { applyDiscount, formatMoney, type DiscountType, type TourDiscount } from '@/lib/tour-discount';
import { resolveTourUnitPrices } from '@/lib/tour-pricing';
import styles from './DiscountEditor.module.css';

type ParticipantPrices = Partial<Record<'adult' | 'child' | 'infant', { price: number }>>;

export interface DiscountPricingInput {
  basePrice: number | null;
  pricingTiers: PricingTier[];
  participantPrices: ParticipantPrices;
}

/** Turns the stored discount into form state. */
export function initDiscountForm(discount: TourDiscount | null, tiers: PricingTier[]): TourDiscount {
  if (!discount?.active) return { active: false, type: 'percentage', percentage: 0 };
  // Older sales could mix a percentage with typed prices: show them all as typed prices.
  if (discount.type !== 'fixed' && discount.tierPrices?.some(price => price != null)) {
    return {
      active: true,
      type: 'fixed',
      percentage: 0,
      tierPrices: tiers.map((tier, index) => applyDiscount(tier.pricePerPerson, discount, index)),
    };
  }
  return discount;
}

/** Keeps only the fields that belong to the chosen discount type. */
export function cleanDiscount(discount: TourDiscount, tierCount: number): TourDiscount {
  if (discount.type !== 'fixed') {
    return { active: true, type: 'percentage', percentage: discount.percentage };
  }
  return {
    active: true,
    type: 'fixed',
    percentage: 0,
    childPrice: discount.childPrice ?? null,
    ...(tierCount > 0
      ? { tierPrices: Array.from({ length: tierCount }, (_, index) => discount.tierPrices?.[index] ?? null) }
      : { salePrice: discount.salePrice ?? null }),
  };
}

function getAdultPrice({ basePrice, participantPrices }: DiscountPricingInput): number | null {
  return participantPrices.adult?.price ?? basePrice;
}

/** Explains why the discount cannot be saved yet, or null when it is fine. */
export function getDiscountProblem(discount: TourDiscount, pricing: DiscountPricingInput): TranslationKey | null {
  if (!discount.active) return null;
  const { pricingTiers } = pricing;
  const adultPrice = getAdultPrice(pricing);
  if (pricingTiers.length === 0 && !adultPrice) return 'discountErrorNoPrice';
  if (discount.type !== 'fixed') {
    return discount.percentage >= 1 && discount.percentage <= 99 ? null : 'discountErrorPercent';
  }

  const typed = pricingTiers.length > 0
    ? pricingTiers.map((tier, index) => ({ original: tier.pricePerPerson, sale: discount.tierPrices?.[index] ?? null }))
    : [{ original: adultPrice!, sale: discount.salePrice ?? null }];
  const filled = typed.filter(row => row.sale != null);
  if (filled.length === 0) return 'discountErrorEmpty';
  return filled.some(row => row.sale! <= 0 || row.sale! >= row.original) ? 'discountErrorTooHigh' : null;
}

interface Props extends DiscountPricingInput {
  discount: TourDiscount;
  onChange: (discount: TourDiscount) => void;
  childDiscounts: TourChildDiscount[];
  showProblem: boolean;
}

function readPrice(value: string): number | null {
  return value === '' ? null : Math.max(0, Number(value) || 0);
}

export default function DiscountEditor({ discount, onChange, childDiscounts, showProblem, ...pricing }: Props) {
  const { t } = useAdminLocale();
  const { basePrice, pricingTiers, participantPrices } = pricing;
  const type: DiscountType = discount.type ?? 'percentage';
  const hasTiers = pricingTiers.length > 0;
  const adultPrice = getAdultPrice(pricing);
  const problem = getDiscountProblem(discount, pricing);

  const rangeLabel = (tier: PricingTier) => (
    `${tier.minGuests === tier.maxGuests ? tier.minGuests : `${tier.minGuests}–${tier.maxGuests}`} ${t('discountPersons')}`
  );
  const groups = hasTiers
    ? pricingTiers.map(tier => ({ label: rangeLabel(tier), adults: tier.minGuests }))
    : [{ label: t('discountAdult'), adults: 1 }];
  const preview = groups.map(group => ({
    ...group,
    prices: resolveTourUnitPrices({
      basePrice,
      adultCount: group.adults,
      groupTiers: pricingTiers,
      discount,
      participantPrices,
      childDiscounts,
    }),
  }));

  function setTierPrice(index: number, value: number | null) {
    const tierPrices = pricingTiers.map((_, i) => discount.tierPrices?.[i] ?? null);
    tierPrices[index] = value;
    onChange({ ...discount, tierPrices });
  }

  function renderChange(before: number | null, after: number | null) {
    if (before == null || after == null) return '—';
    if (after >= before) return <span>{formatMoney(before)} €</span>;
    return (
      <>
        <span className={styles.oldPrice}>{formatMoney(before)} €</span>{' '}
        <strong className={styles.newPrice}>{formatMoney(after)} €</strong>
      </>
    );
  }

  return (
    <div>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={discount.active}
          onChange={e => onChange({ ...discount, active: e.target.checked })}
        />
        <span>{t('discountEnable')}</span>
      </label>

      {discount.active && (
        <div className={styles.editor}>
          <div className={styles.types} role="radiogroup" aria-label={t('discountTypeLabel')}>
            {(['percentage', 'fixed'] as const).map(option => (
              <label key={option} className={`${styles.type} ${type === option ? styles.typeActive : ''}`}>
                <input
                  type="radio"
                  name="discountType"
                  value={option}
                  checked={type === option}
                  onChange={() => onChange({ ...discount, type: option })}
                />
                <span className={styles.typeTitle}>{t(option === 'fixed' ? 'discountTypeFixed' : 'discountTypePercent')}</span>
                <span className={styles.typeHint}>{t(option === 'fixed' ? 'discountTypeFixedHint' : 'discountTypePercentHint')}</span>
              </label>
            ))}
          </div>

          {type === 'percentage' && (
            <label className={styles.inputRow}>
              <span>{t('discountPercentLabel')}</span>
              <span className={styles.inputUnit}>
                <input
                  type="number"
                  name="discountPercentage"
                  min="1"
                  max="99"
                  step="1"
                  value={discount.percentage || ''}
                  onChange={e => onChange({ ...discount, percentage: Math.min(99, Math.max(0, parseInt(e.target.value, 10) || 0)) })}
                />
                %
              </span>
            </label>
          )}

          {type === 'fixed' && !hasTiers && (
            <label className={styles.inputRow}>
              <span>
                {t('discountNewPrice')}
                {adultPrice != null && <small>{t('discountNormalPrice')}: {formatMoney(adultPrice)} €</small>}
              </span>
              <span className={styles.inputUnit}>
                <input
                  type="number"
                  name="discountSalePrice"
                  min="0"
                  step="0.01"
                  value={discount.salePrice ?? ''}
                  onChange={e => onChange({ ...discount, salePrice: readPrice(e.target.value) })}
                />
                €
              </span>
            </label>
          )}

          {type === 'fixed' && hasTiers && (
            <>
              <p className={styles.hint}>{t('discountTiersHint')}</p>
              {pricingTiers.map((tier, index) => (
                <label key={index} className={styles.inputRow}>
                  <span>
                    {rangeLabel(tier)}
                    <small>{t('discountNormalPrice')}: {formatMoney(tier.pricePerPerson)} €</small>
                  </span>
                  <span className={styles.inputUnit}>
                    <input
                      type="number"
                      name={`discountTierPrice${index}`}
                      min="0"
                      step="0.01"
                      placeholder={formatMoney(tier.pricePerPerson)}
                      value={discount.tierPrices?.[index] ?? ''}
                      onChange={e => setTierPrice(index, readPrice(e.target.value))}
                    />
                    €
                  </span>
                </label>
              ))}
            </>
          )}

          {type === 'fixed' && (
            <label className={styles.inputRow}>
              <span>
                {t('discountChildPrice')}
                <small>{t('discountChildPriceHint')}</small>
              </span>
              <span className={styles.inputUnit}>
                <input
                  type="number"
                  name="discountChildPrice"
                  min="0"
                  step="0.01"
                  placeholder="Auto"
                  value={discount.childPrice ?? ''}
                  onChange={e => onChange({ ...discount, childPrice: readPrice(e.target.value) })}
                />
                €
              </span>
            </label>
          )}

          {problem ? (
            <p className={showProblem ? styles.problem : styles.hint} role={showProblem ? 'alert' : undefined}>{t(problem)}</p>
          ) : (
            <div className={styles.preview}>
              <strong className={styles.previewTitle}>{t('discountPreview')}</strong>
              <table>
                <thead>
                  <tr>
                    <th>{hasTiers ? t('discountGroup') : ''}</th>
                    <th>{t('discountAdult')}</th>
                    <th>{t('discountChild')}</th>
                    <th>{t('discountBadge')}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map(({ label, prices }, index) => (
                    <tr key={index}>
                      <td>{hasTiers ? label : t('discountPerPerson')}</td>
                      <td>{renderChange(prices.adultBeforeDiscount, prices.adult)}</td>
                      <td>{renderChange(prices.childBeforeDiscount, prices.child)}</td>
                      <td>{prices.discountPercent ? <span className={styles.badge}>-{prices.discountPercent}%</span> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
