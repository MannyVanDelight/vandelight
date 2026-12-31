// The unicorn's controller (handover §5). Runs at a fixed 60 Hz step.
// It knows nothing about rendering: it sends events (jump, land, flap, …)
// that main.js turns into sound, particles and camera moves.

import { tuning, toggles, derived } from './tuning.js';
import { railY, railS, railAt } from './world/rails.js';
import { mirrorView, moveBody, supported, wallBeside, under, HAZARD, SOLID, ONEWAY, BOUNCY, CRUMBLE, CRYSTAL, isSolid, isPlatform } from './physics.js';

const approach = (v, target, delta) =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);

export class Player {
  constructor(world, spawn, emit) {
    this.world = world;
    this.emit = emit;
    this.hw = 0.42;          // hitbox half-width (tiles)
    this.h = 1.25;           // hitbox height
    this.checkpoint = { x: spawn.x, y: spawn.y };
    this.safeMode = false;   // Rainbow Gates mode: the unicorn cannot be hurt
    this.rails = [];         // rainbow rails of the level (set by main.js)
    this.movers = [];        // moving platforms (set by main.js; they move before the player)
    this.maxFlaps = tuning.flaps;   // wing flaps per jump (main.js sets it from the world)
    this.flying = false;     // sky flight level: always in the air, tap to rise
    this.canGlide = false;   // World 3 on: hold Jump while falling to glide
    this.canWallKick = false; // World 4 on: jump at a wall, press Jump again to kick off it
    this.draft = 0;          // steps left in a candy updraft (set by the updraft object)
    this.windT = 0; this.windV = 0;   // a wind current pushing sideways (Cloud Kingdom), set by the wind object
    this.canStomp = false;   // World 7 on: horn stomp (in the air, press Stomp to slam straight down)
    this.iceT = 0;           // steps left standing on slippery ice (set by the ice object)
    this.waterT = 0;         // steps left in water (Bubble Lagoon), set by the water object
    this.slideT = 0; this.slideDir = 1;   // Starsand Desert: on a sand slide (set by the slide object)
    this.sandT = 0; this.sandStill = 0;   // Starsand Desert: in sinking sand, and how long standing still in it
    this.flip = false;       // Dreamy Clouds: gravity is upside down (set by the dream orbs)
    this.lowGrav = 1;        // Starlight Garden: gravity multiplier for the whole level (main.js sets it)
    this.reset(spawn.x, spawn.y);
  }

  reset(x, y) {
    this.x = x; this.y = y; this.px = x; this.py = y;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.coyote = 0;          // time left to still jump after leaving the ground
    this.buffer = 0;          // time left on a remembered Jump press
    this.bufferAge = 0;
    this.jumpHeldTime = 0;
    this.rising = false;      // in a jump that can still be cut short
    this.pendingCut = false;
    this.flaps = this.maxFlaps ?? tuning.flaps;   // wing flaps left in this jump
    this.flapTime = 0;        // time since the last flap (wings animation)
    this.hover = !!this.flying; this.draft = 0;   // sky flight: wait in the air for the first tap
    this.kickLock = 0;        // steering locked briefly after a wall-kick
    this.wallDir = 0; this.sliding = false; this.gliding = false;
    this.stomping = false; this.stompLand = 0;
    this.swimming = false; this.bubble = null; this.lastPop = 0;   // in water / riding a bubble
    this.dropThrough = 0;
    this.dead = false; this.deadTimer = 0;
    this.rescue = null;       // cloud ride back to safe ground (Rainbow Gates mode)
    this.safe = { x, y };     // last spot standing firmly on the ground
    this.bounceCount = 0;
    this.bounceLate = 0;      // a moment after a low bounce when Jump still makes it high
    this.rail = null;         // { r, s, dir, speed } while grinding a rainbow rail
    this.onMover = null;      // the moving platform being ridden
    this.cartAir = false;     // flying with the mine cart between cart rails
    this.railCool = 0;
    this.flip = false;
    this.lastJump = '';       // for the debug readout: normal / coyote / buffered / flap / wall-kick
  }

  get state() {
    if (this.dead) return 'poof';
    if (this.rescue) return 'fall';
    if (this.rail) return 'run';
    if (this.grounded) return Math.abs(this.vx) > 0.3 ? 'run' : 'idle';
    if (this.sliding) return 'slide';
    if (this.gliding) return 'glide';
    if (this.stomping) return 'fall';
    if (this.bubble) return 'idle';
    if (this.swimming) return this.vy > 0 ? 'jump' : 'glide';
    return this.vy > 0 ? 'jump' : 'fall';
  }

  // Rest the wings: all flaps back.
  refillWings(source) {
    if (this.flaps < this.maxFlaps) {
      this.flaps = this.maxFlaps;
      this.emit('refill', { source });
    }
  }

  kill(cause) {
    if (this.dead || this.rescue) return;
    if (this.safeMode && !this.flying) {   // (in the sky, a poof back to the last well is kinder than bouncing)
      // Hazards just bounce you back with a boing; pits send a cloud.
      if (cause === 'hazard' && this.bounceCount < 3) {
        this.bounceCount++;
        this.vy = 9; this.vx = -this.facing * 6;
        this.kickLock = 0.25; this.rising = false;
        this.emit('boing', { x: this.x, y: this.y });
        return;
      }
      this.rescue = { t: 0, fx: this.x, fy: this.y, tx: this.safe.x, ty: this.safe.y };
      this.vx = 0; this.vy = 0;
      this.emit('rescue', { x: this.x, y: this.y });
      return;
    }
    this.dead = true; this.deadTimer = tuning.respawnDelay;
    this.emit('poof', { x: this.x, y: this.y + this.h / 2 });
  }

  // input: { moveX, down, jumpHeld, jumpPressed }
  // With gravity flipped, the normal step runs in an upside-down copy of the
  // world (y measured down from the top) and the result is turned back.
  // Movers, rails, water, bouncy and crumbly clouds are left out of flipped
  // stretches of a level: they only work the right way up.
  step(dt, input) {
    if (this.flip && (this.dead || this.rescue)) this.flip = false;
    if (!this.flip) return this.stepUpright(dt, input);
    const real = this.world, H = real.h, h = this.h;
    if (this.mirrorOf !== real) { this.mirror = mirrorView(real); this.mirrorOf = real; }
    const rx = this.x, ry = this.y, safe = this.safe, movers = this.movers, rails = this.rails, emit = this.emit;
    this.world = this.mirror; this.movers = []; this.rails = []; this.onMover = null;
    this.y = H - (ry + h); this.vy = -this.vy;
    this.emit = (k, d) => emit(k, d && typeof d.y === 'number' ? { ...d, y: H - d.y } : d);
    try { this.stepUpright(dt, input); }
    finally {
      this.world = real; this.movers = movers; this.rails = rails; this.emit = emit;
      this.y = H - (this.y + h); this.vy = -this.vy;
      this.px = rx; this.py = ry; this.safe = safe;
      if (this.rescue) { this.rescue.fy = H - (this.rescue.fy + h); this.flip = false; }
    }
  }

  stepUpright(dt, input) {
    this.px = this.x; this.py = this.y;
    const d = derived();

    if (this.dead) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) {
        this.reset(this.checkpoint.x, this.checkpoint.y);
        this.px = this.x; this.py = this.y;
        this.emit('respawn', { x: this.x, y: this.y + this.h / 2 });
      }
      return;
    }

    if (this.rescue) {
      // Float on a cloud back to the last safe ledge (about 1 s, no control).
      const r = this.rescue;
      r.t += dt / 1.0;
      const k = Math.min(1, r.t), e = k * k * (3 - 2 * k);
      this.x = r.fx + (r.tx - r.fx) * e;
      this.y = r.fy + (r.ty - r.fy) * e + Math.sin(Math.PI * k) * 2.5;
      if (k >= 1) {
        this.rescue = null; this.x = r.tx; this.y = r.ty; this.vx = 0; this.vy = 0;
        this.refillWings('cloud');
        this.emit('rescued', { x: this.x, y: this.y });
      }
      return;
    }

    if (this.railCool > 0) this.railCool -= dt;
    this.flapTime += dt;
    if (this.flying && this.hover) {
      // Sky flight, after a start or a poof: float in place until the first tap
      this.vx = 0; this.vy = 0; this.y = this.py + Math.sin(this.flapTime * 3) * 0.004;
      if (!input.jumpPressed) return;
      this.hover = false;
    }
    // Ride a moving platform: move along with it
    if (this.bounceLate > 0) this.bounceLate -= dt;
    const ride = this.onMover;
    if (ride) {
      if (this.vy <= 0 && this.x + this.hw > ride.x0 && this.x - this.hw < ride.x1) { this.x += ride.dx; this.y = ride.top; }
      else this.onMover = null;
    }
    if (this.rail && this.grind(dt, input, d)) return;
    if (this.lastPop > 0) this.lastPop -= dt;
    // Riding a bubble (Bubble Lagoon): the bubble carries you; Jump hops off
    if (this.bubble) {
      this.vx = 0; this.vy = 0; this.grounded = false;
      if (!input.jumpPressed) return;
      this.bubble.pop = true; this.bubble = null; this.lastPop = 0.35;
      this.refillWings('bubble');
      this.vy = derived().jumpVelocity * 0.9; this.rising = true; this.jumpHeldTime = 0; this.pendingCut = false;
      this.emit('bubblePop', { x: this.x, y: this.y + 0.6 });
      return;
    }
    // Water: you swim. Every Jump press is a stroke up, as many as you like
    const wasSwimming = this.swimming;
    this.swimming = this.waterT > 0 && !this.flying;
    if (this.waterT > 0) this.waterT--;
    if (this.swimming && !wasSwimming) { this.emit('splash', { x: this.x, y: this.y + 0.6, speed: -this.vy }); this.vy *= 0.35; this.stomping = false; }
    if (!this.swimming && wasSwimming && this.vy > 2) {
      // leaping out at the surface: a strong kick, so you can reach the bank
      this.vy = Math.max(this.vy, derived().jumpVelocity * 0.85);
      this.emit('splash', { x: this.x, y: this.y, speed: 4 });
    }
    if (this.swimming && input.jumpPressed) {
      this.vy = Math.max(this.vy, 7.5); this.buffer = 0; this.rising = false; this.flapTime = 0;
      this.refillWings('water'); this.lastJump = 'swim';
      this.emit('swim', { x: this.x, y: this.y + 0.6 });
      input = { ...input, jumpPressed: false };
    }

    // ---- Timers ----
    if (input.jumpPressed) {
      this.buffer = toggles.buffer ? tuning.jumpBuffer : dt * 0.5;
      this.bufferAge = 0;
    } else if (this.buffer > 0) {
      this.buffer -= dt; this.bufferAge += dt;
    }
    if (this.grounded) this.coyote = toggles.coyote ? tuning.coyoteTime : 0;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (this.kickLock > 0) this.kickLock -= dt;
    if (this.dropThrough > 0) this.dropThrough -= dt;

    const moveX = this.kickLock > 0 ? 0 : input.moveX;
    if (moveX !== 0) this.facing = moveX;

    // ---- Jumps ----
    const canGroundJump = this.grounded || this.coyote > 0;
    this.wallDir = wallBeside(this.world, this);
    if (this.buffer > 0 && canGroundJump) {
      // Drop through a one-way platform: hold down + jump.
      if (input.down && this.grounded && this.onOneWay()) {
        this.dropThrough = 0.2; this.buffer = 0; this.grounded = false;
      } else {
        this.lastJump = !this.grounded ? 'coyote' : this.bufferAge > 0 ? 'buffered' : 'normal';
        // Jump pressed on a bouncy cloud: the big bounce, not a small hop
        const feet = this.grounded ? under(this.world, this) : [];
        if (feet.some(t => t[2] === BOUNCY)) {
          this.launch(d.bounceHighVelocity, 'bounce');
          this.emit('bounce', { x: this.x, y: this.y, tiles: feet.filter(t => t[2] === BOUNCY) });
          this.buffer = 0;
        } else this.doJump(d.jumpVelocity * (this.sandT > 0 ? (this.sandStill > 0.6 ? 0.6 : 0.82) : 1), 'jump');
      }
    } else if (this.buffer > 0 && (toggles.wallKick || this.canWallKick) && !this.flying && !this.grounded && this.wallDir !== 0) {
      this.lastJump = 'wall-kick';
      this.doJump(d.wallKickVelocity, 'wallkick');
      this.vx = -this.wallDir * tuning.runSpeed;
      this.facing = -this.wallDir;
      this.kickLock = tuning.wallKickPush / tuning.runSpeed;
    } else if (input.jumpPressed && this.bounceLate > 0) {
      // Jump pressed a moment after a cloud boing: still the big bounce
      this.vy = Math.max(this.vy, d.bounceHighVelocity); this.bounceLate = 0; this.buffer = 0;
    } else if (input.jumpPressed && !this.grounded && this.flying) {
      // Sky flight: every tap is a flap, as many as you like
      this.vy = d.flightFlapVelocity; this.rising = false; this.flapTime = 0;
      this.lastJump = 'flap';
      this.emit('flap', { x: this.x, y: this.y, left: -1 });
    } else if (input.jumpPressed && !this.grounded && (this.flaps > 0 || toggles.infiniteFlaps) &&
               !this.nearFloor() && this.vy < d.flapVelocity) {
      // Wings: a flap lifts you again. Close to the floor the buffered ground jump wins instead.
      if (!toggles.infiniteFlaps) this.flaps--;
      this.vy = d.flapVelocity; this.rising = false; this.buffer = 0; this.flapTime = 0;
      this.lastJump = 'flap';
      this.emit('flap', { x: this.x, y: this.y, left: this.flaps });
    }

    {
      // ---- Horizontal ----
      const air = this.grounded ? 1 : tuning.airControl;
      // (in a candy updraft the warm air holds you back, so you have time to rise)
      const target = this.flying ? tuning.flightSpeed : moveX * tuning.runSpeed * (this.draft > 0 && !this.grounded ? tuning.draftSlow : 1) * (this.swimming ? 0.6 : 1) * (this.sandT > 0 && this.grounded ? 0.5 : 1);
      const over = Math.abs(this.vx) > tuning.runSpeed + 0.01;
      let rate;
      if (over && (moveX === 0 || Math.sign(moveX) === Math.sign(this.vx))) {
        // Extra speed (rails, carts) carries, then bleeds off gently.
        rate = this.grounded ? d.runDecel * 0.5 : tuning.overspeedAirDrag;
      } else if (moveX !== 0 && (Math.sign(moveX) === Math.sign(this.vx) || this.vx === 0)) {
        rate = d.runAccel * air;
      } else {
        rate = (moveX !== 0 ? d.runAccel + d.runDecel : d.runDecel) * air;
      }
      // Wind current: it moves the speed you settle at, so you drift with it and run slower against it
      let wind = 0;
      if (this.windT > 0 && !this.flying) { this.windT--; wind = this.windV; } else this.windV = 0;
      // Sand slide: the sand carries you along fast (jump off the end for a long leap)
      if (this.slideT > 0) { this.slideT--; if (this.grounded) { wind += this.slideDir * 7; rate = Math.max(rate, d.runAccel); this.slideAir = true; } }
      else if (this.grounded) this.slideAir = false;
      if (this.slideAir && !this.grounded && over) rate = Math.min(rate, 1.5);   // a leap off a slide keeps its speed
      // Sinking sand: slow going, and standing still makes you sink (weaker jumps)
      if (this.sandT > 0) { this.sandT--; this.sandStill = this.grounded && Math.abs(this.vx) < 1 ? this.sandStill + dt : Math.max(0, this.sandStill - dt * 2); } else this.sandStill = 0;
      // Slippery ice: speeding up and slowing down both take much longer
      if (this.iceT > 0) { this.iceT--; if (this.grounded) rate *= moveX !== 0 && Math.sign(moveX) === Math.sign(this.vx) ? 0.3 : 0.12; }
      this.vx = approach(this.vx, target + wind, (wind && moveX === 0 ? Math.max(rate, d.runAccel * 0.6 * air) : rate) * dt);
      if (this.cartAir) this.vx = tuning.cartSpeed;   // a jumping mine cart keeps rolling forward

      // ---- Variable jump height ----
      if (this.rising) {
        this.jumpHeldTime += dt;
        if (!input.jumpHeld) this.pendingCut = true;
        if (this.pendingCut && this.jumpHeldTime >= tuning.minJumpHold) {
          if (this.vy > 0) this.vy *= tuning.jumpCut;
          this.rising = false; this.pendingCut = false;
        }
        if (this.vy <= 0) this.rising = false;
      }

      // ---- Gravity ----
      let g = d.gravity;
      if (this.vy <= 0) g *= tuning.fallGravity;
      if (input.jumpHeld && Math.abs(this.vy) < tuning.apexThreshold) g = d.gravity * tuning.apexHang;
      if (this.flying && !this.grounded) g = d.flightGravity;
      if (this.swimming) g = d.gravity * 0.22;
      if (!this.flying && !this.swimming) g *= this.lowGrav;   // (Starlight Garden: floaty jumps)
      this.vy -= g * dt;
      if (this.swimming && this.vy > 0) this.vy *= Math.max(0, 1 - dt * 1.0);   // water slows a stroke
      if (this.swimming && input.jumpHeld) this.vy += g * dt * 0.85;            // holding Jump: you float
      // Candy updraft: no gravity, ease toward a rising speed (faster while Jump is held)
      if (this.draft > 0 && !this.grounded && !this.flying) {
        this.draft--;
        this.vy += g * dt;
        const want = input.jumpHeld ? tuning.draftLift : tuning.draftDrift;
        this.vy += (want - this.vy) * Math.min(1, dt * 5);
        this.rising = false;
      } else this.draft = 0;

      // ---- Fall caps: wall slide, glide ----
      let maxFall = this.flying ? tuning.flightMaxFall : tuning.maxFallSpeed * (this.lowGrav < 1 ? 0.7 : 1);
      this.sliding = (toggles.wallKick || this.canWallKick) && !this.flying && !this.grounded && this.vy < 0 &&
                     this.wallDir !== 0 && moveX === this.wallDir;
      if (this.sliding) maxFall = tuning.maxFallSpeed * tuning.wallSlide;
      this.gliding = (toggles.glide || this.canGlide) && !this.flying && !this.grounded && this.vy < 0 && input.jumpHeld && !this.sliding;
      if (this.gliding) maxFall = Math.min(maxFall, tuning.glideFallSpeed);
      // Horn stomp: slam straight down, fast
      if (input.stompPressed && this.canStomp && !this.grounded && !this.flying && !this.rail && !this.stomping) {
        this.stomping = true; this.rising = false; this.vy = Math.min(this.vy, -6); this.vx = 0;
        this.emit('stompStart', { x: this.x, y: this.y });
      }
      if (this.stomping) { this.gliding = false; this.sliding = false; this.vy -= 40 * dt; maxFall = 24; this.vx = 0; }
      if (this.swimming) { this.gliding = false; this.sliding = false; maxFall = this.stomping ? 8 : 2.6; }
      if (this.vy < -maxFall) this.vy = -maxFall;
    }

    // ---- Move ----
    const wasGrounded = this.grounded;
    const preY = this.y;
    const fallSpeed = -this.vy;
    const res = moveBody(this.world, this, dt, {
      corner: toggles.cornerCorrection ? tuning.cornerCorrection : 0,
      ledge: toggles.ledgeAssist ? tuning.ledgeAssist : 0,
      dropThrough: this.dropThrough > 0,
    });
    if (res.corrected) this.emit('corner', {});
    if (res.ledge) this.emit('ledge', {});
    if (res.headBump) this.rising = false;
    // Sky flight: the top of the level is a soft ceiling
    if (this.flying && this.y + this.h > this.world.h - 1) { this.y = this.world.h - 1 - this.h; this.vy = Math.min(0, this.vy); }

    this.grounded = res.landed || (this.vy <= 0 && supported(this.world, this, this.dropThrough > 0));
    // Moving platforms work like clouds: land on them from above
    if (this.vy <= 0) {
      for (const mv of this.movers) {
        if (this.x + this.hw > mv.x0 + 0.05 && this.x - this.hw < mv.x1 - 0.05 && preY >= mv.top - Math.max(0, mv.dy) - 0.08 && this.y <= mv.top + 0.05 && this.dropThrough <= 0) {
          this.y = mv.top; this.vy = 0; this.grounded = true; this.onMover = mv;
          break;
        }
      }
    }
    if (!this.grounded) this.onMover = null;
    if (this.grounded) this.cartAir = false;
    // Cracked crystal breaks when Sparklemane bumps into it in the air
    // (flying into a wall, or landing on it from a jump).
    if (!wasGrounded) {
      const e = 0.08;
      const hits = this.world.tilesIn(this.x - this.hw - e, this.y - e, this.x + this.hw + e, this.y + this.h + e, CRYSTAL);
      if (hits.length) this.emit('breakCrystal', { tiles: hits });
    }
    if (this.stompLand > 0) this.stompLand--;
    if (this.grounded && this.stomping) {
      this.stomping = false; this.stompLand = 2;
      this.emit('stomp', { x: this.x, y: this.y });
    }
    if (this.grounded) {
      if (this.firmGround()) { this.safe = { x: this.x, y: this.y }; this.bounceCount = 0; }
      this.refillWings('ground');
      if (!wasGrounded) this.emit('land', { speed: fallSpeed, x: this.x, y: this.y });
      const feet = under(this.world, this);
      const crumble = feet.filter(t => t[2] === CRUMBLE);
      if (crumble.length) this.emit('crumble', { tiles: crumble });
      if (this.vy <= 0 && feet.some(t => t[2] === BOUNCY) && !feet.some(t => isSolid(t[2]))) {
        // (also when walking onto a cloud, not only when landing on it)
        // Bouncy cloud: boing! Hold Jump for an extra-high bounce.
        const v = this.flying ? d.flightFlapVelocity * 1.5   // (in the sky a cloud just bumps you back up)
          : input.jumpHeld ? d.bounceHighVelocity : d.bounceVelocity;
        this.launch(v, 'bounce');
        if (!input.jumpHeld && !this.flying) this.bounceLate = 0.15;
        this.emit('bounce', { x: this.x, y: this.y, tiles: feet.filter(t => t[2] === BOUNCY) });
      }
    }

    if (!this.grounded) this.catchRail();

    // ---- Hazards & pits ----
    const m = 0.15; // forgiving hazard box
    if (this.world.boxHas(this.x - this.hw + m, this.y + m, this.x + this.hw - m, this.y + this.h - m, HAZARD)) this.kill('hazard');
    else if (this.y < (this.safeMode ? 0.5 : -3)) this.kill('pit');
  }

  doJump(v, kind) {
    this.vy = this.lowGrav < 1 ? v * 0.85 : v;   // (low gravity: a softer push still goes higher)
    this.grounded = false; this.coyote = 0; this.buffer = 0;
    this.rising = true; this.pendingCut = false; this.jumpHeldTime = 0;
    this.emit(kind, { x: this.x, y: this.y, how: this.lastJump });
  }

  // Land on a rainbow rail: the hooves crossed its top line this step.
  catchRail() {
    if (this.vy > 0 || this.railCool > 0) return;
    for (const r of this.rails) {
      // (a jump that reaches the rail just as it starts or ends still counts)
      const now = railY(r, this.x), before = railY(r, Math.min(r.x1, Math.max(r.x0, this.px)));
      if (now === null || before === null) continue;
      if (this.py >= before - 0.05 && this.y <= now + 0.05) {
        const dir = r.cart ? 1 : Math.abs(this.vx) > 0.5 ? Math.sign(this.vx) : this.facing;
        this.rail = { r, s: railS(r, this.x), dir, speed: r.cart ? tuning.cartSpeed : Math.max(Math.abs(this.vx), tuning.railSpeed) };
        this.y = now; this.vy = 0; this.facing = dir; this.rising = false;
        this.refillWings('rail');
        this.safe = { x: this.x, y: this.y + 0.3 };   // Rainbow Gates mode: the rescue cloud brings you back here
        this.emit('railOn', { x: this.x, y: this.y });
        return;
      }
    }
  }

  // Slide along the rail. Returns true when the normal step should be skipped.
  grind(dt, input, d) {
    const g = this.rail, r = g.r;
    const leave = (jump) => {
      this.rail = null; this.railCool = 0.25;
      this.emit('railOff', { x: this.x, y: this.y });
      // Jumping off: the normal step below does it, as a coyote jump.
      this.cartAir = !!r.cart && jump;
      this.coyote = jump ? tuning.coyoteTime : 0;
    };
    if (input.jumpPressed) {
      if (input.down) { leave(false); this.vy = -2; return false; }   // ↓ + Jump: drop off
      leave(true); return false;
    }
    // Downhill speeds up, uphill slows a little.
    const here = railAt(r, g.s);
    if (r.cart) g.speed = tuning.cartSpeed;   // the mine cart rolls at a steady speed (it runs to the beat of the track)
    else g.speed = Math.min(tuning.railSpeed * 1.4, Math.max(tuning.railSpeed * 0.8, g.speed - here.dy * g.dir * 14 * dt));
    g.s += g.dir * g.speed * dt;
    const p = railAt(r, g.s);
    this.x = p.x; this.y = p.y;
    this.vx = p.dx * g.dir * g.speed; this.vy = p.dy * g.dir * g.speed;
    this.grounded = false; this.coyote = tuning.coyoteTime;
    if (g.s <= 0 || g.s >= r.len) leave(false);       // fly off the end with the speed you have
    return true;
  }

  launch(v, source) {          // springs, cannons
    this.vy = v;
    this.grounded = false; this.coyote = 0; this.rising = false;
    this.refillWings(source);
  }

  onOneWay() {
    if (this.onMover) return true;    // moving platforms can be dropped through too
    const ty = Math.round(this.y) - 1;
    const x0 = Math.floor(this.x - this.hw), x1 = Math.floor(this.x + this.hw);
    let one = false;
    for (let tx = x0; tx <= x1; tx++) {
      const k = this.world.get(tx, ty);
      if (isSolid(k)) return false;
      if (isPlatform(k)) one = true;
    }
    return one;
  }

  // Both feet on solid ground and no hazard close by: a good spot to come back to.
  firmGround() {
    const ty = Math.round(this.y) - 1;
    for (let tx = Math.floor(this.x - 1.2); tx <= Math.floor(this.x + 1.2); tx++) {
      const k = this.world.get(tx, ty);
      if (k !== SOLID && k !== ONEWAY && k !== BOUNCY) return false;   // crumbling clouds are not safe spots
      if (this.world.get(tx, ty + 1) === HAZARD) return false;
    }
    return true;
  }

  nearFloor() {
    if (this.vy > 0) return false;
    // (close enough that a remembered Jump press lands as a real jump)
    const f = this.world.floorBelow(this.x, this.y);
    return f !== null && this.y - f < Math.max(0.6, -this.vy * tuning.jumpBuffer);
  }
}
