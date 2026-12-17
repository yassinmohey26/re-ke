'use client';

import { FIREWORK_DAYS } from '@/lib/seasonal';
import { useNow, viennaMonthDay } from './useNow';
import styles from './Christmas.module.css';

const BURSTS = [
  { x: 330, y: 120, r: 70, color: '#f3d38a', delay: 0 },
  { x: 520, y: 220, r: 55, color: '#e35d5d', delay: 0.9 },
  { x: 200, y: 280, r: 45, color: '#5fbf8f', delay: 1.6 },
  { x: 560, y: 70, r: 40, color: '#ffffff', delay: 2.1 },
];

const rays = (x: number, y: number, r: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    return { x1: x + Math.cos(a) * r * 0.25, y1: y + Math.sin(a) * r * 0.25, x2: x + Math.cos(a) * r, y2: y + Math.sin(a) * r };
  });

/** Fireworks over the hero video, only on New Year's Eve and New Year's Day. */
export default function ChristmasFireworks() {
  const now = useNow(60_000);
  if (now === null || !FIREWORK_DAYS.includes(viennaMonthDay(now))) return null;
  return (
    <svg className={styles.fireworks} viewBox="0 0 640 360" aria-hidden="true">
      {BURSTS.map((b, i) => (
        <g key={i} className={styles.burst} style={{ animationDelay: `${b.delay}s` }} stroke={b.color} fill={b.color} strokeWidth="2" strokeLinecap="round">
          {rays(b.x, b.y, b.r).map((l, j) => (
            <line key={j} x1={l.x1.toFixed(1)} y1={l.y1.toFixed(1)} x2={l.x2.toFixed(1)} y2={l.y2.toFixed(1)} />
          ))}
          {rays(b.x, b.y, b.r * 1.12).map((l, j) => (
            <circle key={j} cx={l.x2.toFixed(1)} cy={l.y2.toFixed(1)} r="2.5" stroke="none" />
          ))}
        </g>
      ))}
    </svg>
  );
}
