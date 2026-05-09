import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { Vector2 } from "three";
import { usePlcStore, FLOOR_Y, Mannequin as MannequinData } from "../store/plcStore";
import { readWord } from "../plc/memory";
import { useViewStore } from "./CameraPresets";

const matSkin = { color: "#f4d2b5", roughness: 0.8, metalness: 0.0 };
const matShirt = { color: "#3b82f6", roughness: 0.7, metalness: 0.05 };
const matPants = { color: "#1e293b", roughness: 0.7, metalness: 0.05 };
const matShoe = { color: "#0a0e16", roughness: 0.7, metalness: 0.05 };

interface ManProps {
  data: MannequinData;
}

function Mannequin({ data }: ManProps) {
  const { camera, raycaster, gl } = useThree();
  const moveMannequin = usePlcStore((s) => s.moveMannequin);
  const setOrbitEnabled = useViewStore((s) => s.setOrbitEnabled);
  const callFloor = usePlcStore((s) => readWord(s.mem, "CALL_FLOOR"));

  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState(false);

  // Highlight kalau berada di doorway lantai yang current floor sama
  const carY = usePlcStore((s) => s.plant.carY);
  const carAtThisFloor = Math.abs(carY - FLOOR_Y[data.floor]) < 0.1;

  // Auto-resume cursor saat dragging selesai
  useEffect(() => {
    if (dragging) document.body.style.cursor = "grabbing";
    else document.body.style.cursor = hover ? "grab" : "default";
    return () => { document.body.style.cursor = "default"; };
  }, [dragging, hover]);

  // Pointer move/up handlers selama dragging (window-level untuk reliability)
  useEffect(() => {
    if (!dragging) return;

    const planeY = FLOOR_Y[data.floor];
    const handleMove = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new Vector2(ndcX, ndcY), camera);
      const origin = raycaster.ray.origin;
      const dir = raycaster.ray.direction;
      if (Math.abs(dir.y) < 1e-5) return;
      const t = (planeY - origin.y) / dir.y;
      if (t < 0) return;
      const wx = origin.x + dir.x * t;
      const wz = origin.z + dir.z * t;
      moveMannequin(data.floor, wx, wz);
    };
    const handleUp = () => {
      setDragging(false);
      setOrbitEnabled(true);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [dragging, data.floor, camera, raycaster, gl, moveMannequin, setOrbitEnabled]);

  const baseY = FLOOR_Y[data.floor];
  const accent = carAtThisFloor && callFloor === data.floor ? "#22d3ee" : null;

  return (
    <group position={[data.x, baseY, data.z]}>
      {/* Hit area - capsule yang nge-cover seluruh body, transparent */}
      <mesh
        position={[0, 0.85, 0]}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDragging(true);
          setOrbitEnabled(false);
        }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={(e) => { e.stopPropagation(); setHover(false); }}
      >
        <cylinderGeometry args={[0.32, 0.32, 1.7, 16]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Glow ring di kaki saat hover/drag */}
      {(hover || dragging) && (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.42, 32]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#22d3ee"
            emissiveIntensity={dragging ? 1.5 : 0.7}
            transparent
            opacity={0.7}
          />
        </mesh>
      )}

      {/* Shoes */}
      <mesh position={[-0.09, 0.04, 0.05]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.22]} />
        <meshStandardMaterial {...matShoe} />
      </mesh>
      <mesh position={[+0.09, 0.04, 0.05]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.22]} />
        <meshStandardMaterial {...matShoe} />
      </mesh>

      {/* Pants (legs as 1 block for simplicity) */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.32, 0.7, 0.22]} />
        <meshStandardMaterial {...matPants} />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[0.42, 0.55, 0.26]} />
        <meshStandardMaterial {...{ ...matShirt, color: accent ?? matShirt.color, emissive: accent ?? "#000", emissiveIntensity: accent ? 0.4 : 0 }} />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.27, 1.0, 0]} rotation={[0, 0, 0.05]} castShadow>
        <boxGeometry args={[0.12, 0.55, 0.18]} />
        <meshStandardMaterial {...matShirt} />
      </mesh>
      <mesh position={[+0.27, 1.0, 0]} rotation={[0, 0, -0.05]} castShadow>
        <boxGeometry args={[0.12, 0.55, 0.18]} />
        <meshStandardMaterial {...matShirt} />
      </mesh>

      {/* Hands */}
      <mesh position={[-0.27, 0.7, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.14]} />
        <meshStandardMaterial {...matSkin} />
      </mesh>
      <mesh position={[+0.27, 0.7, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.14]} />
        <meshStandardMaterial {...matSkin} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[0.14, 0.1, 0.14]} />
        <meshStandardMaterial {...matSkin} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshStandardMaterial {...matSkin} />
      </mesh>

      {/* Hair top */}
      <mesh position={[0, 1.66, -0.02]} castShadow>
        <boxGeometry args={[0.28, 0.1, 0.28]} />
        <meshStandardMaterial color="#1c1917" roughness={0.85} metalness={0.05} />
      </mesh>
    </group>
  );
}

export function Mannequins() {
  const m1 = usePlcStore((s) => s.plant.mannequins[1]);
  const m2 = usePlcStore((s) => s.plant.mannequins[2]);
  const m3 = usePlcStore((s) => s.plant.mannequins[3]);
  return (
    <>
      <Mannequin data={m1} />
      <Mannequin data={m2} />
      <Mannequin data={m3} />
    </>
  );
}
