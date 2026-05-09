import { Text } from "@react-three/drei";
import { useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { usePlcStore, FLOOR_Y } from "../store/plcStore";
import { readWord } from "../plc/memory";
import {
  HALL_PANEL_X,
  HALL_PANEL_Z,
  HALL_PANEL_Y_OFFSET,
  WALL_T,
} from "./layout";

const matPlate = { color: "#d4d8e0", roughness: 0.35, metalness: 0.85 };
const matBezel = { color: "#1c2030", roughness: 0.5, metalness: 0.6 };

type HallSymbol = "HALL_UP_F1" | "HALL_UP_F2" | "HALL_DN_F2" | "HALL_DN_F3";

function HallButton({
  symbol,
  position,
  arrow,
}: {
  symbol: HallSymbol;
  position: [number, number, number];
  arrow: "up" | "down";
}) {
  const pulse = usePlcStore((s) => s.pulseButton);
  const held = usePlcStore((s) => s.plant.held[symbol]);
  const [hover, setHover] = useState(false);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    pulse(symbol as any);
  };

  const ringColor = held ? "#22d3ee" : hover ? "#67e8f9" : "#475569";
  const ringEmissiveIntensity = held ? 1.4 : hover ? 0.4 : 0.05;
  const arrowColor = held ? "#0f172a" : "#0ea5e9";

  return (
    <group
      position={position}
      onClick={handleClick}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={(e) => { e.stopPropagation(); setHover(false); document.body.style.cursor = "default"; }}
    >
      {/* Bezel ring (torus default lies in XY plane facing +Z) */}
      <mesh>
        <torusGeometry args={[0.05, 0.008, 12, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.9} />
      </mesh>
      {/* Button cap: cylinder rotated to lie along Z axis (face +Z) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.008]} castShadow>
        <cylinderGeometry args={[0.044, 0.044, 0.014, 24]} />
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={ringEmissiveIntensity}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      {/* Arrow icon facing +Z */}
      <Text
        position={[0, 0, 0.016]}
        fontSize={0.048}
        color={arrowColor}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.002}
        outlineColor="#0c1220"
      >
        {arrow === "up" ? "▲" : "▼"}
      </Text>
    </group>
  );
}

interface HallPlateProps {
  floor: 1 | 2 | 3;
}

function HallPlate({ floor }: HallPlateProps) {
  const callFloor = usePlcStore((s) => readWord(s.mem, "CALL_FLOOR"));
  const callActive = callFloor === floor;

  const baseY = FLOOR_Y[floor] + HALL_PANEL_Y_OFFSET;
  // Plate menempel di front wall shaft, X kanan dari opening pintu
  const px = HALL_PANEL_X;
  const py = baseY;
  const pz = HALL_PANEL_Z;

  // Plate orientation: face forward (+Z)
  return (
    <group position={[px, py, pz]}>
      {/* Plate (panel logam) */}
      <mesh castShadow>
        <boxGeometry args={[0.18, 0.42, 0.025]} />
        <meshStandardMaterial {...matPlate} />
      </mesh>
      {/* Bezel inset */}
      <mesh position={[0, 0, 0.014]}>
        <boxGeometry args={[0.14, 0.38, 0.005]} />
        <meshStandardMaterial {...matBezel} />
      </mesh>

      {/* Floor label di atas */}
      <Text
        position={[0, 0.16, 0.018]}
        fontSize={0.05}
        color={callActive ? "#22d3ee" : "#94a3b8"}
        anchorX="center"
        anchorY="middle"
      >
        {`F${floor}`}
      </Text>

      {/* Status LED kecil */}
      <mesh position={[0, 0.115, 0.019]}>
        <sphereGeometry args={[0.008, 12, 12]} />
        <meshStandardMaterial
          color={callActive ? "#22d3ee" : "#1f2937"}
          emissive={callActive ? "#22d3ee" : "#000"}
          emissiveIntensity={callActive ? 1.5 : 0}
        />
      </mesh>

      {/* Tombol UP & DN - hanya yang relevan untuk lantai ini */}
      {floor === 1 && (
        <HallButton symbol="HALL_UP_F1" position={[0, -0.05, 0.025]} arrow="up" />
      )}
      {floor === 2 && (
        <>
          <HallButton symbol="HALL_UP_F2" position={[0, 0.02, 0.025]} arrow="up" />
          <HallButton symbol="HALL_DN_F2" position={[0, -0.10, 0.025]} arrow="down" />
        </>
      )}
      {floor === 3 && (
        <HallButton symbol="HALL_DN_F3" position={[0, -0.05, 0.025]} arrow="down" />
      )}
    </group>
  );
}

export function HallPanel() {
  return (
    <>
      {[1, 2, 3].map((f) => (
        <HallPlate key={f} floor={f as 1 | 2 | 3} />
      ))}
    </>
  );
}
