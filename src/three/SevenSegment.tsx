import { Text } from "@react-three/drei";
import { usePlcStore, FLOOR_Y } from "../store/plcStore";
import { readBit, readWord } from "../plc/memory";
import {
  DOOR_H,
  SHAFT_FRONT_Z,
  WALL_T,
  SHAFT_W_OUTER,
} from "./layout";

const matBlack = { color: "#040608", roughness: 0.6, metalness: 0.5 };
const matBezel = { color: "#1a1f2b", roughness: 0.5, metalness: 0.7 };

interface DisplayProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
  showArrows?: boolean;
}

function FloorDisplay({ position, rotation = [0, 0, 0], size = 1, showArrows = true }: DisplayProps) {
  const display = usePlcStore((s) => readWord(s.mem, "FLOOR_DISPLAY"));
  const motorUp = usePlcStore((s) => readBit(s.mem, "MOTOR_UP"));
  const motorDown = usePlcStore((s) => readBit(s.mem, "MOTOR_DOWN"));

  const w = 0.4 * size;
  const h = 0.18 * size;

  return (
    <group position={position} rotation={rotation}>
      {/* Bezel */}
      <mesh castShadow>
        <boxGeometry args={[w, h, 0.04 * size]} />
        <meshStandardMaterial {...matBezel} />
      </mesh>
      {/* Black inset (LED screen surface) */}
      <mesh position={[0, 0, 0.021 * size]}>
        <boxGeometry args={[w - 0.04 * size, h - 0.03 * size, 0.005]} />
        <meshStandardMaterial {...matBlack} emissive="#220500" emissiveIntensity={0.15} />
      </mesh>
      {/* Digit (red 7-seg style) */}
      <Text
        position={[showArrows ? -0.055 * size : 0, 0, 0.025 * size]}
        fontSize={0.13 * size}
        color="#ef4444"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.004 * size}
        outlineColor="#ff8888"
      >
        {display > 0 ? String(display) : "-"}
      </Text>
      {/* Arrow indicators (jika diminta) */}
      {showArrows && (
        <>
          <Text
            position={[+0.08 * size, +0.04 * size, 0.025 * size]}
            fontSize={0.04 * size}
            color={motorUp ? "#22c55e" : "#1f2937"}
            anchorX="center"
            anchorY="middle"
            outlineWidth={motorUp ? 0.002 : 0}
            outlineColor="#16a34a"
          >
            ▲
          </Text>
          <Text
            position={[+0.08 * size, -0.04 * size, 0.025 * size]}
            fontSize={0.04 * size}
            color={motorDown ? "#22c55e" : "#1f2937"}
            anchorX="center"
            anchorY="middle"
          >
            ▼
          </Text>
        </>
      )}
    </group>
  );
}

export function SevenSegment() {
  // Display di tiap lantai - di atas door header pada front wall, menghadap landing (+Z)
  return (
    <>
      {[1, 2, 3].map((f) => (
        <FloorDisplay
          key={f}
          position={[0, FLOOR_Y[f] + DOOR_H + 0.45, SHAFT_FRONT_Z + WALL_T + 0.025]}
          size={1.0}
        />
      ))}
    </>
  );
}
