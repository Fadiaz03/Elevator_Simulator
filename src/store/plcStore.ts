import { create } from "zustand";
import { runScan, ScanInputs } from "../plc/engine";
import { createMemory, PlcMemory, readBit, readWord, writeBit as memWriteBit, writeWord as memWriteWord } from "../plc/memory";
import { EvalTrace, evalRung, EvalTrace as TraceType } from "../plc/instructions";
import { RUNGS } from "../plc/rungs";
import { SYMBOL_BY_NAME } from "../plc/symbols";
import { useBridgeStore, sendBridge } from "../live/bridgeClient";
import {
  FLOOR_Y as BUILDING_FLOOR_Y,
  ROOF_Y as BUILDING_ROOF_Y,
  DOOR_OPENING_W,
  SHAFT_FRONT_Z,
  WALL_T,
  LANDING_DEPTH,
  LANDING_W_OUTER,
} from "../three/layout";

export type PlcMode = "SIM" | "LIVE";

// Mannequin di tiap lantai. Posisi (x, z) pada landing slab.
export interface Mannequin {
  floor: 1 | 2 | 3;
  x: number;
  z: number;
}

// Physical plant state (3D world). Posisi kabin & pintu di-tween smooth oleh useFrame.
export interface Plant {
  carY: number;
  doorOpenness: number;
  held: {
    HALL_UP_F1: boolean;
    HALL_UP_F2: boolean;
    HALL_DN_F2: boolean;
    HALL_DN_F3: boolean;
    CAR_F1: boolean; CAR_F2: boolean; CAR_F3: boolean;
  };
  manual: {
    START: boolean;
    E_STOP: boolean;
    SAFETY_DOOR_SENSOR: boolean;  // toggle manual (override)
    CAPACITY_KG: number;
  };
  mannequins: { 1: Mannequin; 2: Mannequin; 3: Mannequin };
}

export interface ScanStats {
  scanCount: number;
  scanIntervalMs: number;
  lastDtMs: number;
}

interface PlcState {
  mode: PlcMode;
  mem: PlcMemory;
  trace: EvalTrace;
  plant: Plant;
  stats: ScanStats;

  // actions
  setMode: (m: PlcMode) => void;
  setManual: <K extends keyof Plant["manual"]>(k: K, v: Plant["manual"][K]) => void;
  pressHall: (k: keyof Plant["held"]) => void;
  releaseHall: (k: keyof Plant["held"]) => void;
  pulseButton: (k: keyof Plant["held"]) => void;
  setCarY: (y: number) => void;
  setDoorOpenness: (v: number) => void;
  moveMannequin: (floor: 1 | 2 | 3, x: number, z: number) => void;
  scan: (dtMs: number) => void;
  syncFromBridge: (values: Record<string, boolean | number>) => void;
  reset: () => void;
}

// Posisi target tiap lantai (m). Single source of truth: three/building.ts
export const FLOOR_Y = BUILDING_FLOOR_Y;
export const ROOF_Y = BUILDING_ROOF_Y;
export const TOLERANCE = 0.06; // m, untuk trigger limit switch

// Default mannequin position: di sudut landing tiap lantai, jauh dari pintu.
// Landing extends Z = SHAFT_FRONT_Z + WALL_T .. + LANDING_DEPTH (~1.57..5.57)
const defaultMannequinZ = SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH * 0.65;
const initialPlant = (): Plant => ({
  carY: 0,
  doorOpenness: 0,
  held: {
    HALL_UP_F1: false, HALL_UP_F2: false, HALL_DN_F2: false, HALL_DN_F3: false,
    CAR_F1: false, CAR_F2: false, CAR_F3: false,
  },
  manual: {
    START: false,
    E_STOP: false,
    SAFETY_DOOR_SENSOR: false,
    CAPACITY_KG: 200,
  },
  mannequins: {
    1: { floor: 1, x: +1.8, z: defaultMannequinZ },
    2: { floor: 2, x: -1.8, z: defaultMannequinZ },
    3: { floor: 3, x: +1.8, z: defaultMannequinZ },
  },
});

// Apakah mannequin di lantai f berada di area pintu (sehingga harus trigger SAFETY_DOOR_SENSOR)?
// Door opening: X ∈ [-DOOR_OPENING_W/2, +DOOR_OPENING_W/2], Z mendekati shaft front wall.
const isMannequinAtDoor = (m: Mannequin): boolean => {
  const xInDoor = Math.abs(m.x) <= DOOR_OPENING_W / 2 + 0.25;
  const zInDoor = m.z >= SHAFT_FRONT_Z - 0.1 && m.z <= SHAFT_FRONT_Z + WALL_T + 0.6;
  return xInDoor && zInDoor;
};

const buildInputs = (plant: Plant): ScanInputs => {
  // Derive limit switch from physical position
  const ls_f1 = Math.abs(plant.carY - FLOOR_Y[1]) < TOLERANCE;
  const ls_f2 = Math.abs(plant.carY - FLOOR_Y[2]) < TOLERANCE;
  const ls_f3 = Math.abs(plant.carY - FLOOR_Y[3]) < TOLERANCE;
  const ls_door_open = plant.doorOpenness > 0.98;
  const ls_door_close = plant.doorOpenness < 0.02;

  // Auto-derive SAFETY_DOOR_SENSOR: aktif jika manual toggle ON,
  // ATAU jika ada mannequin di doorway lantai dimana kabin sedang berada.
  let safety = plant.manual.SAFETY_DOOR_SENSOR;
  if (!safety) {
    const carFloor = ls_f1 ? 1 : ls_f2 ? 2 : ls_f3 ? 3 : 0;
    if (carFloor > 0) {
      const m = plant.mannequins[carFloor as 1 | 2 | 3];
      if (m && isMannequinAtDoor(m)) safety = true;
    }
  }

  return {
    START: plant.manual.START,
    E_STOP: plant.manual.E_STOP,
    LS_F1: ls_f1, LS_F2: ls_f2, LS_F3: ls_f3,
    HALL_UP_F1: plant.held.HALL_UP_F1,
    HALL_UP_F2: plant.held.HALL_UP_F2,
    HALL_DN_F2: plant.held.HALL_DN_F2,
    HALL_DN_F3: plant.held.HALL_DN_F3,
    CAR_F1: plant.held.CAR_F1,
    CAR_F2: plant.held.CAR_F2,
    CAR_F3: plant.held.CAR_F3,
    LS_DOOR_OPEN: ls_door_open,
    LS_DOOR_CLOSE: ls_door_close,
    SAFETY_DOOR_SENSOR: safety,
    CAPACITY_KG: plant.manual.CAPACITY_KG,
  };
};

// Helper: di mode LIVE, forward write ke bridge sehingga input fisik di PLC ikut berubah
const forwardToBridge = (symbol: string, value: boolean | number, pulseMs?: number): void => {
  const { mode } = usePlcStore.getState();
  if (mode !== "LIVE") return;
  if (pulseMs) {
    sendBridge({ type: "pulse", symbol, durationMs: pulseMs });
  } else {
    sendBridge({ type: "write", symbol, value });
  }
};

export const usePlcStore = create<PlcState>((set, get) => ({
  mode: "SIM",
  mem: createMemory(),
  trace: { rungActive: {}, contactState: {} },
  plant: initialPlant(),
  stats: { scanCount: 0, scanIntervalMs: 20, lastDtMs: 0 },

  setMode: (mode) => set({ mode }),

  setManual: (k, v) => {
    set((s) => ({ plant: { ...s.plant, manual: { ...s.plant.manual, [k]: v } } }));
    // LIVE: forward perubahan manual yang punya bit di PLC
    if (k === "START" || k === "E_STOP" || k === "SAFETY_DOOR_SENSOR") {
      forwardToBridge(k, v as boolean);
    } else if (k === "CAPACITY_KG") {
      forwardToBridge("CAPACITY_KG", v as number);
    }
  },

  pressHall: (k) => {
    set((s) => ({ plant: { ...s.plant, held: { ...s.plant.held, [k]: true } } }));
    forwardToBridge(k, true);
  },
  releaseHall: (k) => {
    set((s) => ({ plant: { ...s.plant, held: { ...s.plant.held, [k]: false } } }));
    forwardToBridge(k, false);
  },
  pulseButton: (k) => {
    set((s) => ({ plant: { ...s.plant, held: { ...s.plant.held, [k]: true } } }));
    forwardToBridge(k, true, 120);
    setTimeout(() => {
      const cur = get().plant.held[k];
      if (cur) set((s) => ({ plant: { ...s.plant, held: { ...s.plant.held, [k]: false } } }));
    }, 80);
  },

  setCarY: (y) => set((s) => ({ plant: { ...s.plant, carY: y } })),
  setDoorOpenness: (v) => set((s) => ({ plant: { ...s.plant, doorOpenness: Math.max(0, Math.min(1, v)) } })),

  moveMannequin: (floor, x, z) => {
    // Clamp posisi ke area landing yang valid
    const minX = -LANDING_W_OUTER / 2 + 0.35;
    const maxX = +LANDING_W_OUTER / 2 - 0.35;
    const minZ = SHAFT_FRONT_Z - 0.05;  // sedikit boleh masuk doorway untuk test safety
    const maxZ = SHAFT_FRONT_Z + WALL_T + LANDING_DEPTH - 0.35;
    const clampedX = Math.max(minX, Math.min(maxX, x));
    const clampedZ = Math.max(minZ, Math.min(maxZ, z));
    set((s) => ({
      plant: {
        ...s.plant,
        mannequins: {
          ...s.plant.mannequins,
          [floor]: { floor, x: clampedX, z: clampedZ },
        },
      },
    }));
  },

  scan: (dtMs) => {
    const { mem, plant, stats } = get();
    const inputs = buildInputs(plant);
    const result = runScan(mem, inputs, dtMs);
    set({
      mem: { ...result.mem },
      trace: result.trace,
      stats: { ...stats, scanCount: stats.scanCount + 1, lastDtMs: dtMs },
    });
  },

  syncFromBridge: (values) => {
    // Mode LIVE: simulator menerima state dari PLC asli via bridge.
    // Tulis tiap value ke PlcMemory lokal, lalu evaluasi ulang rung untuk trace
    // (sehingga ladder viewer tetap bisa highlight rung yg aktif).
    const { mem, stats } = get();
    const newMem: PlcMemory = { bits: { ...mem.bits }, words: { ...mem.words }, timers: { ...mem.timers } };

    for (const [name, value] of Object.entries(values)) {
      const sym = SYMBOL_BY_NAME[name];
      if (!sym) continue;
      if (sym.kind === "BOOL") {
        memWriteBit(newMem, name, Boolean(value));
      } else if (sym.kind === "UINT") {
        memWriteWord(newMem, name, Number(value) | 0);
      }
    }

    // Re-eval rung conditions tanpa execute action (read-only trace untuk highlighting)
    const trace: TraceType = { rungActive: {}, contactState: {} };
    const dummyCtx = { timerCalls: [] as any[], outBits: new Set<string>() };
    for (const rung of RUNGS) {
      // evalRung writes actions juga; di sini kita hanya butuh trace.
      // Karena memori sudah merefleksikan state PLC asli, re-write actions tidak masalah
      // (tetap menghasilkan state yang sama). Tapi untuk safety, kita simpan + restore mem.
      const memSnapshot: PlcMemory = { bits: { ...newMem.bits }, words: { ...newMem.words }, timers: newMem.timers };
      evalRung(memSnapshot, rung, dummyCtx, trace);
      // discard memSnapshot
    }

    set({
      mem: newMem,
      trace,
      stats: { ...stats, scanCount: stats.scanCount + 1 },
    });
  },

  reset: () => set({
    mem: createMemory(),
    trace: { rungActive: {}, contactState: {} },
    plant: initialPlant(),
  }),
}));

// Selectors
export const selectBit = (name: string) => (s: PlcState) => readBit(s.mem, name);
export const selectWord = (name: string) => (s: PlcState) => readWord(s.mem, name);
