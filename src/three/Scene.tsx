import { Canvas } from "@react-three/fiber";
import { Building } from "./Building";
import { Elevator } from "./Elevator";
import { LandingDoors } from "./LandingDoors";
import { HallPanel } from "./HallPanel";
import { SevenSegment } from "./SevenSegment";
import { CameraRig } from "./CameraPresets";
import { ScanLoop } from "./ScanLoop";
import { Mannequins } from "./Mannequin";
import { FLOOR_Y, SHAFT_FRONT_Z, LANDING_DEPTH, WALL_T, NUM_FLOORS, ROOF_Y } from "./layout";

// Spotlight di tiap landing untuk industri feel.
// Lampu menempel persis di plafon (drop ceiling antar lantai atau roof slab di lantai 3).
function LandingLight({ floor }: { floor: 1 | 2 | 3 }) {
  // Bottom face of ceiling pada lantai ini
  // - Lantai 1, 2: drop ceiling di Y = FLOOR_Y[f+1] - 0.06 (drop ceiling box bottom)
  // - Lantai 3:    bottom of roof slab di Y = ROOF_Y
  const ceilingY = floor < NUM_FLOORS ? FLOOR_Y[floor + 1] - 0.06 : ROOF_Y;
  // Fixture box flush di bawah plafon (touching ceiling dari bawah)
  const fixtureBoxY = ceilingY - 0.03;     // box height 0.06 -> top di Y=ceilingY
  const emissiveY  = ceilingY - 0.065;     // emissive panel di bawah box (height 0.01)
  const xz: [number, number, number] = [0, 0, SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH * 0.5];

  return (
    <>
      <pointLight
        position={[xz[0], ceilingY - 0.12, xz[2]]}
        intensity={0.6}
        distance={6}
        color="#cfe7ff"
        castShadow
      />
      {/* Fixture body */}
      <mesh position={[xz[0], fixtureBoxY, xz[2]]} castShadow>
        <boxGeometry args={[0.6, 0.06, 0.25]} />
        <meshStandardMaterial color="#1a2030" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Emissive panel */}
      <mesh position={[xz[0], emissiveY, xz[2]]}>
        <boxGeometry args={[0.55, 0.01, 0.20]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={1.6} />
      </mesh>
    </>
  );
}

export function Scene() {
  return (
    <Canvas
      shadows
      camera={{ position: [9, 6.5, 12], fov: 48 }}
      gl={{ antialias: true, toneMappingExposure: 1.0 }}
      style={{ background: "linear-gradient(180deg, #060a1a 0%, #0a0f23 60%, #131a2e 100%)" }}
    >
      {/* Ambient + key light */}
      <ambientLight intensity={0.35} color="#dbe7ff" />
      <hemisphereLight args={["#9bb4dd", "#1a1d2e", 0.45]} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={1.05}
        color="#ffffff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-5}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
      />
      {/* Cool fill */}
      <directionalLight position={[-10, 6, -8]} intensity={0.25} color="#22d3ee" />

      {/* Per-floor landing lights */}
      {[1, 2, 3].map((f) => <LandingLight key={f} floor={f as 1 | 2 | 3} />)}

      <ScanLoop />

      <Building />
      <Elevator />
      <LandingDoors />
      <HallPanel />
      <SevenSegment />
      <Mannequins />

      <CameraRig />
    </Canvas>
  );
}
