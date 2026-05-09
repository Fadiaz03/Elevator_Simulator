// Mapping symbol -> FINS address untuk bridge.
// Mirror simulator/src/plc/symbols.ts tetapi dengan info FINS area codes.

// FINS Memory Area Codes (Omron CP1E / CJ / CS / NJ):
//   0x30  CIO Bit area
//   0xB0  CIO Word area
//   0x31  Work Bit area (W)
//   0xB1  Work Word area (W)
//   0x82  DM Word area (D)
//   0x09  Timer Done Flag (Bit area for completion flags)
//   0x89  Timer Present Value (Word area)

export type AreaKind = "CIO_BIT" | "CIO_WORD" | "W_BIT" | "W_WORD" | "DM_WORD" | "T_FLAG" | "T_PV";
export type SymbolKind = "BOOL" | "UINT";

export interface SymbolDef {
  name: string;
  kind: SymbolKind;
  area: AreaKind;
  word: number; // word address (untuk BOOL: word yang berisi bit)
  bit?: number; // bit position (0..15)
  comment?: string;
}

export const SYMBOLS: SymbolDef[] = [
  // Inputs (CIO 0)
  { name: "START",              kind: "BOOL", area: "CIO_BIT", word: 0, bit: 0  },
  { name: "E_STOP",             kind: "BOOL", area: "CIO_BIT", word: 0, bit: 1  },
  { name: "LS_F1",              kind: "BOOL", area: "CIO_BIT", word: 0, bit: 2  },
  { name: "LS_F2",              kind: "BOOL", area: "CIO_BIT", word: 0, bit: 3  },
  { name: "LS_F3",              kind: "BOOL", area: "CIO_BIT", word: 0, bit: 4  },
  { name: "HALL_UP_F1",         kind: "BOOL", area: "CIO_BIT", word: 0, bit: 5  },
  { name: "HALL_UP_F2",         kind: "BOOL", area: "CIO_BIT", word: 0, bit: 6  },
  { name: "HALL_DN_F2",         kind: "BOOL", area: "CIO_BIT", word: 0, bit: 7  },
  { name: "HALL_DN_F3",         kind: "BOOL", area: "CIO_BIT", word: 0, bit: 8  },
  { name: "CAR_F1",             kind: "BOOL", area: "CIO_BIT", word: 0, bit: 9  },
  { name: "CAR_F2",             kind: "BOOL", area: "CIO_BIT", word: 0, bit: 10 },
  { name: "CAR_F3",             kind: "BOOL", area: "CIO_BIT", word: 0, bit: 11 },
  { name: "LS_DOOR_OPEN",       kind: "BOOL", area: "CIO_BIT", word: 0, bit: 12 },
  { name: "LS_DOOR_CLOSE",      kind: "BOOL", area: "CIO_BIT", word: 0, bit: 13 },
  { name: "SAFETY_DOOR_SENSOR", kind: "BOOL", area: "CIO_BIT", word: 0, bit: 14 },

  // Outputs (CIO 100)
  { name: "MOTOR_UP",   kind: "BOOL", area: "CIO_BIT", word: 100, bit: 0 },
  { name: "MOTOR_DOWN", kind: "BOOL", area: "CIO_BIT", word: 100, bit: 1 },
  { name: "DOOR_OPEN",  kind: "BOOL", area: "CIO_BIT", word: 100, bit: 2 },
  { name: "DOOR_CLOSE", kind: "BOOL", area: "CIO_BIT", word: 100, bit: 3 },
  { name: "BUZZER",     kind: "BOOL", area: "CIO_BIT", word: 100, bit: 4 },

  // Work bits (W0)
  { name: "OVERLOAD",     kind: "BOOL", area: "W_BIT", word: 0, bit: 0 },
  { name: "AT_CALL",      kind: "BOOL", area: "W_BIT", word: 0, bit: 1 },
  { name: "AT_TARGET",    kind: "BOOL", area: "W_BIT", word: 0, bit: 2 },
  { name: "CALL_ABOVE",   kind: "BOOL", area: "W_BIT", word: 0, bit: 3 },
  { name: "CALL_BELOW",   kind: "BOOL", area: "W_BIT", word: 0, bit: 4 },
  { name: "TARGET_ABOVE", kind: "BOOL", area: "W_BIT", word: 0, bit: 5 },
  { name: "TARGET_BELOW", kind: "BOOL", area: "W_BIT", word: 0, bit: 6 },
  { name: "BLINK_500MS",  kind: "BOOL", area: "W_BIT", word: 0, bit: 7 },

  // Data words (D)
  { name: "CAPACITY_KG",   kind: "UINT", area: "DM_WORD", word: 10 },
  { name: "FLOOR_DISPLAY", kind: "UINT", area: "DM_WORD", word: 11 },
  { name: "CURRENT_FLOOR", kind: "UINT", area: "DM_WORD", word: 12 },
  { name: "CALL_FLOOR",    kind: "UINT", area: "DM_WORD", word: 13 },
  { name: "TARGET_FLOOR",  kind: "UINT", area: "DM_WORD", word: 14 },
  { name: "STATE",         kind: "UINT", area: "DM_WORD", word: 15 },

  // Timer Done flags (T000-T004)
  { name: "T000_ARRIVE_DELAY", kind: "BOOL", area: "T_FLAG", word: 0, bit: 0 },
  { name: "T001_CLOSE_DELAY",  kind: "BOOL", area: "T_FLAG", word: 1, bit: 0 },
  { name: "T002_EXIT_DELAY",   kind: "BOOL", area: "T_FLAG", word: 2, bit: 0 },
  { name: "T003_BUZZER_500MS", kind: "BOOL", area: "T_FLAG", word: 3, bit: 0 },
  { name: "T004_BUZZER_500MS", kind: "BOOL", area: "T_FLAG", word: 4, bit: 0 },
];

// Read groups: kelompokkan symbol untuk efficient bulk read.
// Tiap group = satu FINS request.
export interface ReadGroup {
  area: AreaKind;
  startWord: number;
  numWords: number; // for word reads
  members: SymbolDef[];
}

export const READ_GROUPS: ReadGroup[] = [
  // CIO word 0 (covers all 15 input bits via 1 word read)
  {
    area: "CIO_WORD",
    startWord: 0,
    numWords: 1,
    members: SYMBOLS.filter((s) => s.area === "CIO_BIT" && s.word === 0),
  },
  // CIO word 100 (covers all 5 output bits)
  {
    area: "CIO_WORD",
    startWord: 100,
    numWords: 1,
    members: SYMBOLS.filter((s) => s.area === "CIO_BIT" && s.word === 100),
  },
  // W word 0 (covers all 8 work bits)
  {
    area: "W_WORD",
    startWord: 0,
    numWords: 1,
    members: SYMBOLS.filter((s) => s.area === "W_BIT" && s.word === 0),
  },
  // DM 10..15 (6 words)
  {
    area: "DM_WORD",
    startWord: 10,
    numWords: 6,
    members: SYMBOLS.filter((s) => s.area === "DM_WORD"),
  },
];

// FINS area codes (numeric)
export const FINS_AREA: Record<AreaKind, number> = {
  CIO_BIT: 0x30,
  CIO_WORD: 0xb0,
  W_BIT: 0x31,
  W_WORD: 0xb1,
  DM_WORD: 0x82,
  T_FLAG: 0x09,
  T_PV: 0x89,
};

// Helper: extract bit dari word value
export const bitFromWord = (wordVal: number, bit: number): boolean =>
  ((wordVal >> bit) & 1) === 1;
