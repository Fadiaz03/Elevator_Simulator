import { A, C, Rung } from "./instructions";

// Section dieksekusi dalam urutan ini (mirip section di CX-Programmer).
export const SECTIONS = [
  "SYSTEM_INIT",
  "FLOOR_DETECTION",
  "CALL_INPUT",
  "TARGET_INPUT",
  "COMPARATOR_FLAGS",
  "STATE_SEQUENCE",
  "TIMERS",
  "DOOR_CONTROL",
  "MOTOR_CONTROL",
  "ALARM_OUTPUT",
  "CYCLE_RESET",
] as const;
export type SectionName = (typeof SECTIONS)[number];

// Helper builder
let counter = 0;
const r = (section: SectionName, comment: string, condition: Rung["condition"], actions: Rung["actions"]): Rung => ({
  id: `${section}-${String(++counter).padStart(3, "0")}`,
  section,
  comment,
  condition,
  actions,
});

export const RUNGS: Rung[] = [
  // ============================================================
  // 1. SYSTEM_INIT
  // ============================================================
  r("SYSTEM_INIT", "E_STOP -> STATE := 0",
    C.on("E_STOP"),
    [A.mov(0, "STATE")]),
  r("SYSTEM_INIT", "E_STOP -> CALL_FLOOR := 0",
    C.on("E_STOP"),
    [A.mov(0, "CALL_FLOOR")]),
  r("SYSTEM_INIT", "E_STOP -> TARGET_FLOOR := 0",
    C.on("E_STOP"),
    [A.mov(0, "TARGET_FLOOR")]),
  r("SYSTEM_INIT", "E_STOP -> RSET BLINK_500MS",
    C.on("E_STOP"),
    [A.rset("BLINK_500MS")]),
  r("SYSTEM_INIT", "START AND NOT E_STOP AND STATE==0 -> STATE := 10",
    C.and(C.on("START"), C.off("E_STOP"), C.eq("STATE", 0)),
    [A.mov(10, "STATE")]),

  // ============================================================
  // 2. FLOOR_DETECTION (LS_F1/F2/F3 -> CURRENT_FLOOR + FLOOR_DISPLAY)
  // ============================================================
  r("FLOOR_DETECTION", "LS_F1 -> CURRENT_FLOOR := 1", C.on("LS_F1"), [A.mov(1, "CURRENT_FLOOR")]),
  r("FLOOR_DETECTION", "LS_F1 -> FLOOR_DISPLAY := 1", C.on("LS_F1"), [A.mov(1, "FLOOR_DISPLAY")]),
  r("FLOOR_DETECTION", "LS_F2 -> CURRENT_FLOOR := 2", C.on("LS_F2"), [A.mov(2, "CURRENT_FLOOR")]),
  r("FLOOR_DETECTION", "LS_F2 -> FLOOR_DISPLAY := 2", C.on("LS_F2"), [A.mov(2, "FLOOR_DISPLAY")]),
  r("FLOOR_DETECTION", "LS_F3 -> CURRENT_FLOOR := 3", C.on("LS_F3"), [A.mov(3, "CURRENT_FLOOR")]),
  r("FLOOR_DETECTION", "LS_F3 -> FLOOR_DISPLAY := 3", C.on("LS_F3"), [A.mov(3, "FLOOR_DISPLAY")]),

  // ============================================================
  // 3. CALL_INPUT (hall buttons -> CALL_FLOOR, hanya saat idle dan kosong)
  // ============================================================
  r("CALL_INPUT", "STATE==10 AND CALL_FLOOR==0 AND HALL_UP_F1 -> CALL_FLOOR := 1",
    C.and(C.eq("STATE", 10), C.eq("CALL_FLOOR", 0), C.on("HALL_UP_F1")),
    [A.mov(1, "CALL_FLOOR")]),
  r("CALL_INPUT", "STATE==10 AND CALL_FLOOR==0 AND HALL_UP_F2 -> CALL_FLOOR := 2",
    C.and(C.eq("STATE", 10), C.eq("CALL_FLOOR", 0), C.on("HALL_UP_F2")),
    [A.mov(2, "CALL_FLOOR")]),
  r("CALL_INPUT", "STATE==10 AND CALL_FLOOR==0 AND HALL_DN_F2 -> CALL_FLOOR := 2",
    C.and(C.eq("STATE", 10), C.eq("CALL_FLOOR", 0), C.on("HALL_DN_F2")),
    [A.mov(2, "CALL_FLOOR")]),
  r("CALL_INPUT", "STATE==10 AND CALL_FLOOR==0 AND HALL_DN_F3 -> CALL_FLOOR := 3",
    C.and(C.eq("STATE", 10), C.eq("CALL_FLOOR", 0), C.on("HALL_DN_F3")),
    [A.mov(3, "CALL_FLOOR")]),

  // ============================================================
  // 4. TARGET_INPUT (car buttons -> TARGET_FLOOR, hanya saat STATE=50, tidak overload)
  // ============================================================
  r("TARGET_INPUT", "STATE==50 AND NOT OVERLOAD AND TARGET_FLOOR==0 AND CAR_F1 AND CURRENT_FLOOR<>1",
    C.and(C.eq("STATE", 50), C.off("OVERLOAD"), C.eq("TARGET_FLOOR", 0), C.on("CAR_F1"), C.ne("CURRENT_FLOOR", 1)),
    [A.mov(1, "TARGET_FLOOR")]),
  r("TARGET_INPUT", "STATE==50 AND NOT OVERLOAD AND TARGET_FLOOR==0 AND CAR_F2 AND CURRENT_FLOOR<>2",
    C.and(C.eq("STATE", 50), C.off("OVERLOAD"), C.eq("TARGET_FLOOR", 0), C.on("CAR_F2"), C.ne("CURRENT_FLOOR", 2)),
    [A.mov(2, "TARGET_FLOOR")]),
  r("TARGET_INPUT", "STATE==50 AND NOT OVERLOAD AND TARGET_FLOOR==0 AND CAR_F3 AND CURRENT_FLOOR<>3",
    C.and(C.eq("STATE", 50), C.off("OVERLOAD"), C.eq("TARGET_FLOOR", 0), C.on("CAR_F3"), C.ne("CURRENT_FLOOR", 3)),
    [A.mov(3, "TARGET_FLOOR")]),

  // ============================================================
  // 5. COMPARATOR_FLAGS (W bits derived setiap scan)
  // ============================================================
  r("COMPARATOR_FLAGS", "CAPACITY_KG >= 1601 -> OVERLOAD",
    C.ge("CAPACITY_KG", 1601),
    [A.out("OVERLOAD")]),
  r("COMPARATOR_FLAGS", "CALL_FLOOR<>0 AND CURRENT_FLOOR==CALL_FLOOR -> AT_CALL",
    C.and(C.ne("CALL_FLOOR", 0), C.eqSym("CURRENT_FLOOR", "CALL_FLOOR")),
    [A.out("AT_CALL")]),
  r("COMPARATOR_FLAGS", "TARGET_FLOOR<>0 AND CURRENT_FLOOR==TARGET_FLOOR -> AT_TARGET",
    C.and(C.ne("TARGET_FLOOR", 0), C.eqSym("CURRENT_FLOOR", "TARGET_FLOOR")),
    [A.out("AT_TARGET")]),
  r("COMPARATOR_FLAGS", "CALL_FLOOR<>0 AND CALL_FLOOR > CURRENT_FLOOR -> CALL_ABOVE",
    C.and(C.ne("CALL_FLOOR", 0), C.gtSym("CALL_FLOOR", "CURRENT_FLOOR")),
    [A.out("CALL_ABOVE")]),
  r("COMPARATOR_FLAGS", "CALL_FLOOR<>0 AND CALL_FLOOR < CURRENT_FLOOR -> CALL_BELOW",
    C.and(C.ne("CALL_FLOOR", 0), C.ltSym("CALL_FLOOR", "CURRENT_FLOOR")),
    [A.out("CALL_BELOW")]),
  r("COMPARATOR_FLAGS", "TARGET_FLOOR<>0 AND TARGET_FLOOR > CURRENT_FLOOR -> TARGET_ABOVE",
    C.and(C.ne("TARGET_FLOOR", 0), C.gtSym("TARGET_FLOOR", "CURRENT_FLOOR")),
    [A.out("TARGET_ABOVE")]),
  r("COMPARATOR_FLAGS", "TARGET_FLOOR<>0 AND TARGET_FLOOR < CURRENT_FLOOR -> TARGET_BELOW",
    C.and(C.ne("TARGET_FLOOR", 0), C.ltSym("TARGET_FLOOR", "CURRENT_FLOOR")),
    [A.out("TARGET_BELOW")]),

  // ============================================================
  // 6. STATE_SEQUENCE (transisi state machine)
  // ============================================================
  r("STATE_SEQUENCE", "STATE==10 AND CALL_FLOOR<>0 AND NOT AT_CALL -> STATE := 20",
    C.and(C.eq("STATE", 10), C.ne("CALL_FLOOR", 0), C.off("AT_CALL")),
    [A.mov(20, "STATE")]),
  r("STATE_SEQUENCE", "STATE==10 AND CALL_FLOOR<>0 AND AT_CALL -> STATE := 30",
    C.and(C.eq("STATE", 10), C.ne("CALL_FLOOR", 0), C.on("AT_CALL")),
    [A.mov(30, "STATE")]),
  r("STATE_SEQUENCE", "STATE==20 AND AT_CALL -> STATE := 30",
    C.and(C.eq("STATE", 20), C.on("AT_CALL")),
    [A.mov(30, "STATE")]),
  r("STATE_SEQUENCE", "STATE==30 AND T000 -> STATE := 40",
    C.and(C.eq("STATE", 30), C.on("T000_ARRIVE_DELAY")),
    [A.mov(40, "STATE")]),
  r("STATE_SEQUENCE", "STATE==40 AND LS_DOOR_OPEN -> STATE := 50",
    C.and(C.eq("STATE", 40), C.on("LS_DOOR_OPEN")),
    [A.mov(50, "STATE")]),
  r("STATE_SEQUENCE", "STATE==50 AND NOT OVERLOAD AND TARGET_FLOOR<>0 AND NOT AT_TARGET -> STATE := 60",
    C.and(C.eq("STATE", 50), C.off("OVERLOAD"), C.ne("TARGET_FLOOR", 0), C.off("AT_TARGET")),
    [A.mov(60, "STATE")]),
  r("STATE_SEQUENCE", "STATE==60 AND T001 -> STATE := 70",
    C.and(C.eq("STATE", 60), C.on("T001_CLOSE_DELAY")),
    [A.mov(70, "STATE")]),
  r("STATE_SEQUENCE", "STATE==70 AND SAFETY_DOOR_SENSOR -> STATE := 40 (reopen)",
    C.and(C.eq("STATE", 70), C.on("SAFETY_DOOR_SENSOR")),
    [A.mov(40, "STATE")]),
  r("STATE_SEQUENCE", "STATE==70 AND NOT SAFETY AND LS_DOOR_CLOSE -> STATE := 80",
    C.and(C.eq("STATE", 70), C.off("SAFETY_DOOR_SENSOR"), C.on("LS_DOOR_CLOSE")),
    [A.mov(80, "STATE")]),
  r("STATE_SEQUENCE", "STATE==80 AND AT_TARGET -> STATE := 90",
    C.and(C.eq("STATE", 80), C.on("AT_TARGET")),
    [A.mov(90, "STATE")]),
  r("STATE_SEQUENCE", "STATE==90 AND T000 -> STATE := 100",
    C.and(C.eq("STATE", 90), C.on("T000_ARRIVE_DELAY")),
    [A.mov(100, "STATE")]),
  r("STATE_SEQUENCE", "STATE==100 AND LS_DOOR_OPEN -> STATE := 110",
    C.and(C.eq("STATE", 100), C.on("LS_DOOR_OPEN")),
    [A.mov(110, "STATE")]),
  r("STATE_SEQUENCE", "STATE==110 AND T002 -> STATE := 120",
    C.and(C.eq("STATE", 110), C.on("T002_EXIT_DELAY")),
    [A.mov(120, "STATE")]),
  r("STATE_SEQUENCE", "STATE==120 AND SAFETY_DOOR_SENSOR -> STATE := 100 (reopen)",
    C.and(C.eq("STATE", 120), C.on("SAFETY_DOOR_SENSOR")),
    [A.mov(100, "STATE")]),

  // ============================================================
  // 7. TIMERS (delay arrive 1 s, delay close 1 s, delay exit 1 s, blink 0.5 s x2)
  // ============================================================
  r("TIMERS", "STATE==30 OR STATE==90 -> TIM 000 #0010 (1s)",
    C.or(C.eq("STATE", 30), C.eq("STATE", 90)),
    [A.tim("T000_ARRIVE_DELAY", 10)]),
  r("TIMERS", "STATE==60 -> TIM 001 #0010 (1s)",
    C.eq("STATE", 60),
    [A.tim("T001_CLOSE_DELAY", 10)]),
  r("TIMERS", "STATE==110 -> TIM 002 #0010 (1s)",
    C.eq("STATE", 110),
    [A.tim("T002_EXIT_DELAY", 10)]),
  r("TIMERS", "OVERLOAD AND NOT BLINK_500MS -> TIM 003 #0005 (0.5s)",
    C.and(C.on("OVERLOAD"), C.off("BLINK_500MS")),
    [A.tim("T003_BUZZER_500MS", 5)]),
  r("TIMERS", "OVERLOAD AND NOT BLINK_500MS AND T003 -> SET BLINK_500MS",
    C.and(C.on("OVERLOAD"), C.off("BLINK_500MS"), C.on("T003_BUZZER_500MS")),
    [A.set("BLINK_500MS")]),
  r("TIMERS", "OVERLOAD AND BLINK_500MS -> TIM 004 #0005 (0.5s)",
    C.and(C.on("OVERLOAD"), C.on("BLINK_500MS")),
    [A.tim("T004_BUZZER_500MS", 5)]),
  r("TIMERS", "OVERLOAD AND BLINK_500MS AND T004 -> RSET BLINK_500MS",
    C.and(C.on("OVERLOAD"), C.on("BLINK_500MS"), C.on("T004_BUZZER_500MS")),
    [A.rset("BLINK_500MS")]),
  r("TIMERS", "NOT OVERLOAD -> RSET BLINK_500MS",
    C.off("OVERLOAD"),
    [A.rset("BLINK_500MS")]),

  // ============================================================
  // 8. DOOR_CONTROL
  // ============================================================
  r("DOOR_CONTROL", "(STATE==40 OR 100) AND NOT LS_DOOR_OPEN AND NOT E_STOP -> DOOR_OPEN",
    C.and(C.or(C.eq("STATE", 40), C.eq("STATE", 100)), C.off("LS_DOOR_OPEN"), C.off("E_STOP")),
    [A.out("DOOR_OPEN")]),
  r("DOOR_CONTROL", "(STATE==70 OR 120) AND NOT LS_DOOR_CLOSE AND NOT SAFETY AND NOT E_STOP -> DOOR_CLOSE",
    C.and(C.or(C.eq("STATE", 70), C.eq("STATE", 120)), C.off("LS_DOOR_CLOSE"), C.off("SAFETY_DOOR_SENSOR"), C.off("E_STOP")),
    [A.out("DOOR_CLOSE")]),

  // ============================================================
  // 9. MOTOR_CONTROL
  // ============================================================
  r("MOTOR_CONTROL", "STATE==20 + LS_DOOR_CLOSE + NOT OVERLOAD + NOT E_STOP + CALL_ABOVE -> MOTOR_UP",
    C.and(C.eq("STATE", 20), C.on("LS_DOOR_CLOSE"), C.off("OVERLOAD"), C.off("E_STOP"), C.on("CALL_ABOVE")),
    [A.out("MOTOR_UP")]),
  r("MOTOR_CONTROL", "STATE==80 + LS_DOOR_CLOSE + NOT OVERLOAD + NOT E_STOP + TARGET_ABOVE -> MOTOR_UP",
    C.and(C.eq("STATE", 80), C.on("LS_DOOR_CLOSE"), C.off("OVERLOAD"), C.off("E_STOP"), C.on("TARGET_ABOVE")),
    [A.out("MOTOR_UP")]),
  r("MOTOR_CONTROL", "STATE==20 + LS_DOOR_CLOSE + NOT OVERLOAD + NOT E_STOP + CALL_BELOW -> MOTOR_DOWN",
    C.and(C.eq("STATE", 20), C.on("LS_DOOR_CLOSE"), C.off("OVERLOAD"), C.off("E_STOP"), C.on("CALL_BELOW")),
    [A.out("MOTOR_DOWN")]),
  r("MOTOR_CONTROL", "STATE==80 + LS_DOOR_CLOSE + NOT OVERLOAD + NOT E_STOP + TARGET_BELOW -> MOTOR_DOWN",
    C.and(C.eq("STATE", 80), C.on("LS_DOOR_CLOSE"), C.off("OVERLOAD"), C.off("E_STOP"), C.on("TARGET_BELOW")),
    [A.out("MOTOR_DOWN")]),

  // ============================================================
  // 10. ALARM_OUTPUT
  // ============================================================
  r("ALARM_OUTPUT", "STATE==50 AND OVERLOAD AND BLINK_500MS -> BUZZER",
    C.and(C.eq("STATE", 50), C.on("OVERLOAD"), C.on("BLINK_500MS")),
    [A.out("BUZZER")]),

  // ============================================================
  // 11. CYCLE_RESET
  // ============================================================
  r("CYCLE_RESET", "STATE==120 AND LS_DOOR_CLOSE AND NOT SAFETY -> CALL_FLOOR := 0",
    C.and(C.eq("STATE", 120), C.on("LS_DOOR_CLOSE"), C.off("SAFETY_DOOR_SENSOR")),
    [A.mov(0, "CALL_FLOOR")]),
  r("CYCLE_RESET", "STATE==120 AND LS_DOOR_CLOSE AND NOT SAFETY -> TARGET_FLOOR := 0",
    C.and(C.eq("STATE", 120), C.on("LS_DOOR_CLOSE"), C.off("SAFETY_DOOR_SENSOR")),
    [A.mov(0, "TARGET_FLOOR")]),
  r("CYCLE_RESET", "STATE==120 AND LS_DOOR_CLOSE AND NOT SAFETY -> STATE := 10",
    C.and(C.eq("STATE", 120), C.on("LS_DOOR_CLOSE"), C.off("SAFETY_DOOR_SENSOR")),
    [A.mov(10, "STATE")]),
];
