'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { HANGER_APEX_Y, RAIL_Y } from './Rack';

// Shared geometry constants for the chrome wire hanger
const HANGER_WIRE_RADIUS = 0.0055; // Wire thickness in Three.js world units
const HOOK_RADIUS = 0.036; // Curvature radius of top hook that sits on the rail
const SHOULDER_HALF_WIDTH = 0.2; // Half-width of shoulder bar tucked cleanly inside collars
const SHOULDER_DROP_Y = -0.14; // Vertical drop from apex to shoulder corners
// Stem connects hanger apex (HANGER_APEX_Y) up to hook base below RAIL_Y
const NECK_HEIGHT = Math.max(0.04, RAIL_Y - HANGER_APEX_Y - HOOK_RADIUS * 0.45);

export default function Hanger({ opacity = 1 }) {
  // Build a continuous smooth triangular wire curve for the hanger shoulders & bottom bar
  const bodyGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-SHOULDER_HALF_WIDTH, SHOULDER_DROP_Y, 0),
      new THREE.Vector3(0, SHOULDER_DROP_Y - 0.015, 0),
      new THREE.Vector3(SHOULDER_HALF_WIDTH, SHOULDER_DROP_Y, 0),
      new THREE.Vector3(0, 0, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.25);
    return new THREE.TubeGeometry(curve, 48, HANGER_WIRE_RADIUS, 8, true);
  }, []);

  const isFaded = opacity < 0.99;

  return (
    // Tucked slightly behind (-0.012 Z) so the shoulder wire sits naturally inside the collar
    <group position={[0, HANGER_APEX_Y, -0.012]}>
      {/* Curved top hook wrapping around the horizontal rack bar at RAIL_Y */}
      <mesh position={[0, NECK_HEIGHT + HOOK_RADIUS * 0.55, 0]} rotation={[0, 0, -Math.PI * 0.15]}>
        <torusGeometry args={[HOOK_RADIUS, HANGER_WIRE_RADIUS, 10, 28, Math.PI * 1.4]} />
        <meshStandardMaterial
          color="#c8c8ce"
          metalness={0.95}
          roughness={0.22}
          transparent={isFaded}
          opacity={opacity}
        />
      </mesh>

      {/* Vertical stem rising cleanly out of the garment neckline center */}
      <mesh position={[0, NECK_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[HANGER_WIRE_RADIUS, HANGER_WIRE_RADIUS, NECK_HEIGHT, 10]} />
        <meshStandardMaterial
          color="#c8c8ce"
          metalness={0.95}
          roughness={0.22}
          transparent={isFaded}
          opacity={opacity}
        />
      </mesh>

      {/* Triangular wire shoulder body */}
      <mesh geometry={bodyGeometry} castShadow>
        <meshStandardMaterial
          color="#d2d2d8"
          metalness={0.95}
          roughness={0.22}
          transparent={isFaded}
          opacity={opacity}
        />
      </mesh>
    </group>
  );
}
