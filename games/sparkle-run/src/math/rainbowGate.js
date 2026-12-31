// Rainbow Gate (handover §7). In Rainbow Gates mode a glowing arch blocks the
// path with a times-table question, and three answer bubbles float before it.
// Jump into the right bubble: rainbow burst, gate opens, wings rest, gems.
// Wrong bubble: soft pop, a gentle push back, a hint appears, bubbles shuffle.
// The child always finishes the gate. In Adventure mode the arch stays open.

import * as THREE from '../../lib/three.module.min.js';
import { drawSign, drawBubbleLabel, SIGN_W, SIGN_H } from './hints.js';
import { RAINBOW } from '../unicorn.js';
import { shuffle } from './mathEngine.js';

const SIGN_SIZE = 4.6;           // tiles
const BUBBLE_R = 0.55;
const BUBBLE_DX = [-8.4, -6.5, -4.6];
const BUBBLE_DY = 2.55;          // a normal hop reaches it; walking underneath doesn't
const BARRIER = SIGN_SIZE / 2 + 0.05;
const BUBBLE_TINT = ['#ff8fc4', '#b993ff', '#6fd0ff'];
export const QUESTIONS_PER_GATE = 3;   // each gate asks this many questions before it opens

export class RainbowGate {
  constructor(e, scene) {
    this.x = e.x + 0.5; this.y = e.y;
    this.group = new THREE.Group();
    this.group.position.set(this.x, this.y, 0);
    scene.add(this.group);

    // Arch: six rainbow bands
    this.arch = new THREE.Group();
    RAINBOW.slice(0, 6).forEach((c, i) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(SIGN_SIZE / 2 + 0.9 - i * 0.16, 0.09, 8, 40, Math.PI),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4 }));
      this.arch.add(m);
    });
    this.arch.position.set(0, 0.2, -1.1);
    this.group.add(this.arch);

    // Sign / door
    this.signCanvas = document.createElement('canvas');
    this.signCanvas.width = SIGN_W; this.signCanvas.height = SIGN_H;
    this.signTex = new THREE.CanvasTexture(this.signCanvas);
    this.signTex.colorSpace = THREE.SRGBColorSpace;
    this.signTex.anisotropy = 4;
    this.sign = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_SIZE, SIGN_SIZE),
      new THREE.MeshBasicMaterial({ map: this.signTex, transparent: true }));
    this.sign.position.set(0, SIGN_SIZE / 2 + 0.25, -0.6);
    this.group.add(this.sign);

    // Answer bubbles
    this.bubbles = BUBBLE_DX.map((dx, i) => {
      const g = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(BUBBLE_R, 24, 16),
        new THREE.MeshStandardMaterial({ color: BUBBLE_TINT[i], emissive: BUBBLE_TINT[i], emissiveIntensity: 0.35, transparent: true, opacity: 0.7, roughness: 0.15, depthWrite: false }));
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      shine.position.set(-0.22, 0.24, 0.42);
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
      label.scale.setScalar(1.25); label.renderOrder = 5;
      g.add(ball, shine, label);
      this.group.add(g);
      return { g, c, tex, value: 0, alive: true, dx, phase: i * 2.1, pop: 0 };
    });

    this.state = 'idle';
  }

  reset(mathMode) {
    this.mathMode = mathMode;
    this.q = null; this.misses = 0; this.t0 = 0; this.reshuffle = 0; this.openT = 0; this.done = 0; this.nextT = 0;
    this.state = mathMode ? 'closed' : 'open';
    this.sign.visible = mathMode;
    this.sign.material.opacity = 1;
    this.sign.position.y = SIGN_SIZE / 2 + 0.25;
    this.arch.scale.setScalar(1);
    for (const b of this.bubbles) { b.g.visible = false; b.alive = false; }
    if (mathMode) drawSign(this.signCanvas, { a: '?', b: '?' }, 0, false, this.prog()), (this.signTex.needsUpdate = true);
  }

  prog() { return { n: QUESTIONS_PER_GATE, done: this.done }; }

  ask(engine, now = 0) {
    this.q = engine.next({ mix: this.finale });
    this.misses = 0; this.t0 = this.done ? now : 0;
    this.layoutBubbles(this.q.options);
    drawSign(this.signCanvas, this.q, 0, false, this.prog()); this.signTex.needsUpdate = true;
  }

  layoutBubbles(values) {
    values.forEach((v, i) => {
      const b = this.bubbles[i];
      b.value = v; b.alive = true; b.g.visible = true; b.pop = 0;
      b.g.scale.setScalar(0.01);
      drawBubbleLabel(b.c, v); b.tex.needsUpdate = true;
    });
  }

  // Fixed-step logic. ctx: { engine, emit, now }
  step(dt, p, ctx) {
    if (this.state === 'open' || this.state === 'opening') {
      if (this.state === 'opening') { this.openT += dt; if (this.openT > 1.2) this.state = 'open'; }
      return;
    }
    const dist = this.x - p.x;
    if (!this.q && dist < 16 && dist > -2) this.ask(ctx.engine);
    if (!this.q) return;
    if (!this.t0 && dist < 11) this.t0 = ctx.now;

    // The closed gate is a wall.
    const wall = this.x - BARRIER;
    if (p.x + p.hw > wall && p.x < this.x + BARRIER) {
      p.x = wall - p.hw;
      if (p.vx > 0) p.vx = 0;
    }

    if (this.nextT > 0) {   // a short pause after a right answer, then the next question
      this.nextT -= dt;
      if (this.nextT <= 0) this.ask(ctx.engine, ctx.now);
      return;
    }
    if (this.reshuffle > 0) {
      this.reshuffle -= dt;
      if (this.reshuffle <= 0) this.layoutBubbles(shuffle(this.q.options));
      return;
    }

    for (const b of this.bubbles) {
      if (!b.alive || b.g.scale.x < 0.6) continue;
      const bx = this.x + b.dx, by = this.y + BUBBLE_DY;
      const cx = Math.max(p.x - p.hw, Math.min(bx, p.x + p.hw));
      const cy = Math.max(p.y, Math.min(by, p.y + p.h));
      if ((cx - bx) ** 2 + (cy - by) ** 2 > (BUBBLE_R * 0.95) ** 2) continue;

      if (b.value === this.q.answer) {
        const ms = ctx.now - (this.t0 || ctx.now);
        ctx.engine.record(this.q.k, this.misses === 0, ms);
        this.done++;
        const last = this.done >= QUESTIONS_PER_GATE;
        if (last) { this.state = 'opening'; this.openT = 0; } else this.nextT = 1.0;
        for (const o of this.bubbles) { if (o !== b && o.alive) { o.alive = false; o.pop = 1; } }
        b.alive = false; b.pop = 1;
        drawSign(this.signCanvas, this.q, 0, true, this.prog()); this.signTex.needsUpdate = true;
        p.refillWings('gate');
        p.vy = Math.max(p.vy, 6);
        if (!last) p.vx = Math.min(p.vx, -3);   // drift back a little, ready for the next one
        ctx.emit('gateRight', { x: bx, y: by, gems: last ? (this.misses === 0 ? 5 : 3) : (this.misses === 0 ? 2 : 1), gx: this.x, gy: this.y + SIGN_SIZE / 2 });
      } else {
        this.misses++;
        b.alive = false; b.pop = 1;
        // Gentle push back toward the start, never a fall
        p.vx = -6; p.vy = Math.max(p.vy, 4);
        drawSign(this.signCanvas, this.q, Math.min(2, this.misses), false, this.prog()); this.signTex.needsUpdate = true;
        this.reshuffle = 0.8;
        ctx.emit('gateWrong', { x: bx, y: by });
      }
      break;
    }
  }

  animate(dt, time) {
    for (const b of this.bubbles) {
      if (b.pop > 0) {
        b.pop = Math.max(0, b.pop - dt * 5);
        b.g.scale.setScalar(1 + (1 - b.pop) * 0.6);
        b.g.children[0].material.opacity = 0.7 * b.pop;
        if (b.pop === 0) b.g.visible = false;
        continue;
      }
      if (!b.alive) continue;
      const s = b.g.scale.x + (1 - b.g.scale.x) * Math.min(1, dt * 10);
      b.g.scale.setScalar(s);
      b.g.children[0].material.opacity = 0.7;
      b.g.position.set(b.dx, BUBBLE_DY + Math.sin(time * 2.2 + b.phase) * 0.12, 0);
    }
    if (this.state === 'opening' || this.state === 'open') {
      const k = Math.min(1, this.openT / 1.0);
      if (this.mathMode) {
        this.sign.position.y = SIGN_SIZE / 2 + 0.25 + k * k * 6;
        this.sign.material.opacity = 1 - k;
        this.sign.visible = k < 1;
      }
      this.arch.scale.setScalar(1 + Math.sin(Math.min(1, this.openT * 2) * Math.PI) * 0.08);
    }
    this.arch.children.forEach((m, i) => {
      m.material.emissiveIntensity = 0.3 + 0.15 * Math.sin(time * 3 - i * 0.6);
    });
  }
}
