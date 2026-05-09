import { useState } from "react";
import { connectBridge, disconnectBridge, useBridgeStore } from "../live/bridgeClient";
import { usePlcStore } from "../store/plcStore";

const STATUS_COLORS: Record<string, string> = {
  idle:       "bg-slate-700 text-slate-400",
  connecting: "bg-amber-600/40 text-amber-300 border-amber-500 animate-pulse",
  open:       "bg-green-600/40 text-green-300 border-green-500",
  closed:     "bg-slate-600/40 text-slate-300 border-slate-500",
  error:      "bg-red-600/40 text-red-300 border-red-500",
};

export function ConnectionPanel() {
  const mode = usePlcStore((s) => s.mode);
  const setMode = usePlcStore((s) => s.setMode);
  const bridge = useBridgeStore();
  const [hostInput, setHostInput] = useState(bridge.host);
  const [showCfg, setShowCfg] = useState(false);

  const onToggleMode = () => {
    if (mode === "SIM") {
      setMode("LIVE");
      bridge.setEnabled(true);
      connectBridge(hostInput);
    } else {
      setMode("SIM");
      bridge.setEnabled(false);
      disconnectBridge();
    }
  };

  const live = mode === "LIVE";
  const statusBadge = `text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_COLORS[bridge.status] ?? STATUS_COLORS.idle}`;

  return (
    <div className="flex items-center gap-2">
      {/* Mode toggle */}
      <button
        onClick={onToggleMode}
        className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold border-2 transition
          ${live
            ? "bg-green-600 text-white border-green-400 shadow-[0_0_10px_#22c55e]"
            : "bg-slate-800 text-cyan-300 border-cyan-700 hover:bg-slate-700"}`}
        title={live ? "Click untuk kembali ke SIM mode" : "Click untuk konek ke bridge & masuk LIVE mode"}
      >
        <span className={`w-2 h-2 rounded-full ${live ? "bg-green-300 animate-pulse" : "bg-cyan-500"}`} />
        {live ? "LIVE" : "SIM"}
      </button>

      {/* Status pill - hanya muncul kalau LIVE */}
      {live && (
        <div className="flex items-center gap-1.5">
          <span className={statusBadge}>
            {bridge.status === "open" ? `WS OPEN · #${bridge.scanCount}` : bridge.status.toUpperCase()}
          </span>
          {bridge.errorCount > 0 && (
            <span className="text-[10px] font-mono text-red-400" title={bridge.lastError ?? ""}>
              err: {bridge.errorCount}
            </span>
          )}
        </div>
      )}

      {/* Settings (collapsible) */}
      <button
        onClick={() => setShowCfg((v) => !v)}
        className="px-1.5 py-1 text-[10px] rounded border border-slate-700 text-slate-400 hover:text-cyan-300 hover:border-cyan-700"
        title="Bridge settings"
      >
        ⚙
      </button>

      {showCfg && (
        <div className="absolute right-3 top-12 z-50 bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-2xl w-72">
          <div className="text-xs font-bold text-cyan-300 uppercase mb-2">Bridge Connection</div>
          <label className="text-[10px] font-mono text-slate-400 mb-1 block">WebSocket URL</label>
          <input
            value={hostInput}
            onChange={(e) => setHostInput(e.target.value)}
            placeholder="ws://localhost:8080"
            className="w-full text-xs font-mono px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => {
                bridge.setHost(hostInput);
                if (live) {
                  disconnectBridge();
                  setTimeout(() => connectBridge(hostInput), 100);
                }
              }}
              className="flex-1 py-1 text-xs rounded border border-cyan-700 text-cyan-300 hover:bg-cyan-900/40"
            >
              Apply
            </button>
            <button
              onClick={() => setShowCfg(false)}
              className="px-2 py-1 text-xs rounded border border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Close
            </button>
          </div>

          <div className="mt-3 text-[10px] font-mono text-slate-500 space-y-0.5 border-t border-slate-700 pt-2">
            <div>Bridge: {bridge.bridgeVersion ?? "-"}</div>
            <div>Poll: {bridge.pollIntervalMs} ms</div>
            <div>Scans: {bridge.scanCount}</div>
            <div>Errors: {bridge.errorCount}</div>
            {bridge.lastError && <div className="text-red-400 break-words">{bridge.lastError}</div>}
          </div>

          <div className="mt-2 text-[10px] text-slate-500 border-t border-slate-700 pt-2">
            <div className="font-bold text-slate-400 mb-1">Cara pakai:</div>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Buka CX-Simulator dengan ladder Anda</li>
              <li>Run <code className="text-cyan-400">npm run bridge</code> di terminal</li>
              <li>Klik tombol <span className="text-green-400">SIM</span> di atas → akan jadi LIVE</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
