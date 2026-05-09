import { evalRung, EvalTrace, SolveContext } from "./instructions";
import { PlcMemory, writeBit } from "./memory";
import { RUNGS } from "./rungs";
import { SYMBOL_BY_NAME } from "./symbols";
import { tickTimers } from "./timer";

export interface ScanInputs {
  // BOOL inputs from physical world (sensors + buttons)
  START: boolean;
  E_STOP: boolean;
  LS_F1: boolean; LS_F2: boolean; LS_F3: boolean;
  HALL_UP_F1: boolean; HALL_UP_F2: boolean;
  HALL_DN_F2: boolean; HALL_DN_F3: boolean;
  CAR_F1: boolean; CAR_F2: boolean; CAR_F3: boolean;
  LS_DOOR_OPEN: boolean; LS_DOOR_CLOSE: boolean;
  SAFETY_DOOR_SENSOR: boolean;
  // Analog input (kg)
  CAPACITY_KG: number;
}

export interface ScanResult {
  trace: EvalTrace;
  // OUT bits yang aktif scan ini (untuk inspect)
  outBits: string[];
  // semua memory snapshot setelah scan (untuk UI)
  mem: PlcMemory;
}

const INPUT_BIT_NAMES = [
  "START", "E_STOP",
  "LS_F1", "LS_F2", "LS_F3",
  "HALL_UP_F1", "HALL_UP_F2", "HALL_DN_F2", "HALL_DN_F3",
  "CAR_F1", "CAR_F2", "CAR_F3",
  "LS_DOOR_OPEN", "LS_DOOR_CLOSE", "SAFETY_DOOR_SENSOR",
] as const;

const OUT_BIT_NAMES = ["MOTOR_UP", "MOTOR_DOWN", "DOOR_OPEN", "DOOR_CLOSE", "BUZZER"];

export const runScan = (
  mem: PlcMemory,
  inputs: ScanInputs,
  dtMs: number,
): ScanResult => {
  // ----- 1. Input scan -----
  for (const name of INPUT_BIT_NAMES) {
    writeBit(mem, name, (inputs as any)[name] as boolean);
  }
  // CAPACITY_KG masuk sebagai word
  if (SYMBOL_BY_NAME.CAPACITY_KG) {
    mem.words["D:10"] = inputs.CAPACITY_KG | 0;
  }

  // ----- 2. Reset OUT bits and W bits derived from this scan only -----
  // Comparator flags + OUT outputs di-clear; bits yang di-SET/RSET (BLINK_500MS) tidak di-clear.
  for (const name of OUT_BIT_NAMES) writeBit(mem, name, false);
  for (const name of ["AT_CALL", "AT_TARGET", "CALL_ABOVE", "CALL_BELOW", "TARGET_ABOVE", "TARGET_BELOW", "OVERLOAD"]) {
    writeBit(mem, name, false);
  }

  // ----- 3. Solve all rungs in order -----
  const trace: EvalTrace = { rungActive: {}, contactState: {} };
  const ctx: SolveContext = { timerCalls: [], outBits: new Set() };
  for (const rung of RUNGS) {
    evalRung(mem, rung, ctx, trace);
  }

  // ----- 4. Update timers based on aggregate enable per timer name -----
  // (kalau ada rung yang menulis timer dengan enable=true, gabungkan via OR)
  const merged = new Map<string, { sv: number; enable: boolean }>();
  for (const c of ctx.timerCalls) {
    const cur = merged.get(c.name);
    if (!cur) merged.set(c.name, { sv: c.sv, enable: c.enable });
    else merged.set(c.name, { sv: c.sv, enable: cur.enable || c.enable });
  }
  tickTimers(mem, [...merged.entries()].map(([name, v]) => ({ name, sv: v.sv, enable: v.enable })), dtMs);

  return {
    trace,
    outBits: [...ctx.outBits],
    mem,
  };
};
