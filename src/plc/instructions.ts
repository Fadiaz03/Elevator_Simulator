import { PlcMemory, readBit, readWord, writeBit, writeWord } from "./memory";
import { TimerCall } from "./timer";

// ----- Condition tree -----
export type CompareOp = "==" | "<>" | ">" | "<" | ">=" | "<=";
export type Operand = { kind: "sym"; name: string } | { kind: "num"; value: number };

export type Condition =
  | { type: "contact"; symbol: string; inverted?: boolean } // bit contact (NO/NC)
  | { type: "compare"; op: CompareOp; a: Operand; b: Operand }
  | { type: "and"; children: Condition[] }
  | { type: "or"; children: Condition[] }
  | { type: "true" };

// ----- Action list (executed when rung is energized) -----
export type Action =
  | { type: "out"; symbol: string }              // OUT bit (kept ON only while rung is true)
  | { type: "set"; symbol: string }              // SET (latch ON)
  | { type: "rset"; symbol: string }             // RSET (latch OFF)
  | { type: "mov"; value: number; dest: string } // MOV(021) literal -> word
  | { type: "tim"; timer: string; sv: number };  // TIM N #SV (0.1s units)

export interface Rung {
  id: string;        // unique id, mis. "SI-001"
  section: string;   // "SYSTEM_INIT" | "FLOOR_DETECTION" | ...
  comment?: string;
  condition: Condition;
  actions: Action[];
}

const operandValue = (mem: PlcMemory, op: Operand): number => {
  if (op.kind === "num") return op.value;
  return readWord(mem, op.name);
};

export interface EvalTrace {
  rungActive: Record<string, boolean>; // by rung.id
  contactState: Record<string, boolean>; // by `${rungId}|${path}` (path index path)
}

const evalCondition = (
  mem: PlcMemory,
  c: Condition,
  rungId: string,
  path: string,
  trace: EvalTrace,
): boolean => {
  let result = false;
  switch (c.type) {
    case "true":
      result = true;
      break;
    case "contact": {
      const v = readBit(mem, c.symbol);
      result = c.inverted ? !v : v;
      break;
    }
    case "compare": {
      const a = operandValue(mem, c.a);
      const b = operandValue(mem, c.b);
      switch (c.op) {
        case "==": result = a === b; break;
        case "<>": result = a !== b; break;
        case ">":  result = a >  b; break;
        case "<":  result = a <  b; break;
        case ">=": result = a >= b; break;
        case "<=": result = a <= b; break;
      }
      break;
    }
    case "and":
      result = c.children.every((ch, i) =>
        evalCondition(mem, ch, rungId, `${path}.${i}`, trace),
      );
      break;
    case "or":
      result = c.children.some((ch, i) =>
        evalCondition(mem, ch, rungId, `${path}.${i}`, trace),
      );
      break;
  }
  trace.contactState[`${rungId}|${path}`] = result;
  return result;
};

export interface SolveContext {
  timerCalls: TimerCall[];
  outBits: Set<string>; // OUT bits driven this scan (akan di-clear yang tidak ter-drive)
}

export const evalRung = (
  mem: PlcMemory,
  rung: Rung,
  ctx: SolveContext,
  trace: EvalTrace,
): void => {
  const active = evalCondition(mem, rung.condition, rung.id, "0", trace);
  trace.rungActive[rung.id] = active;

  // Even if inactive, we may still need to CALL timers with enable=false
  for (const a of rung.actions) {
    if (a.type === "tim") {
      ctx.timerCalls.push({ name: a.timer, sv: a.sv, enable: active });
    }
  }
  if (!active) return;

  for (const a of rung.actions) {
    switch (a.type) {
      case "out":
        writeBit(mem, a.symbol, true);
        ctx.outBits.add(a.symbol);
        break;
      case "set":
        writeBit(mem, a.symbol, true);
        break;
      case "rset":
        writeBit(mem, a.symbol, false);
        break;
      case "mov":
        writeWord(mem, a.dest, a.value);
        break;
      case "tim":
        // already enqueued above
        break;
    }
  }
};

// ----- DSL helpers untuk membuat rung lebih ringkas -----
export const C = {
  on: (symbol: string): Condition => ({ type: "contact", symbol }),
  off: (symbol: string): Condition => ({ type: "contact", symbol, inverted: true }),
  eq: (sym: string, n: number): Condition => ({ type: "compare", op: "==", a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  ne: (sym: string, n: number): Condition => ({ type: "compare", op: "<>", a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  gt: (sym: string, n: number): Condition => ({ type: "compare", op: ">",  a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  lt: (sym: string, n: number): Condition => ({ type: "compare", op: "<",  a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  ge: (sym: string, n: number): Condition => ({ type: "compare", op: ">=", a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  le: (sym: string, n: number): Condition => ({ type: "compare", op: "<=", a: { kind: "sym", name: sym }, b: { kind: "num", value: n } }),
  // compare two symbols
  eqSym: (a: string, b: string): Condition => ({ type: "compare", op: "==", a: { kind: "sym", name: a }, b: { kind: "sym", name: b } }),
  gtSym: (a: string, b: string): Condition => ({ type: "compare", op: ">",  a: { kind: "sym", name: a }, b: { kind: "sym", name: b } }),
  ltSym: (a: string, b: string): Condition => ({ type: "compare", op: "<",  a: { kind: "sym", name: a }, b: { kind: "sym", name: b } }),
  and: (...children: Condition[]): Condition => ({ type: "and", children }),
  or: (...children: Condition[]): Condition => ({ type: "or", children }),
  T: { type: "true" } as Condition,
};

export const A = {
  out: (symbol: string): Action => ({ type: "out", symbol }),
  set: (symbol: string): Action => ({ type: "set", symbol }),
  rset: (symbol: string): Action => ({ type: "rset", symbol }),
  mov: (value: number, dest: string): Action => ({ type: "mov", value, dest }),
  tim: (timer: string, sv: number): Action => ({ type: "tim", timer, sv }),
};
