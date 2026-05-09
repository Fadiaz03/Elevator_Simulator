import { SYMBOL_BY_NAME, SymbolDef } from "./symbols";

// Snapshot PLC memory yang dipakai engine. Disimpan sebagai object polos
// supaya mudah di-clone (untuk tracing) dan di-render oleh React.
export interface PlcMemory {
  // BOOL bits, di-key oleh "area:channel.bit" agar adresable global.
  bits: Record<string, boolean>;
  // UINT words, di-key oleh "area:channel".
  words: Record<string, number>;
  // Timer present value (dalam unit 0.1 s, sesuai Omron TIM).
  timers: Record<string, { sv: number; pv: number; running: boolean; done: boolean }>;
}

export const createMemory = (): PlcMemory => ({ bits: {}, words: {}, timers: {} });

const bitKey = (s: SymbolDef) => `${s.area}:${s.channel}.${s.bit}`;
const wordKey = (s: SymbolDef) => `${s.area}:${s.channel}`;

const lookup = (name: string): SymbolDef => {
  const s = SYMBOL_BY_NAME[name];
  if (!s) throw new Error(`Unknown symbol: ${name}`);
  return s;
};

export const readBit = (mem: PlcMemory, name: string): boolean => {
  const s = lookup(name);
  if (s.area === "T") return mem.timers[s.name]?.done ?? false;
  if (s.kind !== "BOOL") throw new Error(`${name} bukan BOOL`);
  return mem.bits[bitKey(s)] ?? false;
};

export const writeBit = (mem: PlcMemory, name: string, v: boolean): void => {
  const s = lookup(name);
  if (s.kind !== "BOOL") throw new Error(`${name} bukan BOOL`);
  mem.bits[bitKey(s)] = v;
};

export const readWord = (mem: PlcMemory, name: string): number => {
  const s = lookup(name);
  if (s.kind !== "UINT") throw new Error(`${name} bukan UINT`);
  return mem.words[wordKey(s)] ?? 0;
};

export const writeWord = (mem: PlcMemory, name: string, v: number): void => {
  const s = lookup(name);
  if (s.kind !== "UINT") throw new Error(`${name} bukan UINT`);
  mem.words[wordKey(s)] = v | 0;
};

// Reset semua output Q dan internal W. Inputs (I) dan data D dipertahankan
// kecuali kalau disebutkan eksplisit di rung E_STOP (CALL_FLOOR/TARGET_FLOOR/STATE).
export const resetOutputsAndWork = (mem: PlcMemory): void => {
  for (const s of Object.values(SYMBOL_BY_NAME)) {
    if (s.kind === "BOOL" && (s.area === "Q" || s.area === "W")) {
      mem.bits[bitKey(s)] = false;
    }
  }
};
