'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { BRAND, PRODUCTS, formatPriceINR } from '@/data/products';
import useStore from '@/store/useStore';
import { GarmentVisual } from '@/components/scene/Garment';
import Hanger from '@/components/scene/Hanger';
import Ticker from '@/components/ui/Ticker';
import styles from './ProductPage.module.css';

function ProductViewer({ product, variant }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.05, 2.35], fov: 35 }}
    >
      <color attach="background" args={['#151518']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.4} castShadow />
      <directionalLight position={[-3, 1.5, -2]} intensity={0.55} />

      <Suspense fallback={null}>
        {/* Procedural studio lightformers ensure zero external HDRI failures */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2}
            position={[0, 3, 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[-3, 0, 2]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[3, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[3, 0, -2]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[3, 3, 1]}
          />
        </Environment>

        <group position={[0, -0.22, 0]}>
          <Hanger opacity={1} />
          <GarmentVisual product={product} variant={variant} opacity={1} />
        </group>
      </Suspense>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={1.2}
        minPolarAngle={Math.PI * 0.32}
        maxPolarAngle={Math.PI * 0.68}
      />
    </Canvas>
  );
}

function ProductDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const product = useMemo(
    () => PRODUCTS.find((p) => p.id === params?.id),
    [params?.id]
  );

  const initialVariantParam = Number(searchParams?.get('variant'));
  const [variantIndex, setVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('M');
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const cart = useStore((s) => s.cart);
  const addToCart = useStore((s) => s.addToCart);
  const hydrateCart = useStore((s) => s.hydrateCart);

  useEffect(() => {
    hydrateCart();
  }, [hydrateCart]);

  useEffect(() => {
    if (
      product &&
      Number.isInteger(initialVariantParam) &&
      initialVariantParam >= 0 &&
      initialVariantParam < product.variants.length
    ) {
      setVariantIndex(initialVariantParam);
    }
  }, [product, initialVariantParam]);

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

  if (!product) {
    return (
      <main className={styles.page}>
        <div className={styles.notFound}>
          <h1 className={styles.title}>GARMENT NOT FOUND</h1>
          <Link href="/" className="pill-btn">
            ← RETURN TO 3D RACK
          </Link>
        </div>
        <Ticker />
      </main>
    );
  }

  const activeVariant = product.variants[variantIndex] || product.variants[0];

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      variantIndex,
      size: selectedSize,
      qty,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleBuyNow = () => {
    addToCart({
      id: product.id,
      variantIndex,
      size: selectedSize,
      qty,
    });
    router.push('/cart');
  };

  return (
    <main className={styles.page}>
      {/* Product page top nav: brand links left, logo + cart icon right */}
      <nav className={styles.topNav}>
        <div className={styles.navLinks}>
          <Link href="/" className={styles.navLink}>
            ← SNUG ARCHIVE
          </Link>
          <Link href="/" className={`${styles.navLink} ${styles.hideMobile}`}>
            NEW ARRIVALS
          </Link>
          <Link href="/" className={`${styles.navLink} ${styles.hideMobile}`}>
            {BRAND.city}
          </Link>
        </div>

        <div className={styles.navRight}>
          <Link href="/" aria-label={`${BRAND.name} Home`}>
            <span className={styles.logoText}>{BRAND.shortName}</span>
          </Link>
          <Link href="/cart" className={styles.cartLink} aria-label="View shopping bag">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M6 7h12l-1 13H7L6 7z" />
              <path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <span>CART ({totalCount})</span>
          </Link>
        </div>
      </nav>

      <div className={styles.grid}>
        {/* Left 60%: dark-background interactive 3D garment viewer */}
        <section className={styles.viewerPane} aria-label="3D garment preview">
          <ProductViewer product={product} variant={activeVariant} />
          <span className={styles.viewerBadge}>DRAG TO ROTATE 360°</span>
        </section>

        {/* Right 40%: product configuration & details */}
        <section className={styles.infoPane}>
          <div>
            <h1 className={styles.title}>{product.name}</h1>
            <p className={styles.price}>{formatPriceINR(product.price)}</p>
          </div>

          <div>
            <p className={styles.sectionLabel}>COLOUR — {activeVariant.color}</p>
            <div className={styles.optionRow}>
              {product.variants.map((v, idx) => (
                <button
                  key={v.color}
                  type="button"
                  onClick={() => setVariantIndex(idx)}
                  className={`${styles.colorBtn} ${
                    idx === variantIndex ? styles.optionActive : ''
                  }`}
                >
                  <span
                    className={styles.colorDot}
                    style={{ backgroundColor: v.hex }}
                  />
                  <span>{v.color}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={styles.sectionLabel}>SIZE</p>
            <div className={styles.sizeGrid}>
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`${styles.sizeBtn} ${
                    selectedSize === size ? styles.sizeActive : ''
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={styles.sectionLabel}>QUANTITY</p>
            <div className={styles.stepper}>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className={styles.stepValue}>{qty}</span>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => setQty((q) => q + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.addBtn}
              onClick={handleAddToCart}
            >
              {addedFeedback ? 'ADDED TO CART ✓' : 'ADD TO CART'}
            </button>
            <button
              type="button"
              className={styles.buyBtn}
              onClick={handleBuyNow}
            >
              BUY NOW
            </button>
            {addedFeedback && (
              <p className={styles.addedNotice}>
                ITEM ADDED TO BAG —{' '}
                <Link href="/cart" style={{ textDecoration: 'underline' }}>
                  VIEW CART
                </Link>
              </p>
            )}
          </div>

          <p className={styles.description}>{product.description}</p>

          {product.details && (
            <ul className={styles.detailsList}>
              {product.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Ticker />
    </main>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={null}>
      <ProductDetailContent />
    </Suspense>
  );
}
