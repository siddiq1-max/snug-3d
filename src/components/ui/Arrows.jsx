'use client';

import useStore from '@/store/useStore';
import styles from './Arrows.module.css';

export default function Arrows() {
  const selected = useStore((s) => s.selected);
  const prev = useStore((s) => s.prev);
  const next = useStore((s) => s.next);

  if (selected === null) return null;

  return (
    <>
      <button
        type="button"
        className={`${styles.arrowBtn} ${styles.left}`}
        onClick={() => prev()}
        aria-label="Previous garment"
      >
        ←
      </button>
      <button
        type="button"
        className={`${styles.arrowBtn} ${styles.right}`}
        onClick={() => next()}
        aria-label="Next garment"
      >
        →
      </button>
    </>
  );
}
