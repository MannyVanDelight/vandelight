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

  // Unicorn wings: press Jump in the air to flap. The wings grow each world
  // (World 1: one flap per jump, World 2: two); landing rests them.
  flapHeight: 2.5,        // tiles one flap lifts you
  flaps: 1,               // flaps per jump (main.js sets it from the world)
  overspeedAirDrag: 14,   // tiles/s² that extra speed (rails, springs) bleeds off in the air

  // Sky flight levels: fly the whole way. Tap to rise, let go to sink.
  flightSpeed: 6.5,       // tiles/s forward
  flightGravity: 0.45,    // share of normal gravity
  flightFlapHeight: 1.6,  // tiles one tap lifts you
  flightMaxFall: 7,       // tiles/s

  // Unlockable abilities
  wallSlide: 0.3,         // fall speed share while sliding on a wall
  wallKickHeight: 2.8,    // tiles
  wallKickPush: 1,        // tiles pushed away before steering returns
  glideFallSpeed: 2,      // tiles/s (World 3: hold Jump while falling)
  draftLift: 7,           // tiles/s up in a candy updraft while holding Jump
  draftDrift: 1.5,        // tiles/s up in an updraft without holding Jump
  draftSlow: 0.3,         // share of running speed while inside an updraft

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
  glide: false,
  wallKick: false,
  infiniteFlaps: false,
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
  ['Wings'],
  ['flapHeight', 0.5, 5, 0.1],
  ['flaps', 0, 5, 1],
  ['overspeedAirDrag', 2, 60, 1],
  ['Sky flight'],
  ['flightSpeed', 3, 12, 0.5],
  ['flightGravity', 0.1, 1, 0.05],
  ['flightFlapHeight', 0.5, 4, 0.1],
  ['flightMaxFall', 2, 14, 0.5],
  ['Abilities'],
  ['wallSlide', 0.05, 1, 0.05],
  ['wallKickHeight', 0.5, 5, 0.1],
  ['wallKickPush', 0.2, 3, 0.1],
  ['glideFallSpeed', 0.5, 6, 0.1],
  ['draftLift', 2, 14, 0.5],
  ['draftDrift', -3, 6, 0.5],
  ['draftSlow', 0.1, 1, 0.05],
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
    flapVelocity: Math.sqrt(2 * g * tuning.flapHeight) + fix,
    flightGravity: g * tuning.flightGravity,
    flightFlapVelocity: Math.sqrt(2 * g * tuning.flightGravity * tuning.flightFlapHeight),
    wallKickVelocity: Math.sqrt(2 * g * tuning.wallKickHeight) + fix,
    springVelocity: Math.sqrt(2 * g * tuning.springHeight) + fix,
    bounceVelocity: Math.sqrt(2 * g * tuning.bounceHeight) + fix,
    bounceHighVelocity: Math.sqrt(2 * g * tuning.bounceHighHeight) + fix,
  };
}
