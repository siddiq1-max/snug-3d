'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import useStore from '@/store/useStore';
import Hanger from './Hanger';
import { GARMENT_SPACING, HANGER_APEX_Y } from './Rack';

// Garment height scaling by category (tops align evenly; jackets/hoodies slightly longer)
const TOP_HEIGHT = 1.12;
const OUTERWEAR_HEIGHT = 1.24;
const CURVE_DEPTH = 0.05; // Subtle sine-curve Z bend so flat-lay cutouts feel volumetric
const PLANE_OFFSET_Z = 0.004; // Separation between front and back garment planes
const RACK_ANGLE_Y = 0.56; // Side-angled hang on the rail
const HOVER_ANGLE_Y = 0.08; // Rotated toward camera on hover
const HOVER_Z_LIFT = 0.25; // Z lift forward on hover
const ZOOM_FRONT_Z = 0.36; // Selected garment Z offset in zoom view
const ZOOM_BACK_Z = -0.38; // Background garments Z pushback in zoom view
const FADED_OPACITY = 0.15; // 15% opacity for background garments in zoom view
const SWAY_AMPLITUDE = 0.015; // Gentle idle Z sway
const SWAY_SPEED = 1.15;

function getGarmentHeight(type) {
  if (type === 'jacket' || type === 'hoodie') {
    return OUTERWEAR_HEIGHT;
  }
  return TOP_HEIGHT;
}

// Compute Y center so the garment's neckline sits right at HANGER_APEX_Y
function getGarmentCenterY(product, garmentHeight) {
  const neckOffsetRatio = product.hangerOffsetY ?? 0.065;
  return HANGER_APEX_Y + neckOffsetRatio * garmentHeight - garmentHeight / 2;
}

// Error boundary fallback if a texture or GLB URL fails to load
class GarmentErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Build a curved PlaneGeometry matching the photo's exact aspect ratio (no stretching)
function createCurvedGarmentGeometry(width, height, bendDepth) {
  const geom = new THREE.PlaneGeometry(width, height, 22, 22);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width / 2) / width;
    const arch = Math.sin(u * Math.PI) * bendDepth;
    const ripple = Math.sin(u * Math.PI * 3) * (1 - (y + height / 2) / height) * 0.007;
    pos.setZ(i, arch + ripple);
  }

  geom.computeVertexNormals();
  return geom;
}

// Minimal silhouette fallback only if an asset fails to load
function MissingAssetFallback({ product, variant, opacity = 1 }) {
  const height = getGarmentHeight(product.type);
  const centerY = getGarmentCenterY(product, height);
  return (
    <mesh position={[0, centerY, 0]}>
      <planeGeometry args={[height * 0.9, height]} />
      <meshStandardMaterial
        color={variant?.hex || '#222222'}
        transparent
        opacity={opacity}
      />
    </mesh>
  );
}

// Photo mode: real garment transparent PNG rendered at true aspect ratio
function PhotoGarment({ product, variant, opacity = 1 }) {
  const urls = useMemo(
    () => (variant.back ? [variant.front, variant.back] : [variant.front]),
    [variant.front, variant.back]
  );

  const textures = useTexture(urls);
  const frontTex = textures[0];
  const backTex = variant.back ? textures[1] : null;

  useMemo(() => {
    if (frontTex) {
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = 4;
    }
    if (backTex) {
      backTex.colorSpace = THREE.SRGBColorSpace;
      backTex.anisotropy = 4;
    }
  }, [frontTex, backTex]);

  // Derive exact aspect ratio from the loaded image (or manifest value) so nothing stretches
  const naturalAspect =
    frontTex?.image?.width && frontTex?.image?.height
      ? frontTex.image.width / frontTex.image.height
      : variant.aspectRatio || 1;

  const garmentHeight = getGarmentHeight(product.type);
  const garmentWidth = garmentHeight * naturalAspect;
  const centerY = getGarmentCenterY(product, garmentHeight);

  const curvedGeom = useMemo(
    () => createCurvedGarmentGeometry(garmentWidth, garmentHeight, CURVE_DEPTH),
    [garmentWidth, garmentHeight]
  );

  return (
    <group position={[0, centerY, 0]}>
      {/* Front real-photo shell */}
      <mesh
        geometry={curvedGeom}
        position={[0, 0, PLANE_OFFSET_Z]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={frontTex}
          transparent
          alphaTest={0.5}
          roughness={0.86}
          metalness={0.02}
          opacity={opacity}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Back shell: real back PNG if available, otherwise subtle dark reverse silhouette */}
      <mesh
        geometry={curvedGeom}
        position={[0, 0, -PLANE_OFFSET_Z]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={backTex || frontTex}
          color={backTex ? '#ffffff' : '#2a2a2e'}
          transparent
          alphaTest={0.5}
          roughness={0.9}
          metalness={0.02}
          opacity={opacity}
          side={THREE.FrontSide}
        />
      </mesh>
    </group>
  );
}

// Optional .glb 3D model mode auto-scaled to garment height
function ModelGarment({ product, modelUrl, opacity = 1 }) {
  const { scene } = useGLTF(modelUrl);
  const targetHeight = getGarmentHeight(product.type);
  const centerY = getGarmentCenterY(product, targetHeight);

  const { clonedScene, scale, offset } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = size.y > 0.001 ? size.y : 1;
    const computedScale = targetHeight / safeHeight;

    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material = child.material.clone();
          child.material.transparent = opacity < 0.99 || child.material.transparent;
          child.material.opacity = opacity;
        }
      }
    });

    return {
      clonedScene: clone,
      scale: computedScale,
      offset: [
        -center.x * computedScale,
        -center.y * computedScale + centerY,
        -center.z * computedScale,
      ],
    };
  }, [scene, opacity, targetHeight, centerY]);

  return <primitive object={clonedScene} scale={scale} position={offset} />;
}

export function GarmentVisual({ product, variant, opacity = 1 }) {
  const fallback = (
    <MissingAssetFallback product={product} variant={variant} opacity={opacity} />
  );

  if (variant?.model) {
    return (
      <GarmentErrorBoundary resetKey={variant.model} fallback={fallback}>
        <Suspense fallback={fallback}>
          <ModelGarment product={product} modelUrl={variant.model} opacity={opacity} />
        </Suspense>
      </GarmentErrorBoundary>
    );
  }

  return (
    <GarmentErrorBoundary
      resetKey={`${variant?.front}-${variant?.back || ''}`}
      fallback={fallback}
    >
      <Suspense fallback={fallback}>
        <PhotoGarment product={product} variant={variant} opacity={opacity} />
      </Suspense>
    </GarmentErrorBoundary>
  );
}

export default function Garment({ product, index, total, isMobile }) {
  const selected = useStore((s) => s.selected);
  const activeVariantIdx = useStore((s) => s.variant);
  const side = useStore((s) => s.side);
  const hovered = useStore((s) => s.hovered);
  const transitionDir = useStore((s) => s.transitionDir);
  const mobileOffset = useStore((s) => s.mobileOffset);
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);

  const outerGroupRef = useRef();
  const swayGroupRef = useRef();
  const bodyGroupRef = useRef();
  const [opacityValue, setOpacityValue] = useState(1);
  const opacityObj = useRef({ value: 1 });

  const isSelected = selected === index;
  const isSomeSelected = selected !== null;
  const isHovered = hovered === index && !isSomeSelected;

  const isVisibleOnMobileRack =
    !isMobile ||
    isSomeSelected ||
    (index >= mobileOffset && index < mobileOffset + 3);

  const baseX = (index - (total - 1) / 2) * GARMENT_SPACING;
  const variantIndex = isSelected ? activeVariantIdx : 0;
  const currentVariant = product.variants[variantIndex] || product.variants[0];

  // Animate position & Y rotation (rack / hover / zoom / slide-in)
  useEffect(() => {
    const outer = outerGroupRef.current;
    const body = bodyGroupRef.current;
    if (!outer || !body) return;

    gsap.killTweensOf(outer.position);
    gsap.killTweensOf(outer.rotation);
    gsap.killTweensOf(body.rotation);
    gsap.killTweensOf(opacityObj.current);

    let targetZ = 0;
    let targetRotY = RACK_ANGLE_Y;
    let targetOpacity = 1;
    let duration = 0.55;
    let ease = 'power3.out';

    if (isSelected) {
      targetZ = ZOOM_FRONT_Z;
      targetRotY = 0;
      targetOpacity = 1;
      duration = 0.75;
      ease = 'power3.inOut';

      if (transitionDir !== 0) {
        gsap.set(outer.position, { x: baseX + transitionDir * 0.5 });
      }
    } else if (isSomeSelected) {
      targetZ = ZOOM_BACK_Z;
      targetRotY = RACK_ANGLE_Y;
      targetOpacity = FADED_OPACITY;
      duration = 0.75;
      ease = 'power3.inOut';
    } else if (isHovered) {
      targetZ = HOVER_Z_LIFT;
      targetRotY = HOVER_ANGLE_Y;
      targetOpacity = isVisibleOnMobileRack ? 1 : 0;
      duration = 0.4;
      ease = 'power3.out';
    } else {
      targetOpacity = isVisibleOnMobileRack ? 1 : 0;
      duration = 0.45;
      ease = 'power3.out';
    }

    gsap.to(outer.position, {
      x: baseX,
      z: targetZ,
      duration,
      ease,
    });

    gsap.to(outer.rotation, {
      y: targetRotY,
      duration,
      ease,
    });

    gsap.to(opacityObj.current, {
      value: targetOpacity,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => setOpacityValue(opacityObj.current.value),
    });

    return () => {
      gsap.killTweensOf(outer.position);
      gsap.killTweensOf(outer.rotation);
      gsap.killTweensOf(opacityObj.current);
    };
  }, [
    isSelected,
    isSomeSelected,
    isHovered,
    baseX,
    transitionDir,
    isVisibleOnMobileRack,
  ]);

  // Animate FRONT / BACK 180-degree flip only when backAvailable is true
  useEffect(() => {
    const body = bodyGroupRef.current;
    if (!body) return;

    gsap.killTweensOf(body.rotation);

    const canShowBack = product.backAvailable !== false;
    const targetFlipY = isSelected && canShowBack && side === 'back' ? Math.PI : 0;
    gsap.to(body.rotation, {
      y: targetFlipY,
      duration: 0.8,
      ease: 'power3.inOut',
    });

    return () => gsap.killTweensOf(body.rotation);
  }, [isSelected, side, product.backAvailable]);

  // Quick fade pulse when switching colour variants in zoom view
  useEffect(() => {
    if (!isSelected) return;
    gsap.killTweensOf(opacityObj.current);
    opacityObj.current.value = 0.35;
    setOpacityValue(0.35);

    gsap.to(opacityObj.current, {
      value: 1,
      duration: 0.35,
      ease: 'power2.out',
      onUpdate: () => setOpacityValue(opacityObj.current.value),
    });
  }, [variantIndex, isSelected]);

  useEffect(() => {
    if (isHovered) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
  }, [isHovered]);

  // Gentle idle sway around Z axis
  useFrame(({ clock }) => {
    if (!swayGroupRef.current) return;
    const t = clock.getElapsedTime();
    const amplitude = isSelected ? SWAY_AMPLITUDE * 0.35 : SWAY_AMPLITUDE;
    swayGroupRef.current.rotation.z =
      Math.sin(t * SWAY_SPEED + index * 1.15) * amplitude;
  });

  if (opacityValue <= 0.02 && !isVisibleOnMobileRack) {
    return null;
  }

  return (
    <group
      ref={outerGroupRef}
      position={[baseX, 0, 0]}
      rotation={[0, RACK_ANGLE_Y, 0]}
    >
      <group ref={swayGroupRef}>
        <group
          ref={bodyGroupRef}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (!isSomeSelected && isVisibleOnMobileRack) {
              setHovered(index);
            }
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            if (hovered === index) {
              setHovered(null);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!isSomeSelected && isVisibleOnMobileRack) {
              select(index);
            }
          }}
        >
          <Hanger opacity={opacityValue} />
          <GarmentVisual
            product={product}
            variant={currentVariant}
            opacity={opacityValue}
          />
        </group>
      </group>
    </group>
  );
}
