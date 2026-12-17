'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { COUNTDOWN_FROM, NEW_YEAR_AT } from '@/lib/seasonal';
import { getChristmasCopy } from './christmas-text';
import { useNow } from './useNow';
import styles from './Christmas.module.css';

const Star = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f3d38a" strokeWidth="2" aria-hidden="true">
    <path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z" />
  </svg>
);

/**
 * Slim red holiday strip pinned to the top of the (fixed) header.
 * Until Dec 26 it shows the holiday greeting; from Dec 26 a countdown to
 * New Year; from midnight on Jan 1 a "Happy New Year" line.
 */
export default function ChristmasBanner() {
  const copy = getChristmasCopy(useLocale());
  const now = useNow(30_000);

  if (now !== null && now >= NEW_YEAR_AT) {
    return (
      <div className={styles.banner}>
        <Star />
        <span>{copy.newYear}</span>
        <Link href="/touren" className={styles.bannerLink}>{copy.bannerLink}</Link>
      </div>
    );
  }

  if (now !== null && now >= COUNTDOWN_FROM) {
    const mins = Math.max(0, Math.floor((NEW_YEAR_AT - now) / 60_000));
    const parts = [Math.floor(mins / 1440), Math.floor((mins % 1440) / 60), mins % 60];
    return (
      <div className={styles.banner}>
        <Star />
        <span className={styles.bannerLong}>{copy.countdown}</span>
        <span className={styles.countdown} dir="ltr" aria-label={copy.countdown}>
          {parts.map((n, i) => (
            <span key={i} className={styles.chip}>
              {i === 0 ? n : String(n).padStart(2, '0')} {copy.units[i]}
            </span>
          ))}
        </span>
        <Link href="/touren" className={styles.bannerLink}>{copy.countdownLink}</Link>
      </div>
    );
  }

  return (
    <div className={styles.banner}>
      <Star />
      <span className={styles.bannerLong}>{copy.banner}</span>
      <span className={styles.bannerShort}>{copy.short}</span>
      <Link href="/touren" className={styles.bannerLink}>{copy.bannerLink}</Link>
    </div>
  );
}
