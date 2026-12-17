import styles from './Christmas.module.css';

/** Red bow in a destination card's top corner, plus an optional badge. */
export default function ChristmasCardDecor({ badge }: { badge?: string }) {
  return (
    <>
      <svg className={styles.bow} viewBox="0 0 56 44" aria-hidden="true" focusable="false">
        <path d="M28 18 C14 2 2 10 8 20 C12 26 22 22 28 18Z M28 18 C42 2 54 10 48 20 C44 26 34 22 28 18Z" fill="#c62f3a" stroke="#8f1c25" strokeWidth="1.5" />
        <path d="M26 20 L18 42 M30 20 L38 42" stroke="#c62f3a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="28" cy="18" r="6" fill="#a3202b" />
      </svg>
      {badge && <span className={styles.cardBadge}>{badge}</span>}
    </>
  );
}

/** Small holly sprig shown after a section title. */
export function Holly() {
  return (
    <svg className={styles.holly} viewBox="0 0 44 40" aria-hidden="true" focusable="false">
      <path d="M20 22 C8 10 2 22 6 28 C10 22 14 26 20 22Z M24 22 C36 10 42 22 38 28 C34 22 30 26 24 22Z" fill="#1f5d45" />
      <circle cx="18" cy="24" r="4" fill="#c62f3a" />
      <circle cx="25" cy="25" r="4" fill="#c62f3a" />
      <circle cx="21" cy="18" r="4" fill="#c62f3a" />
    </svg>
  );
}
