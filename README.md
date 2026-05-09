# Elevator PLC Simulator

Simulator 3D elevator 3 lantai yang menjalankan **PLC scan emulator** persis sesuai ladder Omron CP1E yang dirancang di project ini. Setiap rung dievaluasi tiap 20 ms (50 Hz), dan posisi fisik kabin/pintu di-couple dua arah dengan limit switch (LS_F1/F2/F3, LS_DOOR_OPEN/CLOSE).

## Run

```bash
cd simulator
npm install
npm run dev
```

Buka <http://localhost:5173/>.

## Arsitektur

```
src/
├── plc/                Engine PLC (data-driven, dapat dipakai tanpa UI)
│   ├── symbols.ts      Symbol table (I/Q/W/D/T) sesuai elevator_symbols.csv
│   ├── memory.ts       Storage bit/word/timer + helper read/write by name
│   ├── timer.ts        Omron TIM (basis 0.1 s)
│   ├── instructions.ts Condition tree + Action list + DSL helper (C, A)
│   ├── rungs.ts        11 section ladder sebagai data
│   └── engine.ts       runScan(): input scan → solve rungs → tick timers
├── store/plcStore.ts   Zustand store: memory + plant (carY, doorOpenness, manual inputs)
├── three/              R3F scene (Building, Elevator, HallPanel, CarPanel, SevenSegment)
├── ui/                 HMI panel (Control, LadderViewer, MemoryPanel, StatusBar)
└── App.tsx
```

### Two-loop coupling

- **PLC scan loop** (driven oleh `<ScanLoop />` di dalam `useFrame`, 50 Hz):
  - Input scan: derive LS_F1/F2/F3 dari `plant.carY`, LS_DOOR_OPEN/CLOSE dari `plant.doorOpenness`, ambil tombol manual.
  - Solve: jalankan `RUNGS[]` satu per satu, isi trace `rungActive` dan `contactState` untuk Live Ladder Viewer.
  - Output scan: write MOTOR_UP/DOWN/DOOR_OPEN/DOOR_CLOSE/BUZZER ke memory.
- **Physics loop** (`useFrame` di `<Elevator />`):
  - MOTOR_UP/DOWN → menambah/mengurangi `plant.carY` (0.9 m/s).
  - DOOR_OPEN/CLOSE → menambah/mengurangi `plant.doorOpenness` (1.2 unit/s).

## Pemetaan section ke folder

| Section ladder | Lokasi rung di kode |
| --- | --- |
| SYSTEM_INIT | `rungs.ts` — rung dengan section `"SYSTEM_INIT"` |
| FLOOR_DETECTION | rung dengan section `"FLOOR_DETECTION"` |
| CALL_INPUT | ... |
| TARGET_INPUT | ... |
| COMPARATOR_FLAGS | ... |
| STATE_SEQUENCE | ... |
| TIMERS | ... |
| DOOR_CONTROL | ... |
| MOTOR_CONTROL | ... |
| ALARM_OUTPUT | ... |
| CYCLE_RESET | ... |

Section di `RUNGS[]` dieksekusi berurutan sesuai array `SECTIONS` di `rungs.ts`. Anda bisa menambah/mengubah rung tanpa menyentuh engine — cukup ubah data.

## Skenario uji

Klik **Outside / Cabin / Top-down / Side cut** di kanan atas untuk berganti view.

1. **Power-on**: tahan **START** beberapa saat → STATE 0 → 10 (IDLE).
2. **Hall call**: klik tombol ▲ atau ▼ di lantai 2 atau 3 → CALL_FLOOR terisi → STATE 20, MOTOR_UP/DOWN aktif → kabin bergerak → STATE 30 → 40 (buka pintu) → 50 (wait target).
3. **Car call**: di STATE 50, klik tombol angka di Car Panel → TARGET_FLOOR terisi → STATE 60 → 70 (closing) → 80 (moving) → 90 → 100 (opening target) → 110 (exit delay) → 120 (auto-close) → 10 (idle).
4. **Overload**: geser slider CAPACITY_KG ke ≥ 1601 saat di STATE 50 → BUZZER berkedip 500 ms, target tidak diterima.
5. **Safety door**: aktifkan toggle SAFETY_DOOR_SENSOR saat STATE 70 atau 120 (closing) → state lompat balik ke 40/100 (re-open).
6. **E-STOP**: aktifkan E-STOP kapanpun → STATE = 0, semua output mati.

## File asal di project

Plan ladder dan symbol table:
- `../elevator_symbols.csv` — symbol table untuk import ke CX-Programmer
- `../elevator_ladder.mnemonic.txt` — implementasi rung-by-rung
- `../workflow.txt` — kebutuhan awal
