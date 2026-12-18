// table-constants.js
// Shared numbers for the lab set. Every file that needs a size or a height reads it from here.

export const TABLE_X = 0; // table centre, left to right
export const TABLE_Z = -1.2; // table centre, in front of the start position (negative = in front)
export const TABLE_RADIUS = 0.6;
export const TABLE_THICKNESS = 0.04;

// The force table stands on three legs on a lab bench (lab slides, slide 18).
export const BENCH_TOP_Y = 0.7; // height of the bench top
export const BENCH_WIDTH = 2.4; // bench size, left to right
export const BENCH_DEPTH = 1.9; // bench size, front to back
export const TABLE_LEG_HEIGHT = 0.5; // from the bench top up to the table top (long legs: masses need room to drop)
export const TABLE_Y = BENCH_TOP_Y + TABLE_LEG_HEIGHT; // height of the table top

// Pulley size. The clamp grips the table rim. The wheel sticks out past the rim.
export const PULLEY_WHEEL_RADIUS = 0.085;
export const PULLEY_AXLE_OUT = 0.1; // wheel centre, past the table rim
export const PULLEY_AXLE_UP = 0.12; // wheel centre, above the table top

// Where a mass hangs from a pulley: straight below the outer edge of the wheel.
export const HOOK_RADIUS = TABLE_RADIUS + PULLEY_AXLE_OUT + PULLEY_WHEEL_RADIUS;
export const HOOK_TOP_Y = TABLE_Y + PULLEY_AXLE_UP; // where the string leaves the wheel
export const HANG_EYE_Y = TABLE_Y - 0.08; // height of the eye (the top) of a hanging mass

// The centre ring lies flat on the table, so its middle is one wire radius above the surface.
export const RING_REST_ABOVE_TABLE = 0.009;
export const CENTER_RING_RADIUS = 0.06; // from the ring centre to the middle of its wire
export const CENTER_POST_RADIUS = 0.018; // the black post in the middle of the table

// The ring goes around the post, so the post stops it: the ring centre can move at most this far
// from the table centre before the inside of the wire touches the post (slide 18).
export const RING_POST_PLAY = CENTER_RING_RADIUS - RING_REST_ABOVE_TABLE - CENTER_POST_RADIUS;

// The room around the lab. x runs left to right, z runs front to back. The user starts at z = 0
// and looks toward negative z, so the front wall is the one at ROOM_FRONT_Z.
export const ROOM_HALF_WIDTH = 3.4; // side walls stand at x = -3.4 and x = +3.4
export const ROOM_FRONT_Z = -3.7;
export const ROOM_BACK_Z = 2.5;
export const ROOM_HEIGHT = 3.2;
