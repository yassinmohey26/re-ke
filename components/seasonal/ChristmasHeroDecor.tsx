import styles from './Christmas.module.css';
import ChristmasFireworks from './ChristmasFireworks';

// Deterministic pseudo-random values so server and client render the same.
const rnd = (i: number, max: number) => (((i * 7919 + 104729) * 2654435761) % 4294967296) / 4294967296 * max;

const FLAKES = Array.from({ length: 50 }, (_, i) => ({
  left: `${rnd(i * 2 + 1, 100).toFixed(1)}%`,
  top: `${rnd(i * 3 + 7, 100).toFixed(1)}%`,
  size: `${(3 + rnd(i * 5 + 3, 4)).toFixed(1)}px`,
  duration: `${(10 + rnd(i * 7, 8)).toFixed(1)}s`,
  delay: `-${rnd(i * 11, 10).toFixed(1)}s`,
}));

const BULBS = [
  { x: 87, color: '#f3d38a' }, { x: 260, color: '#e35d5d' }, { x: 434, color: '#f3d38a' },
  { x: 607, color: '#5fbf8f' }, { x: 781, color: '#f3d38a' }, { x: 955, color: '#e35d5d' },
  { x: 1128, color: '#f3d38a' }, { x: 1302, color: '#5fbf8f' },
];

/** Falling snow + a light garland, drawn over the hero video (under the text). */
export default function ChristmasHeroDecor() {
  return (
    <div className={styles.heroDecor} aria-hidden="true">
      <svg className={styles.garland} viewBox="0 0 1389 40" preserveAspectRatio="none">
        <path
          d="M0 4 Q87 34 174 6 T347 6 T521 6 T694 6 T868 6 T1042 6 T1215 6 T1389 4"
          stroke="#1f5d45" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className={styles.bulbs}>
        {BULBS.map((b, i) => (
          <span
            key={i}
            className={styles.bulb}
            style={{ left: `${(b.x / 1389) * 100}%`, background: b.color, animationDelay: `${i * 0.3}s` }}
          />
        ))}
      </div>
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className={styles.flake}
          style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDuration: f.duration, animationDelay: f.delay }}
        />
      ))}
      <ChristmasFireworks />
    </div>
  );
}
