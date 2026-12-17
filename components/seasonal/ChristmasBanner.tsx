'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { getChristmasCopy } from './christmas-text';
import styles from './Christmas.module.css';

/** Slim red holiday strip pinned to the top of the (fixed) header. */
export default function ChristmasBanner() {
  const copy = getChristmasCopy(useLocale());
  return (
    <div className={styles.banner}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f3d38a" strokeWidth="2" aria-hidden="true">
        <path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z" />
      </svg>
      <span className={styles.bannerLong}>{copy.banner}</span>
      <span className={styles.bannerShort}>{copy.short}</span>
      <Link href="/touren" className={styles.bannerLink}>{copy.bannerLink}</Link>
    </div>
  );
}
