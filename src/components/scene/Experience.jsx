'use client';

import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useGLTF, useTexture } from '@react-three/drei';
import { PRODUCTS } from '@/data/products';
import useStore from '@/store/useStore';
import Rack from './Rack';
import Garment from './Garment';
import CameraRig from './CameraRig';

// Preload all garment PNG textures & any .glb models configured on variants
PRODUCTS.forEach((product) => {
  product.variants.forEach((variant) => {
    if (variant.model) {
      useGLTF.preload(variant.model);
    }
    if (variant.front) {
      useTexture.preload(variant.front);
    }
    if (variant.back) {
      useTexture.preload(variant.back);
    }
  });
});

// Fallback procedural studio environment if external preset HDRI fails to fetch
class EnvErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[0, 4, 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[8, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[-4, 1, 2]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[4, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[4, 1, 2]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[4, 4, 1]}
          />
        </Environment>
      );
    }
    return this.props.children;
  }
}

const MOBILE_BREAKPOINT = 768;
const SWIPE_THRESHOLD_PX = 36;

export default function Experience() {
  const [isMobile, setIsMobile] = useState(false);
  const touchStartX = useRef(null);

  const selected = useStore((s) => s.selected);
  const mobileOffset = useStore((s) => s.mobileOffset);
  const clearSelection = useStore((s) => s.clearSelection);
  const next = useStore((s) => s.next);
  const prev = useStore((s) => s.prev);
  const setMobileOffset = useStore((s) => s.setMobileOffset);

  // Track <768px responsive state
  useEffect(() => {
    const updateViewport = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // Keyboard navigation in zoom view (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (selected === null) return;
      if (e.key === 'Escape') {
        clearSelection();
      } else if (e.key === 'ArrowRight') {
        next();
      } else if (e.key === 'ArrowLeft') {
        prev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, clearSelection, next, prev]);

  const handleTouchStart = (e) => {
    if (!isMobile || selected !== null) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!isMobile || selected !== null || touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    if (deltaX < 0) {
      setMobileOffset(mobileOffset + 1);
    } else {
      setMobileOffset(mobileOffset - 1);
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.16, 5.2], fov: 35 }}
        onPointerMissed={() => {
          if (selected !== null) {
            clearSelection();
          }
        }}
      >
        {/* Seamless off-white gallery studio background with no floor horizon line */}
        <color attach="background" args={['#EDEDED']} />

        {/* Soft studio lighting */}
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[2.5, 4, 3.5]}
          intensity={1.25}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <EnvErrorBoundary>
            <Environment preset="studio" />
          </EnvErrorBoundary>

          <Rack count={PRODUCTS.length} />

          {PRODUCTS.map((product, index) => (
            <Garment
              key={product.id}
              product={product}
              index={index}
              total={PRODUCTS.length}
              isMobile={isMobile}
            />
          ))}

          {/* Soft floating shadow underneath the hanging rack */}
          <ContactShadows
            position={[0, -0.68, 0]}
            opacity={0.35}
            scale={9}
            blur={2.5}
            far={2.4}
          />
        </Suspense>

        <CameraRig totalProducts={PRODUCTS.length} isMobile={isMobile} />
      </Canvas>
    </div>
  );
}
