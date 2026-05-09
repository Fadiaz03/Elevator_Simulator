import { usePlcStore } from "../store/plcStore";
import { SYMBOLS } from "../plc/symbols";
import { readBit, readWord } from "../plc/memory";

export function MemoryPanel() {
  const mem = usePlcStore((s) => s.mem);

  const inputs = SYMBOLS.filter((s) => s.area === "I");
  const outputs = SYMBOLS.filter((s) => s.area === "Q");
  const works = SYMBOLS.filter((s) => s.area === "W");
  const datas = SYMBOLS.filter((s) => s.area === "D");
  const timers = SYMBOLS.filter((s) => s.area === "T");

  const Bit = ({ name, address }: { name: string; address: string }) => {
    const v = readBit(mem, name);
    return (
      <div className="flex items-center justify-between text-[10px] font-mono py-0.5">
        <span className={v ? "text-cyan-300" : "text-slate-500"} title={address}>{name}</span>
        <span className={`w-3 h-3 rounded-full ${v ? "bg-cyan-400 shadow-[0_0_6px_#22d3ee]" : "bg-slate-700"}`} />
      </div>
    );
  };

  const Word = ({ name, address }: { name: string; address: string }) => {
    const v = readWord(mem, name);
    return (
      <div className="flex items-center justify-between text-[10px] font-mono py-0.5">
        <span className="text-slate-300" title={address}>{name}</span>
        <span className={`px-1 rounded ${v > 0 ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-500"}`}>
          {v}
        </span>
      </div>
    );
  };

  const Timer = ({ name }: { name: string }) => {
    const t = mem.timers[name];
    const done = t?.done ?? false;
    return (
      <div className="flex items-center justify-between text-[10px] font-mono py-0.5">
        <span className={done ? "text-cyan-300" : "text-slate-500"}>{name}</span>
        <span className="flex items-center gap-1">
          <span className="text-slate-500">SV={t?.sv ?? "-"}</span>
          <span className="text-slate-400">PV={t?.pv?.toFixed(1) ?? "-"}</span>
          <span className={`w-2 h-2 rounded-full ${done ? "bg-cyan-400" : "bg-slate-700"}`} />
        </span>
      </div>
    );
  };

  return (
    <div className="bg-slate-900/95 border border-slate-700 rounded-lg p-3 backdrop-blur shadow-xl">
      <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-2">Memory</div>

      <div className="grid grid-cols-2 gap-x-3">
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-700 mb-1">I (inputs)</div>
          {inputs.map((s) => <Bit key={s.name} name={s.name} address={s.address} />)}
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-700 mb-1">Q (outputs)</div>
          {outputs.map((s) => <Bit key={s.name} name={s.name} address={s.address} />)}
          <div className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-700 mb-1 mt-2">W (work)</div>
          {works.map((s) => <Bit key={s.name} name={s.name} address={s.address} />)}
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-3">
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-700 mb-1">D (data)</div>
          {datas.map((s) => <Word key={s.name} name={s.name} address={s.address} />)}
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-700 mb-1">T (timers)</div>
          {timers.map((s) => <Timer key={s.name} name={s.name} />)}
        </div>
      </div>
    </div>
  );
}
