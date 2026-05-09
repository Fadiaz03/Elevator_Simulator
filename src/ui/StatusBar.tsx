import { usePlcStore } from "../store/plcStore";
import { readBit, readWord } from "../plc/memory";
import { CameraPresetButtons } from "../three/CameraPresets";
import { ConnectionPanel } from "./ConnectionPanel";

const STATE_NAMES: Record<number, string> = {
  0: "OFF",
  10: "IDLE",
  20: "MOVING_TO_CALL",
  30: "ARRIVE_DELAY",
  40: "OPENING_PICKUP",
  50: "WAIT_TARGET",
  60: "PRE_CLOSE",
  70: "CLOSING",
  80: "MOVING_TO_TARGET",
  90: "ARRIVE_DELAY_T",
  100: "OPENING_TARGET",
  110: "EXIT_DELAY",
  120: "AUTO_CLOSE",
};

export function StatusBar() {
  const state = usePlcStore((s) => readWord(s.mem, "STATE"));
  const callFloor = usePlcStore((s) => readWord(s.mem, "CALL_FLOOR"));
  const targetFloor = usePlcStore((s) => readWord(s.mem, "TARGET_FLOOR"));
  const display = usePlcStore((s) => readWord(s.mem, "FLOOR_DISPLAY"));
  const overload = usePlcStore((s) => readBit(s.mem, "OVERLOAD"));
  const motorUp = usePlcStore((s) => readBit(s.mem, "MOTOR_UP"));
  const motorDown = usePlcStore((s) => readBit(s.mem, "MOTOR_DOWN"));
  const buzzer = usePlcStore((s) => readBit(s.mem, "BUZZER"));
  const stats = usePlcStore((s) => s.stats);

  const stateName = STATE_NAMES[state] ?? `??${state}`;

  const Pill = ({ on, label, color = "cyan" }: { on: boolean; label: string; color?: string }) => (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border
      ${on
        ? `bg-${color}-500 text-slate-900 border-${color}-300 shadow-[0_0_8px_currentColor]`
        : "bg-slate-800 text-slate-500 border-slate-700"}`}>
      {label}
    </span>
  );

  return (
    <div className="flex items-center gap-3 bg-slate-900/95 border border-slate-700 rounded-lg px-3 py-2 backdrop-blur">
      <div className="flex flex-col">
        <div className="text-[10px] text-slate-500 uppercase">State</div>
        <div className="text-sm font-mono font-bold text-cyan-300">
          {state} <span className="text-slate-400">/</span> {stateName}
        </div>
      </div>
      <div className="h-8 w-px bg-slate-700" />
      <div className="flex flex-col">
        <div className="text-[10px] text-slate-500 uppercase">Floor</div>
        <div className="text-sm font-mono text-amber-300">{display || "-"}</div>
      </div>
      <div className="flex flex-col">
        <div className="text-[10px] text-slate-500 uppercase">Call</div>
        <div className="text-sm font-mono text-cyan-300">{callFloor || "-"}</div>
      </div>
      <div className="flex flex-col">
        <div className="text-[10px] text-slate-500 uppercase">Target</div>
        <div className="text-sm font-mono text-amber-300">{targetFloor || "-"}</div>
      </div>

      <div className="h-8 w-px bg-slate-700" />
      <div className="flex gap-1">
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border
          ${motorUp ? "bg-green-500 text-slate-900 border-green-300" : "bg-slate-800 text-slate-500 border-slate-700"}`}>UP</span>
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border
          ${motorDown ? "bg-green-500 text-slate-900 border-green-300" : "bg-slate-800 text-slate-500 border-slate-700"}`}>DN</span>
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border
          ${overload ? "bg-red-500 text-slate-900 border-red-300 animate-pulse" : "bg-slate-800 text-slate-500 border-slate-700"}`}>OVL</span>
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border
          ${buzzer ? "bg-yellow-400 text-slate-900 border-yellow-200" : "bg-slate-800 text-slate-500 border-slate-700"}`}>BUZ</span>
      </div>

      <div className="ml-auto flex items-center gap-3 relative">
        <div className="text-[10px] font-mono text-slate-500">
          scan #{stats.scanCount} ({stats.lastDtMs.toFixed(0)} ms)
        </div>
        <ConnectionPanel />
        <CameraPresetButtons />
      </div>
    </div>
  );
}
