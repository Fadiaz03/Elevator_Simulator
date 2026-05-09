import { PlcMemory } from "./memory";

// Omron TIM: basis 0.1 detik, count-down dari SV ke 0.
// Saat enable=true dan timer baru dipanggil, mulai counting; saat PV reach 0, done=true.
// Saat enable=false, timer reset (PV = SV, done=false).

export interface TimerCall {
  name: string; // e.g. "T000"
  sv: number;   // dalam unit 0.1 s (mis. 10 -> 1 detik)
  enable: boolean;
}

export const tickTimers = (
  mem: PlcMemory,
  calls: TimerCall[],
  dtMs: number,
): void => {
  // Build a set of called timers this scan
  const called = new Set(calls.map((c) => c.name));

  // Reset timers yang tidak dipanggil/disabled di scan ini
  for (const name of Object.keys(mem.timers)) {
    if (!called.has(name)) {
      mem.timers[name] = { sv: mem.timers[name].sv, pv: mem.timers[name].sv, running: false, done: false };
    }
  }

  for (const c of calls) {
    const t = mem.timers[c.name] ?? { sv: c.sv, pv: c.sv, running: false, done: false };
    if (!c.enable) {
      mem.timers[c.name] = { sv: c.sv, pv: c.sv, running: false, done: false };
      continue;
    }
    // Konversi dt ke unit 0.1 s
    const dtUnits = dtMs / 100;
    const newPv = Math.max(0, t.pv - dtUnits);
    const done = newPv <= 0;
    mem.timers[c.name] = { sv: c.sv, pv: done ? 0 : newPv, running: !done, done };
  }
};
