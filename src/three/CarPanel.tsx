import { Text } from "@react-three/drei";
import { useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { usePlcStore } from "../store/plcStore";
import { readBit, readWord } from "../plc/memory";
import {
  CAR_W,
  CAR_WALL,
  COP_X,
  COP_Z,
  COP_Y_OFFSET,
} from "./layout";

const matCopPlate = { color: "#cdd1da", roughness: 0.35, metalness: 0.85 };
const matCopBezel = { color: "#0f172a", roughness: 0.5, metalness: 0.6 };

// Tombol bulat dengan angka. Plate menempel di sisi DALAM dinding kanan kabin (-X dari permukaan dinding kanan).
// Plate normal: -X (menghadap interior cabin). Buttons protrude ke -X.

function CarButton({ floor, position }: { floor: 1 | 2 | 3; position: [number, number, number] }) {
  const pulse = usePlcStore((s) => s.pulseButton);
  const target = usePlcStore((s) => readWord(s.mem, "TARGET_FLOOR"));
  const held = usePlcStore((s) => s.plant.held[`CAR_F${floor}` as `CAR_F${1 | 2 | 3}`]);
  const isTarget = target === floor;
  const [hover, setHover] = useState(false);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    pulse(`CAR_F${floor}` as any);
  };

  const lit = held || isTarget;
  const ringColor = lit ? "#fbbf24" : hover ? "#fde68a" : "#475569";
  const ringEmissive = lit ? 1.5 : hover ? 0.4 : 0.05;
  const textColor = lit ? "#0f172a" : "#fbbf24";

  return (
    <group
      position={position}
      onClick={handleClick}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={(e) => { e.stopPropagation(); setHover(false); document.body.style.cursor = "default"; }}
    >
      {/* Bezel torus (faces -X i.e. interior). Default torus is in XY plane (axis +Z).
          Rotate -Z around Y axis to get axis -X. */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.045, 0.008, 12, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.9} />
      </mesh>
      {/* Cap: cylinder along X axis */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.008, 0, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.014, 24]} />
        <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={ringEmissive} roughness={0.4} metalness={0.6} />
      </mesh>
      {/* Floor number facing -X */}
      <Text
        position={[-0.016, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.05}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.002}
        outlineColor="#0c1220"
      >
        {String(floor)}
      </Text>
    </group>
  );
}

export function CarPanel() {
  // Mount di dinding kanan dalam kabin: X positif, normal -X.
  // Plate body: tipis di X, lebar di Y dan Z.
  return (
    <group position={[COP_X, COP_Y_OFFSET, COP_Z]}>
      {/* Plate (panel logam, normal -X) */}
      <mesh castShadow>
        <boxGeometry args={[0.025, 0.6, 0.18]} />
        <meshStandardMaterial {...matCopPlate} />
      </mesh>
      {/* Bezel inset */}
      <mesh position={[-0.014, 0, 0]}>
        <boxGeometry args={[0.005, 0.55, 0.14]} />
        <meshStandardMaterial {...matCopBezel} />
      </mesh>

      {/* Header label "FLOOR" */}
      <Text
        position={[-0.018, 0.24, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.025}
        color="#94a3b8"
        anchorX="center"
        anchorY="middle"
      >
        FLOOR
      </Text>

      {/* Tombol angka, dari atas: 3, 2, 1 */}
      <CarButton floor={3} position={[-0.025, 0.13, 0]} />
      <CarButton floor={2} position={[-0.025, 0.03, 0]} />
      <CarButton floor={1} position={[-0.025, -0.07, 0]} />

      {/* LED indikator status arah */}
      <DirectionLeds />
    </group>
  );
}

function DirectionLeds() {
  const motorUp = usePlcStore((s) => readBit(s.mem, "MOTOR_UP"));
  const motorDown = usePlcStore((s) => readBit(s.mem, "MOTOR_DOWN"));
  return (
    <group position={[-0.018, -0.2, 0]}>
      <mesh position={[0, 0.025, -0.03]}>
        <sphereGeometry args={[0.01, 12, 12]} />
        <meshStandardMaterial color={motorUp ? "#22c55e" : "#1f2937"} emissive={motorUp ? "#22c55e" : "#000"} emissiveIntensity={motorUp ? 1.5 : 0} />
      </mesh>
      <Text position={[-0.005, 0.025, -0.005]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.022} color={motorUp ? "#22c55e" : "#475569"} anchorX="left">UP</Text>
      <mesh position={[0, -0.02, -0.03]}>
        <sphereGeometry args={[0.01, 12, 12]} />
        <meshStandardMaterial color={motorDown ? "#22c55e" : "#1f2937"} emissive={motorDown ? "#22c55e" : "#000"} emissiveIntensity={motorDown ? 1.5 : 0} />
      </mesh>
      <Text position={[-0.005, -0.02, -0.005]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.022} color={motorDown ? "#22c55e" : "#475569"} anchorX="left">DN</Text>
    </group>
  );
}
