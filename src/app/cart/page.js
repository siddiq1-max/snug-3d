'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/ui/Header';
import Ticker from '@/components/ui/Ticker';
import { PRODUCTS, formatPriceINR } from '@/data/products';
import useStore from '@/store/useStore';
import styles from './CartPage.module.css';

function CartThumbnail({ variant, name }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!variant?.front || imgFailed) {
    return (
      <div
        className={styles.thumbSwatch}
        style={{ backgroundColor: variant?.hex || '#141414' }}
        aria-label={name}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant.front}
      alt={name}
      className={styles.thumbImg}
      onError={() => setImgFailed(true)}
    />
  );
}

export default function CartPage() {
  const cart = useStore((s) => s.cart);
  const hydrateCart = useStore((s) => s.hydrateCart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);

  const [checkoutMessage, setCheckoutMessage] = useState('');

  useEffect(() => {
    hydrateCart();
  }, [hydrateCart]);

  const enrichedItems = cart
    .map((item, idx) => {
      const product = PRODUCTS.find((p) => p.id === item.id);
      if (!product) return null;
      const variant = product.variants[item.variantIndex] || product.variants[0];
      return {
        ...item,
        cartIndex: idx,
        product,
        variant,
        subtotal: product.price * item.qty,
      };
    })
    .filter(Boolean);

  const total = enrichedItems.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <>
      <Header showCloseOnSelect={false} />
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.topRow}>
            <h1 className={styles.heading}>YOUR BAG</h1>
            <Link href="/" className={styles.backLink}>
              ← CONTINUE BROWSING RACK
            </Link>
          </div>

          {enrichedItems.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyText}>YOUR SNUG WRLD BAG IS EMPTY.</p>
              <Link href="/" className="pill-btn">
                EXPLORE 3D WARDROBE
              </Link>
            </div>
          ) : (
            <>
              <div className={styles.list}>
                {enrichedItems.map((entry) => (
                  <div
                    key={`${entry.id}-${entry.variantIndex}-${entry.size}`}
                    className={styles.row}
                  >
                    <div className={styles.thumb}>
                      <CartThumbnail
                        variant={entry.variant}
                        name={entry.product.name}
                      />
                    </div>

                    <div className={styles.itemInfo}>
                      <Link
                        href={`/product/${entry.product.id}?variant=${entry.variantIndex}`}
                        className={styles.itemName}
                      >
                        {entry.product.name}
                      </Link>
                      <p className={styles.itemMeta}>
                        COLOUR: {entry.variant.color} &nbsp;•&nbsp; SIZE: {entry.size}
                      </p>
                      <p className={styles.itemMeta}>
                        UNIT: {formatPriceINR(entry.product.price)}
                      </p>
                    </div>

                    <div className={styles.qtyControls}>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateCartQty(entry.cartIndex, -1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className={styles.qtyVal}>{entry.qty}</span>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateCartQty(entry.cartIndex, 1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <div className={styles.priceCol}>
                      <span className={styles.subtotal}>
                        {formatPriceINR(entry.subtotal)}
                      </span>
                      <button
                        type="button"
                        className={styles.removeBtn}
                        onClick={() => removeFromCart(entry.cartIndex)}
                      >
                        REMOVE
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.summary}>
                <div className={styles.totalRow}>
                  <span className={styles.totalLabel}>TOTAL</span>
                  <span className={styles.totalAmount}>{formatPriceINR(total)}</span>
                </div>

                <button
                  type="button"
                  className={styles.checkoutBtn}
                  onClick={() => setCheckoutMessage('Checkout coming soon')}
                >
                  CHECKOUT
                </button>

                {checkoutMessage && (
                  <div className={styles.checkoutNote} role="status">
                    {checkoutMessage}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      <Ticker />
    </>
  );
}
