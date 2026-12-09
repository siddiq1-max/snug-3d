'use client';

// Spatial layout constants shared with Garment.jsx and Hanger.jsx
export const GARMENT_SPACING = 0.68; // Distance along X between adjacent garments
export const RAIL_Y = 0.87; // Y elevation of the horizontal metal bar
export const HANGER_APEX_Y = 0.74; // Y elevation where the hanger triangle apex meets the neckline
const RAIL_RADIUS = 0.017; // Cross-section radius of chrome rail
const RAIL_OVERHANG = 0.78; // Extra rail length extending past outer garments
const END_CAP_RADIUS = 0.024;
const END_CAP_WIDTH = 0.025;
const SUSPENSION_ROD_HEIGHT = 3.2;
const SUSPENSION_ROD_RADIUS = 0.0045;
const HOOK_RING_RADIUS = 0.022;

export default function Rack({ count = 4 }) {
  const spanWidth = Math.max(0, count - 1) * GARMENT_SPACING + RAIL_OVERHANG * 2;
  const halfSpan = spanWidth / 2;

  const hookPositions = Array.from({ length: count }, (_, idx) => {
    return (idx - (count - 1) / 2) * GARMENT_SPACING;
  });

  return (
    <group position={[0, RAIL_Y, 0]}>
      {/* Main horizontal brushed-chrome clothing rail */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[RAIL_RADIUS, RAIL_RADIUS, spanWidth, 24]} />
        <meshStandardMaterial color="#d8d8de" metalness={1} roughness={0.2} />
      </mesh>

      {/* Left & right machined chrome end caps and ceiling suspension cables */}
      {[-halfSpan, halfSpan].map((xPos, i) => (
        <group key={i} position={[xPos, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry
              args={[END_CAP_RADIUS, END_CAP_RADIUS, END_CAP_WIDTH, 24]}
            />
            <meshStandardMaterial color="#c9c9d0" metalness={1} roughness={0.18} />
          </mesh>

          <mesh position={[i === 0 ? 0.14 : -0.14, SUSPENSION_ROD_HEIGHT / 2, 0]}>
            <cylinderGeometry
              args={[
                SUSPENSION_ROD_RADIUS,
                SUSPENSION_ROD_RADIUS,
                SUSPENSION_ROD_HEIGHT,
                12,
              ]}
            />
            <meshStandardMaterial color="#b4b4bc" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Small chrome guide collars on the rail above each garment */}
      {hookPositions.map((xPos, idx) => (
        <mesh key={idx} position={[xPos, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[HOOK_RING_RADIUS, 0.004, 10, 20]} />
          <meshStandardMaterial color="#c4c4cc" metalness={1} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}
