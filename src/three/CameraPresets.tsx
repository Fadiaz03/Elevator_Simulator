import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import { create } from "zustand";
import { usePlcStore } from "../store/plcStore";
import { ROOF_Y, SHAFT_FRONT_Z, LANDING_DEPTH } from "./layout";

export type ViewPreset = "outside" | "cabin" | "topdown" | "side";

interface ViewState {
  preset: ViewPreset;
  setPreset: (p: ViewPreset) => void;
  // Orbit di-disable saat user sedang drag mannequin (supaya tidak konflik)
  orbitEnabled: boolean;
  setOrbitEnabled: (enabled: boolean) => void;
}

export const useViewStore = create<ViewState>((set) => ({
  preset: "outside",
  setPreset: (preset) => set({ preset }),
  orbitEnabled: true,
  setOrbitEnabled: (enabled) => set({ orbitEnabled: enabled }),
}));

const PRESETS: Record<ViewPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  outside:  { pos: [9, 6.5, 12], target: [0, 4.5, 1.5] },
  cabin:    { pos: [-1.0, 1.6, -0.6], target: [0.5, 1.5, 1.2] },
  topdown:  { pos: [0, 18, 0.01], target: [0, 0, 1.5] },
  side:     { pos: [13, 5, 1.5], target: [0, 5, 1.5] },
};

export function CameraRig() {
  const { camera } = useThree();
  const preset = useViewStore((s) => s.preset);
  const controls = useRef<any>(null!);

  useEffect(() => {
    const p = PRESETS[preset];
    camera.position.set(...p.pos);
    if (controls.current) {
      controls.current.target = new Vector3(...p.target);
      controls.current.update();
    }
  }, [preset, camera]);

  // Cabin view follows car Y so kamera selalu di dalam kabin
  useFrame(() => {
    if (preset !== "cabin") return;
    const carY = usePlcStore.getState().plant.carY;
    camera.position.y = carY + 1.6;
    if (controls.current) {
      controls.current.target.set(0.5, carY + 1.5, 1.2);
      controls.current.update();
    }
  });

  const orbitEnabled = useViewStore((s) => s.orbitEnabled);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.6}
      maxDistance={40}
      maxPolarAngle={Math.PI * 0.85}
    />
  );
}

export function CameraPresetButtons() {
  const { preset, setPreset } = useViewStore();
  const items: { id: ViewPreset; label: string }[] = [
    { id: "outside",  label: "Outside" },
    { id: "cabin",    label: "Cabin" },
    { id: "topdown",  label: "Top-down" },
    { id: "side",     label: "Side cut" },
  ];
  return (
    <div className="flex gap-1">
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => setPreset(it.id)}
          className={`px-2 py-1 text-xs rounded border transition
            ${preset === it.id
              ? "bg-cyan-500 text-slate-900 border-cyan-300"
              : "bg-slate-800 text-cyan-300 border-cyan-800 hover:bg-slate-700"}`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
