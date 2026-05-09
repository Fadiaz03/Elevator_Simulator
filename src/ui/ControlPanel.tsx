import { usePlcStore } from "../store/plcStore";

function Toggle({ label, value, onChange, danger }: { label: string; value: boolean; onChange: (v: boolean) => void; danger?: boolean }) {
  return (
    <label className="flex items-center justify-between gap-2 py-1">
      <span className={`text-xs font-mono ${danger ? "text-red-400" : "text-slate-300"}`}>{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-12 h-6 rounded-full transition shadow-inner
          ${value ? (danger ? "bg-red-600" : "bg-cyan-500") : "bg-slate-700"}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform
          ${value ? "translate-x-6" : "translate-x-0.5"}`} />
      </button>
    </label>
  );
}

export function ControlPanel() {
  const plant = usePlcStore((s) => s.plant);
  const setManual = usePlcStore((s) => s.setManual);
  const reset = usePlcStore((s) => s.reset);

  const overload = plant.manual.CAPACITY_KG >= 1601;

  return (
    <div className="bg-slate-900/95 border border-slate-700 rounded-lg p-3 backdrop-blur shadow-xl">
      <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-2">Plant Inputs</div>

      {/* START momentary */}
      <div className="flex gap-2 mb-3">
        <button
          onMouseDown={() => setManual("START", true)}
          onMouseUp={() => setManual("START", false)}
          onMouseLeave={() => setManual("START", false)}
          className={`flex-1 py-2 rounded-md text-sm font-bold border-2 transition
            ${plant.manual.START
              ? "bg-green-500 text-slate-900 border-green-300 shadow-[0_0_18px_#22c55e]"
              : "bg-slate-800 text-green-400 border-green-700 hover:bg-slate-700"}`}
        >
          START
        </button>
        <button
          onClick={() => setManual("E_STOP", !plant.manual.E_STOP)}
          className={`flex-1 py-2 rounded-md text-sm font-bold border-2 transition
            ${plant.manual.E_STOP
              ? "bg-red-600 text-white border-red-300 shadow-[0_0_22px_#ef4444]"
              : "bg-slate-800 text-red-400 border-red-700 hover:bg-slate-700"}`}
        >
          E-STOP
        </button>
      </div>

      <Toggle label="SAFETY_DOOR_SENSOR" value={plant.manual.SAFETY_DOOR_SENSOR} onChange={(v) => setManual("SAFETY_DOOR_SENSOR", v)} />

      <div className="mt-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-mono text-slate-300">CAPACITY_KG (D10)</span>
          <span className={`text-xs font-mono ${overload ? "text-red-400 font-bold" : "text-cyan-300"}`}>
            {plant.manual.CAPACITY_KG} kg {overload && "OVL"}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={2200}
          step={10}
          value={plant.manual.CAPACITY_KG}
          onChange={(e) => setManual("CAPACITY_KG", Number(e.target.value))}
          className="w-full accent-cyan-500"
        />
        <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
          <span>0</span>
          <span className="text-amber-400">1600 limit</span>
          <span>2200</span>
        </div>
      </div>

      <button
        onClick={reset}
        className="mt-3 w-full py-1.5 text-xs rounded border border-slate-600 text-slate-300 hover:bg-slate-800"
      >
        Reset Simulator
      </button>
    </div>
  );
}
