// Symbol table mengikuti rencana ladder Anda.
// Address mengikuti konvensi Omron CP1E (channel.bit untuk BOOL, Dxxxx untuk word).

export type SymbolKind = "BOOL" | "UINT";
export type AreaKind = "I" | "Q" | "W" | "D" | "T";

export interface SymbolDef {
  name: string;
  address: string; // human-readable PLC address, e.g. "0.00", "100.02", "W0.00", "D10", "T000"
  area: AreaKind;
  channel: number; // for BOOL: word index inside area; for UINT: word index
  bit?: number;    // BOOL only
  kind: SymbolKind;
  comment?: string;
}

export const SYMBOLS: SymbolDef[] = [
  // ---------- INPUTS (CIO 0) ----------
  { name: "START",              address: "0.00", area: "I", channel: 0, bit: 0,  kind: "BOOL", comment: "Mengaktifkan sistem" },
  { name: "E_STOP",             address: "0.01", area: "I", channel: 0, bit: 1,  kind: "BOOL", comment: "Emergency stop, mematikan semua output" },
  { name: "LS_F1",              address: "0.02", area: "I", channel: 0, bit: 2,  kind: "BOOL", comment: "Limit posisi lantai 1" },
  { name: "LS_F2",              address: "0.03", area: "I", channel: 0, bit: 3,  kind: "BOOL", comment: "Limit posisi lantai 2" },
  { name: "LS_F3",              address: "0.04", area: "I", channel: 0, bit: 4,  kind: "BOOL", comment: "Limit posisi lantai 3" },
  { name: "HALL_UP_F1",         address: "0.05", area: "I", channel: 0, bit: 5,  kind: "BOOL", comment: "Tombol naik di lantai 1" },
  { name: "HALL_UP_F2",         address: "0.06", area: "I", channel: 0, bit: 6,  kind: "BOOL", comment: "Tombol naik di lantai 2" },
  { name: "HALL_DN_F2",         address: "0.07", area: "I", channel: 0, bit: 7,  kind: "BOOL", comment: "Tombol turun di lantai 2" },
  { name: "HALL_DN_F3",         address: "0.08", area: "I", channel: 0, bit: 8,  kind: "BOOL", comment: "Tombol turun di lantai 3" },
  { name: "CAR_F1",             address: "0.09", area: "I", channel: 0, bit: 9,  kind: "BOOL", comment: "Tombol tujuan lantai 1 dalam kabin" },
  { name: "CAR_F2",             address: "0.10", area: "I", channel: 0, bit: 10, kind: "BOOL", comment: "Tombol tujuan lantai 2 dalam kabin" },
  { name: "CAR_F3",             address: "0.11", area: "I", channel: 0, bit: 11, kind: "BOOL", comment: "Tombol tujuan lantai 3 dalam kabin" },
  { name: "LS_DOOR_OPEN",       address: "0.12", area: "I", channel: 0, bit: 12, kind: "BOOL", comment: "Limit pintu terbuka penuh" },
  { name: "LS_DOOR_CLOSE",      address: "0.13", area: "I", channel: 0, bit: 13, kind: "BOOL", comment: "Limit pintu tertutup penuh" },
  { name: "SAFETY_DOOR_SENSOR", address: "0.14", area: "I", channel: 0, bit: 14, kind: "BOOL", comment: "Sensor penghalang pintu" },

  // ---------- OUTPUTS (CIO 100) ----------
  { name: "MOTOR_UP",   address: "100.00", area: "Q", channel: 100, bit: 0, kind: "BOOL", comment: "Motor elevator naik" },
  { name: "MOTOR_DOWN", address: "100.01", area: "Q", channel: 100, bit: 1, kind: "BOOL", comment: "Motor elevator turun" },
  { name: "DOOR_OPEN",  address: "100.02", area: "Q", channel: 100, bit: 2, kind: "BOOL", comment: "Motor/solenoid buka pintu" },
  { name: "DOOR_CLOSE", address: "100.03", area: "Q", channel: 100, bit: 3, kind: "BOOL", comment: "Motor/solenoid tutup pintu" },
  { name: "BUZZER",     address: "100.04", area: "Q", channel: 100, bit: 4, kind: "BOOL", comment: "Alarm overload berkedip 500 ms" },

  // ---------- WORK BITS (W0) ----------
  { name: "OVERLOAD",     address: "W0.00", area: "W", channel: 0, bit: 0, kind: "BOOL", comment: "CAPACITY_KG >= 1601" },
  { name: "AT_CALL",      address: "W0.01", area: "W", channel: 0, bit: 1, kind: "BOOL", comment: "CURRENT_FLOOR == CALL_FLOOR" },
  { name: "AT_TARGET",    address: "W0.02", area: "W", channel: 0, bit: 2, kind: "BOOL", comment: "CURRENT_FLOOR == TARGET_FLOOR" },
  { name: "CALL_ABOVE",   address: "W0.03", area: "W", channel: 0, bit: 3, kind: "BOOL", comment: "CALL_FLOOR > CURRENT_FLOOR" },
  { name: "CALL_BELOW",   address: "W0.04", area: "W", channel: 0, bit: 4, kind: "BOOL", comment: "CALL_FLOOR < CURRENT_FLOOR" },
  { name: "TARGET_ABOVE", address: "W0.05", area: "W", channel: 0, bit: 5, kind: "BOOL", comment: "TARGET_FLOOR > CURRENT_FLOOR" },
  { name: "TARGET_BELOW", address: "W0.06", area: "W", channel: 0, bit: 6, kind: "BOOL", comment: "TARGET_FLOOR < CURRENT_FLOOR" },
  { name: "BLINK_500MS",  address: "W0.07", area: "W", channel: 0, bit: 7, kind: "BOOL", comment: "Pulsa buzzer 500 ms" },

  // ---------- DATA WORDS (D) ----------
  { name: "CAPACITY_KG",   address: "D10", area: "D", channel: 10, kind: "UINT", comment: "Total berat pengguna dalam kg" },
  { name: "FLOOR_DISPLAY", address: "D11", area: "D", channel: 11, kind: "UINT", comment: "Tampilan lantai saat ini" },
  { name: "CURRENT_FLOOR", address: "D12", area: "D", channel: 12, kind: "UINT", comment: "Lantai aktual dari limit switch" },
  { name: "CALL_FLOOR",    address: "D13", area: "D", channel: 13, kind: "UINT", comment: "Lantai asal panggilan luar" },
  { name: "TARGET_FLOOR",  address: "D14", area: "D", channel: 14, kind: "UINT", comment: "Lantai tujuan dari tombol kabin" },
  { name: "STATE",         address: "D15", area: "D", channel: 15, kind: "UINT", comment: "Step operasi elevator" },

  // ---------- TIMERS ----------
  { name: "T000_ARRIVE_DELAY", address: "T000", area: "T", channel: 0, kind: "BOOL", comment: "Delay 1 detik sebelum pintu terbuka" },
  { name: "T001_CLOSE_DELAY",  address: "T001", area: "T", channel: 1, kind: "BOOL", comment: "Delay 1 detik sebelum pintu menutup" },
  { name: "T002_EXIT_DELAY",   address: "T002", area: "T", channel: 2, kind: "BOOL", comment: "Delay 1 detik setelah penumpang keluar" },
  { name: "T003_BUZZER_500MS", address: "T003", area: "T", channel: 3, kind: "BOOL", comment: "Interval buzzer overload 500 ms" },
  { name: "T004_BUZZER_500MS", address: "T004", area: "T", channel: 4, kind: "BOOL", comment: "Interval buzzer overload 500 ms (off-half)" },
];

export const SYMBOL_BY_NAME: Record<string, SymbolDef> = Object.fromEntries(
  SYMBOLS.map((s) => [s.name, s]),
);
