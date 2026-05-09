import { useState } from "react";
import { RUNGS, SECTIONS, SectionName } from "../plc/rungs";
import { Action, Condition } from "../plc/instructions";
import { usePlcStore } from "../store/plcStore";

function ContactView({ c, rungId, path, traceContact }: { c: Condition; rungId: string; path: string; traceContact: Record<string, boolean> }) {
  const active = traceContact[`${rungId}|${path}`] ?? false;

  if (c.type === "contact") {
    const inv = c.inverted;
    return (
      <span
        className={`inline-flex items-center px-1 rounded border font-mono text-[11px] mx-0.5
          ${active
            ? "bg-cyan-900/60 text-cyan-200 border-cyan-500 shadow-[0_0_6px_#22d3ee]"
            : "bg-slate-800 text-slate-400 border-slate-700"}`}
        title={`${c.symbol} ${active ? "TRUE" : "FALSE"}`}
      >
        {inv ? "─/─" : "─┤├─"} {c.symbol}
      </span>
    );
  }

  if (c.type === "compare") {
    const a = c.a.kind === "sym" ? c.a.name : `&${c.a.value}`;
    const b = c.b.kind === "sym" ? c.b.name : `&${c.b.value}`;
    return (
      <span
        className={`inline-flex items-center px-1 rounded border font-mono text-[11px] mx-0.5
          ${active
            ? "bg-amber-900/60 text-amber-200 border-amber-500 shadow-[0_0_6px_#f59e0b]"
            : "bg-slate-800 text-slate-400 border-slate-700"}`}
      >
        [{a} {c.op} {b}]
      </span>
    );
  }

  if (c.type === "and") {
    return (
      <span className="inline-flex items-center">
        {c.children.map((ch, i) => (
          <ContactView key={i} c={ch} rungId={rungId} path={`${path}.${i}`} traceContact={traceContact} />
        ))}
      </span>
    );
  }

  if (c.type === "or") {
    return (
      <span className={`inline-flex items-center px-1 rounded border ${active ? "border-cyan-500/50" : "border-slate-700/60"}`}>
        <span className="text-[10px] text-slate-500 mr-1">OR(</span>
        {c.children.map((ch, i) => (
          <ContactView key={i} c={ch} rungId={rungId} path={`${path}.${i}`} traceContact={traceContact} />
        ))}
        <span className="text-[10px] text-slate-500 ml-1">)</span>
      </span>
    );
  }

  return <span className="text-slate-500">─</span>;
}

function ActionView({ a }: { a: Action }) {
  let label = "";
  let cls = "bg-slate-800 border-slate-700 text-slate-300";
  switch (a.type) {
    case "out": label = `(${a.symbol})`; cls = "bg-emerald-900/40 border-emerald-700 text-emerald-300"; break;
    case "set": label = `SET ${a.symbol}`; cls = "bg-purple-900/40 border-purple-700 text-purple-300"; break;
    case "rset": label = `RSET ${a.symbol}`; cls = "bg-pink-900/40 border-pink-700 text-pink-300"; break;
    case "mov": label = `MOV &${a.value} -> ${a.dest}`; cls = "bg-amber-900/40 border-amber-700 text-amber-300"; break;
    case "tim": label = `TIM ${a.timer} #${String(a.sv).padStart(4, "0")}`; cls = "bg-blue-900/40 border-blue-700 text-blue-300"; break;
  }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded border font-mono text-[11px] ${cls}`}>
      {label}
    </span>
  );
}

export function LadderViewer() {
  const [section, setSection] = useState<SectionName>("STATE_SEQUENCE");
  const trace = usePlcStore((s) => s.trace);
  const rungs = RUNGS.filter((r) => r.section === section);

  return (
    <div className="bg-slate-900/95 border border-slate-700 rounded-lg backdrop-blur shadow-xl flex flex-col h-full">
      <div className="px-3 py-2 border-b border-slate-700">
        <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-1.5">Live Ladder Viewer</div>
        <div className="flex flex-wrap gap-1">
          {SECTIONS.map((sec) => {
            const anyActive = RUNGS.some((r) => r.section === sec && trace.rungActive[r.id]);
            return (
              <button
                key={sec}
                onClick={() => setSection(sec)}
                className={`px-2 py-0.5 text-[10px] rounded border font-mono transition
                  ${section === sec
                    ? "bg-cyan-500 text-slate-900 border-cyan-300"
                    : anyActive
                      ? "bg-cyan-900/40 text-cyan-300 border-cyan-700"
                      : "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700"}`}
              >
                {sec}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-2 space-y-1">
        {rungs.map((r) => {
          const active = trace.rungActive[r.id];
          return (
            <div
              key={r.id}
              className={`rounded border px-2 py-1.5 transition
                ${active
                  ? "bg-cyan-950/40 border-cyan-700 shadow-[0_0_10px_#0891b240]"
                  : "bg-slate-950/60 border-slate-800"}`}
            >
              <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500 mb-1">
                <span className={active ? "text-cyan-300 font-bold" : ""}>{r.id}</span>
                <span className="text-slate-600 truncate">{r.comment}</span>
              </div>
              <div className="flex items-center flex-wrap gap-1">
                <span className={`text-slate-600 font-mono text-[11px] ${active ? "text-cyan-400" : ""}`}>├</span>
                <ContactView c={r.condition} rungId={r.id} path="0" traceContact={trace.contactState} />
                <span className={`text-slate-600 font-mono text-[11px] ${active ? "text-cyan-400" : ""}`}>──</span>
                <span className={`text-slate-600 font-mono text-[11px] ${active ? "text-cyan-400" : ""}`}>▶</span>
                {r.actions.map((a, i) => <ActionView key={i} a={a} />)}
                <span className={`text-slate-600 font-mono text-[11px] ${active ? "text-cyan-400" : ""}`}>┤</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
