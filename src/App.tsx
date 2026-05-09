import { Scene } from "./three/Scene";
import { ControlPanel } from "./ui/ControlPanel";
import { LadderViewer } from "./ui/LadderViewer";
import { MemoryPanel } from "./ui/MemoryPanel";
import { StatusBar } from "./ui/StatusBar";

export default function App() {
  return (
    <div className="h-screen w-screen flex flex-col p-2 gap-2 bg-slate-950">
      {/* Status bar */}
      <StatusBar />

      <div className="flex flex-1 gap-2 min-h-0">
        {/* LEFT: 3D Scene */}
        <div className="flex-1 rounded-lg overflow-hidden border border-slate-700 relative min-w-0">
          <Scene />
          <div className="absolute top-2 left-2 text-xs font-mono text-slate-400 bg-slate-900/70 px-2 py-1 rounded border border-slate-700">
            3-Floor Elevator · CP1E PLC Simulation
          </div>
        </div>

        {/* RIGHT: Side panels */}
        <div className="w-[480px] flex flex-col gap-2 overflow-hidden">
          <div className="flex gap-2">
            <div className="flex-1"><ControlPanel /></div>
          </div>
          <div className="flex-1 min-h-0">
            <LadderViewer />
          </div>
          <div className="max-h-[40%] overflow-y-auto thin-scroll">
            <MemoryPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
