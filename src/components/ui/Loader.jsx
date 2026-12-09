'use client';

import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { BRAND } from '@/data/products';
import styles from './Loader.module.css';

export default function Loader() {
  const { active, progress } = useProgress();
  const [dismissed, setDismissed] = useState(false);

  // Fade out smoothly once initial assets settle (or after brief fallback timeout)
  useEffect(() => {
    if (!active && progress >= 100) {
      const t = setTimeout(() => setDismissed(true), 250);
      return () => clearTimeout(t);
    }
    const safety = setTimeout(() => setDismissed(true), 1400);
    return () => clearTimeout(safety);
  }, [active, progress]);

  if (dismissed) return null;

  const pct = Math.min(100, Math.round(progress || 100));

  return (
    <div className={`${styles.overlay} ${!active ? styles.hidden : ''}`}>
      <div className={styles.brand}>{BRAND.shortName}</div>
      <div className={styles.barTrack}>
        <div className={styles.barFill} style={{ width: `${pct}%` }} />
      </div>
      <div className={styles.label}>LOADING ARCHIVE {pct}%</div>
    </div>
  );
}
