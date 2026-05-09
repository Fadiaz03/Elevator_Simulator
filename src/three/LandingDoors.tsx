import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group } from "three";
import { usePlcStore, FLOOR_Y } from "../store/plcStore";
import {
  DOOR_OPENING_W,
  DOOR_PANEL_W,
  DOOR_H,
  DOOR_T,
  SHAFT_FRONT_Z,
  WALL_T,
} from "./layout";

const matLandingDoor = { color: "#8993a8", roughness: 0.3, metalness: 0.85 };
const matDoorEdge = { color: "#3a4252", roughness: 0.4, metalness: 0.6 };

interface LandingDoorPairProps {
  floor: 1 | 2 | 3;
}

function LandingDoorPair({ floor }: LandingDoorPairProps) {
  const leftRef = useRef<Group>(null!);
  const rightRef = useRef<Group>(null!);
  const floorY = FLOOR_Y[floor];

  useFrame(() => {
    const { plant } = usePlcStore.getState();
    // Hanya buka kalau kabin betul di lantai ini (toleransi 0.1 m)
    const carAtThisFloor = Math.abs(plant.carY - floorY) < 0.1;
    const open = carAtThisFloor ? plant.doorOpenness : 0;
    const slide = open * DOOR_PANEL_W;
    if (leftRef.current) leftRef.current.position.x = -slide;
    if (rightRef.current) rightRef.current.position.x = +slide;
  });

  // Pintu landing di-mount di front shaft wall, di sisi luar (Z lebih besar dari shaft front)
  // Z position: tepat di permukaan front wall, di luar shaft sehingga terlihat dari landing
  const z = SHAFT_FRONT_Z + WALL_T + DOOR_T / 2 + 0.005;

  return (
    <group position={[0, floorY, 0]}>
      {/* Left landing door */}
      <group ref={leftRef} position={[0, 0, z]}>
        <mesh position={[-DOOR_PANEL_W / 2, DOOR_H / 2, 0]} castShadow>
          <boxGeometry args={[DOOR_PANEL_W, DOOR_H, DOOR_T]} />
          <meshStandardMaterial {...matLandingDoor} />
        </mesh>
        {/* Center seam line */}
        <mesh position={[0, DOOR_H / 2, DOOR_T / 2 + 0.001]}>
          <boxGeometry args={[0.01, DOOR_H, 0.005]} />
          <meshStandardMaterial {...matDoorEdge} />
        </mesh>
      </group>
      {/* Right landing door */}
      <group ref={rightRef} position={[0, 0, z]}>
        <mesh position={[+DOOR_PANEL_W / 2, DOOR_H / 2, 0]} castShadow>
          <boxGeometry args={[DOOR_PANEL_W, DOOR_H, DOOR_T]} />
          <meshStandardMaterial {...matLandingDoor} />
        </mesh>
      </group>
    </group>
  );
}

export function LandingDoors() {
  return (
    <>
      {[1, 2, 3].map((f) => (
        <LandingDoorPair key={f} floor={f as 1 | 2 | 3} />
      ))}
    </>
  );
}
