'use client';

import { useLocale } from 'next-intl';
import { getChristmasCopy } from './christmas-text';
import { Holly } from './ChristmasCardDecor';
import styles from './Christmas.module.css';

const BULBS = ['#f3d38a', '#e35d5d', '#f3d38a', '#5fbf8f', '#f3d38a', '#e35d5d', '#f3d38a', '#5fbf8f'];

/** Garland of lights along the footer's top edge, plus a holiday greeting. */
export default function ChristmasFooterDecor() {
  const copy = getChristmasCopy(useLocale());
  return (
    <>
      <div className={styles.footerGarland} aria-hidden="true">
        <svg viewBox="0 0 1389 40" preserveAspectRatio="none">
          <path
            d="M0 4 Q87 34 174 6 T347 6 T521 6 T694 6 T868 6 T1042 6 T1215 6 T1389 4"
            stroke="#2f7a5a" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke"
          />
        </svg>
        {BULBS.map((color, i) => (
          <span
            key={i}
            className={styles.bulb}
            style={{ left: `${(87 + i * 173.6) / 13.89}%`, background: color, animationDelay: `${i * 0.3}s` }}
          />
        ))}
      </div>
      <p className={styles.footerGreeting}>
        <Holly />
        <span>{copy.footer}</span>
        <Holly />
      </p>
    </>
  );
}
