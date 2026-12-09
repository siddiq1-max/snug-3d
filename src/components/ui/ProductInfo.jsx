'use client';

import Link from 'next/link';
import useStore from '@/store/useStore';
import { PRODUCTS } from '@/data/products';
import styles from './ProductInfo.module.css';

export default function ProductInfo() {
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const variant = useStore((s) => s.variant);
  const side = useStore((s) => s.side);
  const flip = useStore((s) => s.flip);
  const mobileOffset = useStore((s) => s.mobileOffset);
  const setMobileOffset = useStore((s) => s.setMobileOffset);

  // Rack overview mode: show hovered item preview or mobile swipe indicator
  if (selected === null) {
    const hoveredProduct = hovered !== null ? PRODUCTS[hovered] : null;
    const maxOffset = Math.max(0, PRODUCTS.length - 3);

    return (
      <div className={styles.wrapper}>
        {hoveredProduct ? (
          <div className={`${styles.controlsRow} ${styles.interactive}`}>
            <p className={styles.hoverMeta}>
              {hoveredProduct.name} — {hoveredProduct.variants[0]?.color}
            </p>
            <Link href={`/product/${hoveredProduct.id}`} className="pill-btn">
              SEE AVAILABILITY
            </Link>
          </div>
        ) : (
          <>
            <div className={styles.mobileDots}>
              {Array.from({ length: maxOffset + 1 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show rack slice ${i + 1}`}
                  className={`${styles.dot} ${mobileOffset === i ? styles.dotActive : ''}`}
                  onClick={() => setMobileOffset(i)}
                />
              ))}
            </div>
            <p className={styles.swipeHint}>SWIPE RACK • TAP PIECE TO INSPECT</p>
          </>
        )}
      </div>
    );
  }

  // Zoom view mode: show title, FRONT/BACK pill toggle, and SEE AVAILABILITY link
  const product = PRODUCTS[selected];
  if (!product) return null;

  const activeVariant = product.variants[variant] || product.variants[0];
  const backAvailable = product.backAvailable !== false;

  return (
    <div className={`${styles.wrapper} ${styles.interactive}`}>
      <h1 className={styles.zoomTitle}>{product.name}</h1>
      <div className={styles.controlsRow}>
        <div className={styles.toggleGroup} role="group" aria-label="Garment side">
          <button
            type="button"
            className={`${styles.toggleBtn} ${side === 'front' ? styles.toggleActive : ''}`}
            onClick={() => {
              if (side !== 'front') flip();
            }}
          >
            FRONT
          </button>
          <button
            type="button"
            disabled={!backAvailable}
            title={backAvailable ? 'View back' : 'Back photo not available'}
            className={`${styles.toggleBtn} ${
              !backAvailable
                ? styles.toggleDisabled
                : side === 'back'
                  ? styles.toggleActive
                  : ''
            }`}
            onClick={() => {
              if (backAvailable && side !== 'back') flip();
            }}
          >
            BACK
          </button>
        </div>

        <Link
          href={`/product/${product.id}?variant=${variant}`}
          className="pill-btn"
          aria-label={`See availability for ${product.name} in ${activeVariant?.color}`}
        >
          SEE AVAILABILITY →
        </Link>
      </div>
    </div>
  );
}
