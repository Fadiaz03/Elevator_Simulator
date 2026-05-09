import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group } from "three";
import { usePlcStore } from "../store/plcStore";
import { readBit, readWord } from "../plc/memory";
import {
  CAR_W,
  CAR_D,
  CAR_H,
  CAR_WALL,
  DOOR_OPENING_W,
  DOOR_PANEL_W,
  DOOR_H,
  DOOR_T,
  ROOF_Y,
} from "./layout";
import { CarPanel } from "./CarPanel";
import { CarDisplay } from "./CarDisplay";
import { useViewStore } from "./CameraPresets";
import { playArrivalChime, playOverloadBeep } from "./audio";

const MOTOR_SPEED = 0.9;
const DOOR_SPEED = 1.2;

export function Elevator() {
  const carRef = useRef<Group>(null!);
  const leftDoorRef = useRef<Group>(null!);
  const rightDoorRef = useRef<Group>(null!);
  const preset = useViewStore((s) => s.preset);

  // Material palette - opacity berubah saat di cabin view (X-ray) supaya orbit bebas
  const xray = preset === "cabin";
  const matCarBody = useMemo(
    () => ({
      color: "#cbd2dc",
      roughness: 0.4,
      metalness: 0.6,
      transparent: xray,
      opacity: xray ? 0.18 : 1.0,
    }),
    [xray],
  );
  const matCarFloor = { color: "#3f4a5e", roughness: 0.7, metalness: 0.3 };
  const matCarCeiling = useMemo(
    () => ({
      color: "#1f2735",
      roughness: 0.6,
      metalness: 0.4,
      transparent: xray,
      opacity: xray ? 0.25 : 1.0,
    }),
    [xray],
  );
  const matLight = { color: "#fff8e1", emissive: "#fde68a", emissiveIntensity: 1.2 };
  const matDoor = useMemo(
    () => ({
      color: "#9ba8c2",
      roughness: 0.25,
      metalness: 0.85,
      transparent: xray,
      opacity: xray ? 0.4 : 1.0,
    }),
    [xray],
  );
  const matDoorEdge = { color: "#3a4252", roughness: 0.4, metalness: 0.6 };
  const matFrame = { color: "#a3a8b3", roughness: 0.4, metalness: 0.85 };

  // ----- Audio: hotel chime saat tiba di tujuan, beep saat OVERLOAD pulsa -----
  const prevState = useRef(0);
  const prevBuzzer = useRef(false);
  useEffect(() => {
    const unsubscribe = usePlcStore.subscribe((state) => {
      const stateNum = readWord(state.mem, "STATE");
      // Transisi STATE 100 -> 110 = pintu sudah terbuka penuh di lantai tujuan
      if (prevState.current === 100 && stateNum === 110) {
        playArrivalChime();
      }
      prevState.current = stateNum;

      // Rising edge BUZZER (pulsa 500 ms saat overload)
      const buzzer = readBit(state.mem, "BUZZER");
      if (!prevBuzzer.current && buzzer) {
        playOverloadBeep();
      }
      prevBuzzer.current = buzzer;
    });
    return unsubscribe;
  }, []);

  useFrame((_, dt) => {
    const { mem, plant, setCarY, setDoorOpenness } = usePlcStore.getState();
    const motorUp = readBit(mem, "MOTOR_UP");
    const motorDown = readBit(mem, "MOTOR_DOWN");
    const doorOpen = readBit(mem, "DOOR_OPEN");
    const doorClose = readBit(mem, "DOOR_CLOSE");

    // Vertical motion
    let dy = 0;
    if (motorUp && !motorDown) dy = MOTOR_SPEED * dt;
    else if (motorDown && !motorUp) dy = -MOTOR_SPEED * dt;
    let newY = plant.carY + dy;
    if (newY < 0) newY = 0;
    if (newY > ROOF_Y - CAR_H - 0.5) newY = ROOF_Y - CAR_H - 0.5;
    if (dy !== 0) setCarY(newY);

    // Door motion
    let dd = 0;
    if (doorOpen && !doorClose) dd = +DOOR_SPEED * dt;
    else if (doorClose && !doorOpen) dd = -DOOR_SPEED * dt;
    if (dd !== 0) setDoorOpenness(plant.doorOpenness + dd);

    // Render transforms
    if (carRef.current) carRef.current.position.y = plant.carY;
    // Door: closed -> openness=0 (panels meet at center)
    //       open   -> panels slide DOOR_PANEL_W to the side, tucked behind side wall pocket
    const slide = plant.doorOpenness * DOOR_PANEL_W;
    if (leftDoorRef.current) leftDoorRef.current.position.x = -slide;
    if (rightDoorRef.current) rightDoorRef.current.position.x = +slide;
  });

  // Geometry helper constants
  const halfW = CAR_W / 2;
  const halfD = CAR_D / 2;
  const halfDoorOpening = DOOR_OPENING_W / 2;
  const sidePanelW = (CAR_W - DOOR_OPENING_W) / 2; // 0.9
  const sidePanelCenterX = (DOOR_OPENING_W / 2 + CAR_W / 2) / 2;

  return (
    <group ref={carRef}>
      {/* ==================== Car Floor ==================== */}
      <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[CAR_W, 0.1, CAR_D]} />
        <meshStandardMaterial {...matCarFloor} />
      </mesh>
      {/* Floor pattern accent */}
      <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CAR_W - 0.1, CAR_D - 0.1]} />
        <meshStandardMaterial color="#2a3445" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* ==================== Side & Back Walls ==================== */}
      {/* Left wall (interior face at X = -halfW + CAR_WALL) */}
      <mesh position={[-halfW + CAR_WALL / 2, CAR_H / 2, 0]} castShadow>
        <boxGeometry args={[CAR_WALL, CAR_H, CAR_D]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Right wall */}
      <mesh position={[+halfW - CAR_WALL / 2, CAR_H / 2, 0]} castShadow>
        <boxGeometry args={[CAR_WALL, CAR_H, CAR_D]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Back wall (with subtle handrail accent) */}
      <mesh position={[0, CAR_H / 2, -halfD + CAR_WALL / 2]} castShadow>
        <boxGeometry args={[CAR_W, CAR_H, CAR_WALL]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Mirror panel (back) */}
      <mesh position={[0, 1.5, -halfD + CAR_WALL + 0.001]}>
        <planeGeometry args={[CAR_W - 0.4, 1.4]} />
        <meshStandardMaterial color="#7c8696" roughness={0.05} metalness={0.95} />
      </mesh>
      {/* Handrail */}
      <mesh position={[0, 0.95, -halfD + CAR_WALL + 0.05]}>
        <boxGeometry args={[CAR_W - 0.3, 0.04, 0.04]} />
        <meshStandardMaterial color="#d4d8e0" metalness={0.95} roughness={0.2} />
      </mesh>

      {/* ==================== Front Wall (with door pocket) ==================== */}
      {/* Side panel kiri (pocket di balik daun pintu kiri) */}
      <mesh
        position={[-sidePanelCenterX, CAR_H / 2, +halfD - CAR_WALL / 2]}
        castShadow
      >
        <boxGeometry args={[sidePanelW, CAR_H, CAR_WALL]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Side panel kanan (pocket di balik daun pintu kanan) */}
      <mesh
        position={[+sidePanelCenterX, CAR_H / 2, +halfD - CAR_WALL / 2]}
        castShadow
      >
        <boxGeometry args={[sidePanelW, CAR_H, CAR_WALL]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Header (di atas pintu, antara DOOR_H dan CAR_H) */}
      <mesh
        position={[0, (DOOR_H + CAR_H) / 2, +halfD - CAR_WALL / 2]}
        castShadow
      >
        <boxGeometry args={[DOOR_OPENING_W + 0.02, CAR_H - DOOR_H, CAR_WALL]} />
        <meshStandardMaterial {...matCarBody} />
      </mesh>
      {/* Door header trim (frame metallic strip) */}
      <mesh position={[0, DOOR_H + 0.04, +halfD - CAR_WALL / 2 + 0.01]}>
        <boxGeometry args={[DOOR_OPENING_W + 0.16, 0.08, 0.025]} />
        <meshStandardMaterial {...matFrame} />
      </mesh>
      {/* Door sill (threshold) */}
      <mesh position={[0, 0.025, +halfD - CAR_WALL]}>
        <boxGeometry args={[DOOR_OPENING_W + 0.16, 0.05, 0.18]} />
        <meshStandardMaterial {...matFrame} />
      </mesh>

      {/* ==================== Doors ==================== */}
      {/* Left door panel: closed center at X = -DOOR_PANEL_W/2; slides -DOOR_PANEL_W to open */}
      <group ref={leftDoorRef} position={[0, 0, +halfD - CAR_WALL - DOOR_T / 2 - 0.01]}>
        <mesh position={[-DOOR_PANEL_W / 2, DOOR_H / 2, 0]} castShadow>
          <boxGeometry args={[DOOR_PANEL_W, DOOR_H, DOOR_T]} />
          <meshStandardMaterial {...matDoor} />
        </mesh>
        {/* Subtle vertical seam line */}
        <mesh position={[0, DOOR_H / 2, DOOR_T / 2 + 0.001]}>
          <boxGeometry args={[0.01, DOOR_H, 0.005]} />
          <meshStandardMaterial {...matDoorEdge} />
        </mesh>
      </group>
      {/* Right door panel */}
      <group ref={rightDoorRef} position={[0, 0, +halfD - CAR_WALL - DOOR_T / 2 - 0.01]}>
        <mesh position={[+DOOR_PANEL_W / 2, DOOR_H / 2, 0]} castShadow>
          <boxGeometry args={[DOOR_PANEL_W, DOOR_H, DOOR_T]} />
          <meshStandardMaterial {...matDoor} />
        </mesh>
      </group>

      {/* ==================== Ceiling & Lighting ==================== */}
      <mesh position={[0, CAR_H, 0]} castShadow>
        <boxGeometry args={[CAR_W, 0.05, CAR_D]} />
        <meshStandardMaterial {...matCarCeiling} />
      </mesh>
      <mesh position={[0, CAR_H - 0.025, 0]}>
        <boxGeometry args={[CAR_W * 0.7, 0.02, CAR_D * 0.6]} />
        <meshStandardMaterial {...matLight} />
      </mesh>
      <pointLight position={[0, CAR_H - 0.1, 0]} intensity={0.5} distance={4} color="#fde68a" castShadow />

      {/* Buzzer fisik (speaker grille) di plafon dekat pintu */}
      <Buzzer />

      {/* COP (Car Operating Panel) - mounted di dinding kanan dalam kabin */}
      <CarPanel />

      {/* Display di atas pintu dalam kabin */}
      <CarDisplay />
    </group>
  );
}

// Buzzer 3D: kotak metal kecil di plafon kabin dengan grille pattern.
// Berkedip emissive saat BUZZER atau saat chime baru main.
function Buzzer() {
  const buzzer = usePlcStore((s) => readBit(s.mem, "BUZZER"));
  const state = usePlcStore((s) => readWord(s.mem, "STATE"));
  // Indicator: nyala saat buzzer aktif (overload) atau saat baru tiba (state 100/110)
  const lit = buzzer || state === 110;
  const halfDoorD = CAR_D / 2 - CAR_WALL - 0.08;
  return (
    <group position={[0.0, CAR_H - 0.07, halfDoorD]}>
      {/* Box body */}
      <mesh castShadow>
        <boxGeometry args={[0.18, 0.08, 0.12]} />
        <meshStandardMaterial color="#1a2030" roughness={0.5} metalness={0.7} />
      </mesh>
      {/* Grille (front face) */}
      <mesh position={[0, 0, 0.061]}>
        <planeGeometry args={[0.15, 0.06]} />
        <meshStandardMaterial color="#0f1422" roughness={0.7} metalness={0.5} />
      </mesh>
      {/* Indicator LED */}
      <mesh position={[0.07, -0.02, 0.062]}>
        <sphereGeometry args={[0.008, 12, 12]} />
        <meshStandardMaterial
          color={lit ? "#ef4444" : "#1f2937"}
          emissive={lit ? "#ef4444" : "#000"}
          emissiveIntensity={lit ? 1.6 : 0}
        />
      </mesh>
    </group>
  );
}
