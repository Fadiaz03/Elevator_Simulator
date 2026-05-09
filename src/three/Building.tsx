import { ContactShadows } from "@react-three/drei";
import {
  WALL_T,
  FLOOR_H,
  FLOOR_Y,
  ROOF_Y,
  PIT_Y,
  SHAFT_W_INNER,
  SHAFT_D_INNER,
  SHAFT_W_OUTER,
  SHAFT_D_OUTER,
  LANDING_DEPTH,
  LANDING_W_OUTER,
  DOOR_OPENING_W,
  DOOR_H,
  SHAFT_FRONT_Z,
  SHAFT_BACK_Z,
  NUM_FLOORS,
} from "./layout";

// ----- Material palette ala Factory IO (warm grey concrete + brushed metal) -----
const matConcrete = { color: "#5b6473", roughness: 0.9, metalness: 0.05 };
const matConcreteDark = { color: "#3a414e", roughness: 0.85, metalness: 0.05 };
const matMetalDark = { color: "#2a3140", roughness: 0.5, metalness: 0.7 };
const matFrame = { color: "#a3a8b3", roughness: 0.4, metalness: 0.8 };
const matFloor = { color: "#6b7180", roughness: 0.7, metalness: 0.15 };
const matLanding = { color: "#7a8190", roughness: 0.75, metalness: 0.1 };
const matPit = { color: "#1a1f2b", roughness: 0.95, metalness: 0 };

// Helper: a box wall with both faces
function Wall({ size, position, mat = matConcrete }: { size: [number, number, number]; position: [number, number, number]; mat?: any }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}

/**
 * Front wall pieces tiap lantai - dipotong supaya ada lubang pintu setinggi DOOR_H.
 * Komposisi: header di atas pintu, side panel kiri, side panel kanan,
 * threshold tipis di bawah pintu (sill).
 */
function ShaftFrontWallPanel({ floorY }: { floorY: number }) {
  const wallTop = floorY + FLOOR_H;            // sampai slab lantai berikutnya
  const wallBottom = floorY;                   // mulai dari atas slab lantai ini
  const headerBottom = floorY + DOOR_H;        // top of door opening
  const headerHeight = wallTop - headerBottom; // ruang di atas pintu
  const sidePanelW = (SHAFT_W_OUTER - DOOR_OPENING_W) / 2; // 1.15 (untuk pocket pintu)
  const sidePanelCenterX = (DOOR_OPENING_W / 2 + SHAFT_W_OUTER / 2) / 2; // ~1.275

  return (
    <group>
      {/* Header (di atas opening pintu) */}
      <Wall
        size={[SHAFT_W_OUTER, headerHeight, WALL_T]}
        position={[0, headerBottom + headerHeight / 2, SHAFT_FRONT_Z + WALL_T / 2]}
        mat={matConcrete}
      />
      {/* Side panel kiri (pocket di balik pintu kiri) */}
      <Wall
        size={[sidePanelW, DOOR_H, WALL_T]}
        position={[-sidePanelCenterX, wallBottom + DOOR_H / 2, SHAFT_FRONT_Z + WALL_T / 2]}
        mat={matConcrete}
      />
      {/* Side panel kanan (pocket di balik pintu kanan) */}
      <Wall
        size={[sidePanelW, DOOR_H, WALL_T]}
        position={[+sidePanelCenterX, wallBottom + DOOR_H / 2, SHAFT_FRONT_Z + WALL_T / 2]}
        mat={matConcrete}
      />
      {/* Door header trim (frame metal di atas pintu) */}
      <Wall
        size={[DOOR_OPENING_W + 0.18, 0.08, WALL_T + 0.04]}
        position={[0, headerBottom + 0.04, SHAFT_FRONT_Z + WALL_T / 2 + 0.005]}
        mat={matFrame}
      />
      {/* Sill (threshold logam di bawah pintu) */}
      <Wall
        size={[DOOR_OPENING_W + 0.18, 0.05, 0.18]}
        position={[0, wallBottom + 0.025, SHAFT_FRONT_Z + 0.05]}
        mat={matFrame}
      />
    </group>
  );
}

export function Building() {
  return (
    <group>
      {/* ============== GROUND / PIT ============== */}
      <mesh position={[0, PIT_Y - 0.005, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial {...matPit} />
      </mesh>

      <ContactShadows
        position={[0, PIT_Y + 0.01, 2]}
        opacity={0.45}
        scale={20}
        blur={2}
        far={10}
        resolution={1024}
        color="#000000"
      />

      {/* ============== SHAFT ============== */}
      {/* Back wall (full height) */}
      <Wall
        size={[SHAFT_W_OUTER, ROOF_Y - PIT_Y, WALL_T]}
        position={[0, (ROOF_Y + PIT_Y) / 2, SHAFT_BACK_Z - WALL_T / 2]}
        mat={matConcreteDark}
      />
      {/* Left wall (full height) */}
      <Wall
        size={[WALL_T, ROOF_Y - PIT_Y, SHAFT_D_OUTER]}
        position={[-SHAFT_W_OUTER / 2 - WALL_T / 2, (ROOF_Y + PIT_Y) / 2, 0]}
        mat={matConcreteDark}
      />
      {/* Right wall (full height) */}
      <Wall
        size={[WALL_T, ROOF_Y - PIT_Y, SHAFT_D_OUTER]}
        position={[+SHAFT_W_OUTER / 2 + WALL_T / 2, (ROOF_Y + PIT_Y) / 2, 0]}
        mat={matConcreteDark}
      />
      {/* Front wall: dibuat per-floor dengan door opening */}
      {[1, 2, 3].map((f) => (
        <ShaftFrontWallPanel key={f} floorY={FLOOR_Y[f]} />
      ))}
      {/* Front wall: panel di atas lantai 3 (sampai roof) - tanpa door */}
      <Wall
        size={[SHAFT_W_OUTER, ROOF_Y - (FLOOR_Y[NUM_FLOORS] + FLOOR_H), WALL_T]}
        position={[0, (ROOF_Y + FLOOR_Y[NUM_FLOORS] + FLOOR_H) / 2, SHAFT_FRONT_Z + WALL_T / 2]}
        mat={matConcrete}
      />
      {/* Front wall: panel di pit (di bawah lantai 1) */}
      <Wall
        size={[SHAFT_W_OUTER, FLOOR_Y[1] - PIT_Y, WALL_T]}
        position={[0, (FLOOR_Y[1] + PIT_Y) / 2, SHAFT_FRONT_Z + WALL_T / 2]}
        mat={matConcrete}
      />
      {/* Roof of shaft */}
      <Wall
        size={[SHAFT_W_OUTER + 2 * WALL_T, WALL_T, SHAFT_D_OUTER + 2 * WALL_T]}
        position={[0, ROOF_Y + WALL_T / 2, 0]}
        mat={matMetalDark}
      />
      {/* Pit floor */}
      <Wall
        size={[SHAFT_W_OUTER, 0.1, SHAFT_D_OUTER]}
        position={[0, PIT_Y, 0]}
        mat={matMetalDark}
      />

      {/* ============== LANDING (di sisi +Z) ============== */}
      {[1, 2, 3].map((f) => {
        const slabY = FLOOR_Y[f];
        return (
          <group key={f}>
            {/* Slab lantai (HANYA di sisi landing, tidak masuk shaft) */}
            <mesh
              position={[0, slabY - 0.05, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH / 2]}
              receiveShadow castShadow
            >
              <boxGeometry args={[LANDING_W_OUTER, 0.1, LANDING_DEPTH]} />
              <meshStandardMaterial {...matLanding} />
            </mesh>
            {/* Side rail kiri & kanan landing */}
            <Wall
              size={[0.06, 1.0, LANDING_DEPTH]}
              position={[-LANDING_W_OUTER / 2 + 0.03, slabY + 0.5, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH / 2]}
              mat={matFrame}
            />
            <Wall
              size={[0.06, 1.0, LANDING_DEPTH]}
              position={[+LANDING_W_OUTER / 2 - 0.03, slabY + 0.5, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH / 2]}
              mat={matFrame}
            />
            {/* Landing front edge marker */}
            <Wall
              size={[LANDING_W_OUTER, 0.04, 0.06]}
              position={[0, slabY + 0.02, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH - 0.03]}
              mat={matFrame}
            />
            {/* Landing ceiling (bawah slab di atasnya) - tidak digambar untuk lantai paling atas */}
            {f < NUM_FLOORS && (
              <Wall
                size={[LANDING_W_OUTER, 0.04, LANDING_DEPTH]}
                position={[0, FLOOR_Y[f + 1] - 0.04, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH / 2]}
                mat={matFloor}
              />
            )}
          </group>
        );
      })}

      {/* Roof slab landing */}
      <mesh
        position={[0, ROOF_Y + 0.05, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH / 2]}
        receiveShadow castShadow
      >
        <boxGeometry args={[LANDING_W_OUTER, 0.1, LANDING_DEPTH]} />
        <meshStandardMaterial {...matLanding} />
      </mesh>
    </group>
  );
}
