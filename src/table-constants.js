// table-constants.js
// Shared numbers for the test table and every test file reads them from here

export const TABLE_X = 0; // table centre, left to right
export const TABLE_Y = 0.9; // height of the table top
export const TABLE_Z = -1.2; // table centre, in front of the start position (negative = in front)
export const TABLE_RADIUS = 0.6;

// Where a mass hangs from a pulley: just outside the rim, below the table top.
export const HOOK_RADIUS = TABLE_RADIUS + 0.065;
export const HANG_Y = TABLE_Y - 0.15;