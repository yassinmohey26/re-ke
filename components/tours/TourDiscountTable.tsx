'use client';

import { useLocale, useTranslations } from 'next-intl';
import styles from '@/app/[locale]/(marketing)/touren/[slug]/page.module.css';
import {
  findTierForChild,
  formatAgeLabel,
  formatDiscountLabel,
  type ChildDiscountLocale,
} from '@/lib/child-discounts';
import { formatMoney } from '@/lib/tour-discount';
import { useTourBooking } from './TourBookingContext';

export default function TourDiscountTable() {
  const t = useTranslations('tours');
  const locale = useLocale();
  const { childDiscounts: tiers, childPricePerPerson, childPriceBeforeDiscount } = useTourBooking();
  const loc = (locale in { de: 1, en: 1, ar: 1, fr: 1, hu: 1, ru: 1 } ? locale : 'de') as ChildDiscountLocale;
  const childTier = findTierForChild(tiers);

  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>{t('childDiscounts')}</h2>
      <table className={styles.priceTable}>
        <thead>
          <tr>
            <th className={styles.priceTableCell}>{t('childDiscountsAge')}</th>
            <th className={styles.priceTableCellValue}>{t('childDiscountsPrice')}</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier, i) => {
            // A child price shown in euros has to follow the sale.
            const onSale = tier === childTier
              && tier.discount_type === 'fixed_price'
              && childPricePerPerson != null
              && childPriceBeforeDiscount != null
              && childPricePerPerson < childPriceBeforeDiscount;
            return (
              <tr key={tier.id ?? i}>
                <td className={styles.priceTableCell}>{formatAgeLabel(tier, loc)}</td>
                <td className={styles.priceTableCellValue}>
                  {onSale ? (
                    <>
                      <span className={styles.saleOriginalPrice}>{formatMoney(childPriceBeforeDiscount)} €</span>{' '}
                      <span className={styles.salePrice}>{formatMoney(childPricePerPerson)} €</span>
                    </>
                  ) : formatDiscountLabel(tier, loc)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
