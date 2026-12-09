'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import useStore from '@/store/useStore';
import { GARMENT_SPACING } from './Rack';

// Camera framing constants
const OVERVIEW_CAMERA_POS = { x: 0, y: 0.16, z: 5.2 }; // Default gallery overview
const MOBILE_OVERVIEW_Z = 4.65; // Closer Z on mobile so 3 garments fill the width
const ZOOM_DESKTOP_Z = 2.75; // Zoomed-in Z distance on desktop
const ZOOM_MOBILE_Z = 3.55; // Further back on <768px screens so garment + UI fit cleanly
const ZOOM_CAMERA_Y = 0.16;
const CAMERA_ANIM_DURATION = 1.0; // GSAP 1s transition per spec

export default function CameraRig({ totalProducts, isMobile }) {
  const { camera } = useThree();
  const selected = useStore((s) => s.selected);
  const mobileOffset = useStore((s) => s.mobileOffset);

  // Smoothly interpolated lookAt target updated by GSAP
  const lookAtTarget = useRef(new THREE.Vector3(0, 0.05, 0));

  useEffect(() => {
    // Kill any in-flight camera tweens before starting a new transition
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookAtTarget.current);

    if (selected === null) {
      // On mobile rack view, center camera over the active 3-garment window
      const mobileCenterIndex = mobileOffset + 1;
      const targetX = isMobile
        ? (mobileCenterIndex - (totalProducts - 1) / 2) * GARMENT_SPACING
        : OVERVIEW_CAMERA_POS.x;
      const targetZ = isMobile ? MOBILE_OVERVIEW_Z : OVERVIEW_CAMERA_POS.z;

      gsap.to(camera.position, {
        x: targetX,
        y: OVERVIEW_CAMERA_POS.y,
        z: targetZ,
        duration: CAMERA_ANIM_DURATION,
        ease: 'power3.inOut',
      });

      gsap.to(lookAtTarget.current, {
        x: targetX,
        y: 0.05,
        z: 0,
        duration: CAMERA_ANIM_DURATION,
        ease: 'power3.inOut',
      });
    } else {
      // Frame the selected garment cleanly in the center of the viewport
      const selectedX = (selected - (totalProducts - 1) / 2) * GARMENT_SPACING;
      const zoomZ = isMobile ? ZOOM_MOBILE_Z : ZOOM_DESKTOP_Z;

      gsap.to(camera.position, {
        x: selectedX,
        y: ZOOM_CAMERA_Y,
        z: zoomZ,
        duration: CAMERA_ANIM_DURATION,
        ease: 'power3.inOut',
      });

      gsap.to(lookAtTarget.current, {
        x: selectedX,
        y: 0.02,
        z: 0,
        duration: CAMERA_ANIM_DURATION,
        ease: 'power3.inOut',
      });
    }

    return () => {
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(lookAtTarget.current);
    };
  }, [selected, totalProducts, isMobile, mobileOffset, camera]);

  // Keep camera aimed at the animated lookAtTarget every frame
  useFrame(() => {
    camera.lookAt(lookAtTarget.current);
  });

  return null;
}
