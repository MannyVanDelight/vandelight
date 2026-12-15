// Follow camera (handover §10): low-FOV perspective far back so play reads as
// 2D while depth layers parallax. Look-ahead, vertical dead-zone, dash push-in,
// landing bob, clamped to level bounds.

import * as THREE from '../lib/three.module.min.js';

const FOV = 30;
const VIEW_HEIGHT = 11.5;     // tiles visible top to bottom at the play plane
const TILT = 1.6;            // camera sits a little above its target to show tile tops

export class FollowCam {
  constructor(level) {
    this.cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.5, 900);
    this.baseDist = VIEW_HEIGHT / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    this.dist = this.baseDist;
    this.w = level.size[0]; this.h = level.size[1];
    this.x = 0; this.y = 0; this.look = 0;
    this.bob = 0; this.bobV = 0;
    this.push = 0;
    this.shake = 0;
    this.reducedMotion = false;
  }

  // Sky levels and boss arenas show more of the sky (taller view)
  setView(tiles) { this.baseDist = tiles / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))); this.dist = this.baseDist; }

  snap(p) { this.x = p.x; this.y = p.y + 1.3; this.look = 0; this.apply(); }

  setAspect(a) { this.cam.aspect = a; this.cam.updateProjectionMatrix(); }

  landBob(speed) { if (speed > 6 && !this.reducedMotion) this.bobV -= Math.min(3, speed * 0.15); }

  update(dt, p, x, y) {
    // Horizontal look-ahead in the direction of travel
    const want = p.facing * 2.2 + p.vx * 0.12;
    this.look += (want - this.look) * Math.min(1, dt * 2.5);
    const tx = x + this.look;
    this.x += (tx - this.x) * Math.min(1, dt * 6);

    // Vertical: follow the ground level when standing; only chase when the
    // unicorn leaves a dead-zone while airborne (so jumps don't bounce the view)
    const target = y + 1.3;   // keeps the unicorn above the thumb controls
    const dz = 2.2;
    let ty = this.y;
    if (p.grounded || p.dead) ty = target;
    else if (target > this.y + dz) ty = target - dz;
    else if (target < this.y - dz * 0.6) ty = target + dz * 0.6;
    const rate = p.vy < -10 ? 9 : p.grounded ? 4 : 5;
    this.y += (ty - this.y) * Math.min(1, dt * rate);

    // Dash push-in (+5%)
    const pushWant = 0;   // (the dash push-in; the dash became wings)
    this.push += (pushWant - this.push) * Math.min(1, dt * (pushWant ? 14 : 4));
    this.dist = this.baseDist * (1 - 0.05 * this.push);

    // Landing bob spring
    this.bobV += -this.bob * 220 * dt; this.bobV *= Math.exp(-12 * dt); this.bob += this.bobV * dt;

    this.apply();
  }

  apply() {
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.dist;
    const halfW = halfH * this.cam.aspect;
    const cx = THREE.MathUtils.clamp(this.x, halfW, Math.max(halfW, this.w - halfW));
    const cy = THREE.MathUtils.clamp(this.y, halfH - 0.5, Math.max(halfH, this.h - halfH + 1));
    this.cam.position.set(cx, cy + TILT + this.bob * 0.3, this.dist);
    this.cam.lookAt(cx, cy + this.bob * 0.3, 0);
  }
}
