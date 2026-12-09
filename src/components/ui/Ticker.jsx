'use client';

import { BRAND } from '@/data/products';
import styles from './Ticker.module.css';

const PHRASE = `NEW DROPS • ${BRAND.city} • ${BRAND.tagline} • `;
const REPEATED_BLOCK = Array.from({ length: 8 }, () => PHRASE).join('');

export default function Ticker() {
  return (
    <div className={styles.ticker} aria-label="Brand announcement ticker">
      <div className={styles.track}>
        <span className={styles.segment}>{REPEATED_BLOCK}</span>
        <span className={styles.segment} aria-hidden="true">
          {REPEATED_BLOCK}
        </span>
      </div>
    </div>
  );
}
