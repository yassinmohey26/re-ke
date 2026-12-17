import styles from './Christmas.module.css';

/** Small Santa hat, absolutely positioned by the given class. Decorative only. */
export default function SantaHat({ className }: { className: string }) {
  return (
    <svg className={`${styles.hat} ${className}`} viewBox="0 0 48 40" aria-hidden="true" focusable="false">
      <path d="M6 30 Q16 0 40 8 L36 28Z" fill="#c62f3a" />
      <rect x="2" y="26" width="38" height="9" rx="4.5" fill="#fff" stroke="#e7dccb" strokeWidth="1" />
      <circle cx="41" cy="8" r="6" fill="#fff" stroke="#e7dccb" strokeWidth="1" />
    </svg>
  );
}
