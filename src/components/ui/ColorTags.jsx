'use client';

import useStore from '@/store/useStore';
import { PRODUCTS } from '@/data/products';
import styles from './ColorTags.module.css';

export default function ColorTags() {
  const selected = useStore((s) => s.selected);
  const activeVariant = useStore((s) => s.variant);
  const setVariant = useStore((s) => s.setVariant);

  if (selected === null) return null;

  const product = PRODUCTS[selected];
  if (!product || !product.variants || product.variants.length <= 1) return null;

  return (
    <div className={styles.container} role="group" aria-label="Colour variants">
      {product.variants.map((v, idx) => {
        const isActive = idx === activeVariant;
        return (
          <button
            key={v.color}
            type="button"
            className={`${styles.tagBtn} ${isActive ? styles.tagActive : ''}`}
            onClick={() => setVariant(idx)}
            aria-label={`Select ${v.color} colour`}
            aria-pressed={isActive}
          >
            <span className={styles.hook} aria-hidden="true" />
            <span
              className={styles.card}
              style={{ backgroundColor: v.hex }}
            >
              {isActive && <span className={styles.dotBadge} />}
            </span>
            <span className={styles.colorLabel}>{v.color}</span>
          </button>
        );
      })}
    </div>
  );
}
