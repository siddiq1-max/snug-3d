'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import useStore from '@/store/useStore';
import { BRAND } from '@/data/products';
import styles from './Header.module.css';

export default function Header({ showCloseOnSelect = true }) {
  const [aboutOpen, setAboutOpen] = useState(false);
  const selected = useStore((s) => s.selected);
  const clearSelection = useStore((s) => s.clearSelection);
  const cart = useStore((s) => s.cart);
  const hydrateCart = useStore((s) => s.hydrateCart);

  useEffect(() => {
    hydrateCart();
  }, [hydrateCart]);

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.navBtn}
            onClick={() => setAboutOpen(true)}
          >
            ABOUT
          </button>
        </div>

        <div className={styles.center}>
          <Link
            href="/"
            className={styles.logoWrap}
            onClick={() => clearSelection()}
            aria-label={`${BRAND.name} Home`}
          >
            <span className={styles.logoText}>{BRAND.shortName}</span>
          </Link>
        </div>

        <div className={styles.right}>
          {showCloseOnSelect && selected !== null && (
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => clearSelection()}
              aria-label="Close garment zoom view"
            >
              CLOSE ×
            </button>
          )}
          <Link href="/cart" className={styles.navBtn}>
            CART ({totalCount})
          </Link>
        </div>
      </header>

      {aboutOpen && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setAboutOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="About SNUG WRLD"
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalTop}>
              <h2 className={styles.modalTitle}>
                {BRAND.name} — {BRAND.city}
              </h2>
              <button
                type="button"
                className="pill-btn"
                onClick={() => setAboutOpen(false)}
              >
                CLOSE ×
              </button>
            </div>
            <p className={styles.modalBody}>
              {BRAND.tagline}. Founded in {BRAND.city}, {BRAND.name} crafts
              limited-run heavyweight streetwear pieces presented inside an
              interactive digital archive rail.
            </p>
            <div className={styles.modalHints}>
              <div>• Hover a hanging piece to preview it forward</div>
              <div>• Click any garment to zoom &amp; switch colour tags</div>
              <div>• Use ← / → arrows or Esc to browse the rack</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
