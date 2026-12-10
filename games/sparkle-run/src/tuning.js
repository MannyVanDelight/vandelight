// Every movement number lives here (handover §5). Distances are in tiles,
// times in seconds. "px" values assume 32 px per tile.
// The debug panel (⚙ button, or the ` key) edits these live; "Copy values"
// gives you a block to paste back over DEFAULT_TUNING.

export const PX = 1 / 32;

export const DEFAULT_TUNING = {
  // Running
  runSpeed: 7,            // tiles/s
  runAccelTime: 0.12,     // s from standstill to full speed
  runDecelTime: 0.08,     // s from full speed to standstill
  airControl: 0.8,        // share of ground acceleration in the air

  // Jumping
  jumpHeight: 3.5,        // tiles, full hold
  jumpTimeToApex: 0.4,    // s, sets gravity strength
  jumpCut: 0.45,          // upward speed is multiplied by this when Jump is let go
  minJumpHold: 0.07,      // s; a quick tap still gives ≈1.5 tiles
  fallGravity: 1.6,       // gravity multiplier while falling
  maxFallSpeed: 14,       // tiles/s
  apexHang: 0.5,          // gravity multiplier near the top of a held jump
  apexThreshold: 2.5,     // tiles/s; "near the top" means |vy| below this

  // Forgiveness
  coyoteTime: 0.12,       // s you can still jump after running off a ledge
  jumpBuffer: 0.15,       // s a too-early Jump press is remembered
  cornerCorrection: 6,    // px sideways nudge when the head clips a corner
  ledgeAssist: 4,         // px; feet this close below a ledge top pop up onto it

  // Rainbow Charge (dash)
  dashTime: 0.15,         // s
  dashSpeed: 20,          // tiles/s during the burst (≈3 tiles)
  dashCarry: 0.6,         // share of dash speed kept as momentum afterwards
  overspeedAirDrag: 14,   // tiles/s² that extra speed bleeds off in the air
  dashCharges: 1,

  // Unlockable abilities
  doubleJumpHeight: 2.5,  // tiles
  wallSlide: 0.3,         // fall speed share while sliding on a wall
  wallKickHeight: 2.8,    // tiles
  wallKickPush: 1,        // tiles pushed away before steering returns
  glideFallSpeed: 2,      // tiles/s

  // Objects
  springHeight: 9,        // tiles
  bounceHeight: 5,        // tiles, bouncy cloud
  bounceHighHeight: 8,    // tiles, bouncy cloud with Jump held
  railSpeed: 10,          // tiles/s on a rainbow rail
  cartSpeed: 10.5,        // tiles/s in the mine cart
  crumbleDelay: 0.45,     // s a crumbling cloud holds you before it drops
  crumbleRespawn: 3,      // s until it puffs back
  crystalRespawn: 2.5,    // s
  respawnDelay: 0.35,     // s (handover: under 0.5 s)
};

// Debug toggles (handover acceptance check: coyote time and jump buffer can be
// switched off to feel the difference). Abilities are unlocked per world later;
// in the sandbox you can switch them on here.
export const DEFAULT_TOGGLES = {
  coyote: true,
  buffer: true,
  cornerCorrection: true,
  ledgeAssist: true,
  doubleJump: false,
  glide: false,
  wallKick: false,
  infiniteDash: false,
  slowMotion: false,
  showHitbox: false,
};

export const tuning = { ...DEFAULT_TUNING };
export const toggles = { ...DEFAULT_TOGGLES };

// Slider ranges for the debug panel.
export const TUNING_UI = [
  ['Running'],
  ['runSpeed', 3, 14, 0.5],
  ['runAccelTime', 0.01, 0.5, 0.01],
  ['runDecelTime', 0.01, 0.5, 0.01],
  ['airControl', 0.1, 1.5, 0.05],
  ['Jumping'],
  ['jumpHeight', 1, 7, 0.1],
  ['jumpTimeToApex', 0.2, 0.8, 0.01],
  ['jumpCut', 0.1, 1, 0.05],
  ['minJumpHold', 0, 0.2, 0.01],
  ['fallGravity', 1, 3, 0.05],
  ['maxFallSpeed', 5, 30, 0.5],
  ['apexHang', 0.2, 1, 0.05],
  ['apexThreshold', 0, 6, 0.1],
  ['Forgiveness'],
  ['coyoteTime', 0, 0.3, 0.01],
  ['jumpBuffer', 0, 0.3, 0.01],
  ['cornerCorrection', 0, 16, 1],
  ['ledgeAssist', 0, 16, 1],
  ['Dash'],
  ['dashTime', 0.05, 0.4, 0.01],
  ['dashSpeed', 8, 40, 0.5],
  ['dashCarry', 0, 1, 0.05],
  ['overspeedAirDrag', 2, 60, 1],
  ['dashCharges', 1, 3, 1],
  ['Abilities'],
  ['doubleJumpHeight', 0.5, 5, 0.1],
  ['wallSlide', 0.05, 1, 0.05],
  ['wallKickHeight', 0.5, 5, 0.1],
  ['wallKickPush', 0.2, 3, 0.1],
  ['glideFallSpeed', 0.5, 6, 0.1],
  ['Objects'],
  ['springHeight', 3, 14, 0.5],
  ['bounceHeight', 2, 10, 0.5],
  ['bounceHighHeight', 3, 14, 0.5],
  ['railSpeed', 5, 18, 0.5],
  ['cartSpeed', 5, 18, 0.5],
  ['crumbleDelay', 0.1, 1.5, 0.05],
  ['respawnDelay', 0.1, 1, 0.05],
];

// Values worked out from the numbers above.
// Launch speeds get half a step of gravity added back so the fixed 60 Hz
// step reaches the exact heights above.
export function derived() {
  const g = (2 * tuning.jumpHeight) / (tuning.jumpTimeToApex ** 2);
  const fix = (g / 60) / 2;
  return {
    gravity: g,
    jumpVelocity: (2 * tuning.jumpHeight) / tuning.jumpTimeToApex + fix,
    runAccel: tuning.runSpeed / Math.max(0.001, tuning.runAccelTime),
    runDecel: tuning.runSpeed / Math.max(0.001, tuning.runDecelTime),
    doubleJumpVelocity: Math.sqrt(2 * g * tuning.doubleJumpHeight) + fix,
    wallKickVelocity: Math.sqrt(2 * g * tuning.wallKickHeight) + fix,
    springVelocity: Math.sqrt(2 * g * tuning.springHeight) + fix,
    bounceVelocity: Math.sqrt(2 * g * tuning.bounceHeight) + fix,
    bounceHighVelocity: Math.sqrt(2 * g * tuning.bounceHighHeight) + fix,
  };
}
