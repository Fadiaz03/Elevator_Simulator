// Dimensi sentral bangunan & elevator. Semua dalam meter.
// Layout (top-down view, looking down -Y):
//
//                               +Z (front, camera-facing)
//                                ▲
//          +─────────────────────┼─────────────────────+
//          │                     │                     │
//          │                  LANDING                  │  <- floor slab (only here)
//          │                     │                     │
//          ├─────────────────────┼─────────────────────┤  <- shaft front wall (with door cutout)
//          │                     │                     │
//          │                   SHAFT                   │  <- empty vertical tube
//          │                     │                     │
//          +─────────────────────┼─────────────────────+
//                                │
//                                -Z (back wall)
//
// Door opens facing +Z. Pintu kabin & landing slide horizontally along X
// menuju "pocket" di balik front wall side panels.

export const WALL_T = 0.12;

// ------- Floor heights -------
export const FLOOR_H = 3.2;
export const NUM_FLOORS = 3;
// FLOOR_Y[1..3] = top of slab tiap lantai (kabin floor flush dengan slab top).
export const FLOOR_Y: readonly number[] = [0, 0, FLOOR_H, FLOOR_H * 2];
export const ROOF_Y = FLOOR_H * NUM_FLOORS; // 9.6
export const PIT_Y = -0.6;

// ------- Shaft -------
export const SHAFT_W_INNER = 3.4;
export const SHAFT_D_INNER = 2.6;
export const SHAFT_W_OUTER = SHAFT_W_INNER + 2 * WALL_T;
export const SHAFT_D_OUTER = SHAFT_D_INNER + 2 * WALL_T;

// ------- Landing -------
export const LANDING_DEPTH = 4.0;
export const LANDING_W_OUTER = SHAFT_W_OUTER + 1.6; // sedikit lebih lebar dari shaft

// ------- Car (cabin) -------
export const CAR_W = 3.2;       // outer width
export const CAR_D = 2.4;       // outer depth
export const CAR_H = 2.5;
export const CAR_WALL = 0.05;

// ------- Door (kabin & landing share dimensions) -------
export const DOOR_OPENING_W = 1.4;
export const DOOR_PANEL_W = DOOR_OPENING_W / 2; // 0.7
export const DOOR_H = 2.0;
export const DOOR_T = 0.05;
// Pocket width on each side of door opening
export const DOOR_POCKET_W = (CAR_W - DOOR_OPENING_W) / 2; // 0.9 → cukup untuk panel 0.7

// ------- Hall panel & COP positions (relative anchors) -------
export const HALL_PANEL_X = SHAFT_W_OUTER / 2 - 0.55; // mounted on front wall to the right of door
// Z = outer face of front shaft wall + half plate thickness + tiny offset
// (front wall extends from Z = SHAFT_D_OUTER/2 to Z = SHAFT_D_OUTER/2 + WALL_T)
export const HALL_PANEL_Z = SHAFT_D_OUTER / 2 + WALL_T + 0.014;
export const HALL_PANEL_Y_OFFSET = 1.4;

export const COP_X = CAR_W / 2 - CAR_WALL - 0.02; // inside right wall of cabin
export const COP_Z = 0.45;                         // slightly toward door side
export const COP_Y_OFFSET = 1.25;

// ------- Useful exports -------
export const SHAFT_FRONT_Z = SHAFT_D_OUTER / 2;
export const SHAFT_BACK_Z = -SHAFT_D_OUTER / 2;
