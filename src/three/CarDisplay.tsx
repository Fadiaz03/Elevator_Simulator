import { Text } from "@react-three/drei";
import { usePlcStore } from "../store/plcStore";
import { readBit, readWord } from "../plc/memory";
import { CAR_D, CAR_WALL, DOOR_H } from "./layout";

const matBlack = { color: "#040608", roughness: 0.6, metalness: 0.5 };
const matBezel = { color: "#1a1f2b", roughness: 0.5, metalness: 0.7 };

// Display di dalam kabin, mounted di front wall (di atas pintu kabin),
// menghadap -Z (ke arah belakang kabin / pengguna)
export function CarDisplay() {
  const display = usePlcStore((s) => readWord(s.mem, "FLOOR_DISPLAY"));
  const motorUp = usePlcStore((s) => readBit(s.mem, "MOTOR_UP"));
  const motorDown = usePlcStore((s) => readBit(s.mem, "MOTOR_DOWN"));

  // Posisi: di atas pintu kabin, di front wall, normal -Z
  const py = DOOR_H + 0.25;
  const pz = +CAR_D / 2 - CAR_WALL - 0.005;

  return (
    <group position={[0, py, pz]} rotation={[0, Math.PI, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.6, 0.22, 0.04]} />
        <meshStandardMaterial {...matBezel} />
      </mesh>
      <mesh position={[0, 0, 0.021]}>
        <boxGeometry args={[0.55, 0.18, 0.005]} />
        <meshStandardMaterial {...matBlack} emissive="#220500" emissiveIntensity={0.2} />
      </mesh>
      <Text position={[-0.12, 0, 0.026]} fontSize={0.16} color="#ef4444" anchorX="center" anchorY="middle" outlineWidth={0.005} outlineColor="#ff8888">
        {display > 0 ? String(display) : "-"}
      </Text>
      <Text position={[+0.13, +0.05, 0.026]} fontSize={0.06} color={motorUp ? "#22c55e" : "#1f2937"} anchorX="center" anchorY="middle">
        ▲
      </Text>
      <Text position={[+0.13, -0.05, 0.026]} fontSize={0.06} color={motorDown ? "#22c55e" : "#1f2937"} anchorX="center" anchorY="middle">
        ▼
      </Text>
    </group>
  );
}
