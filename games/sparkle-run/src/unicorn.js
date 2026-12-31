// Sparklemane the unicorn. A rig built from primitives with toon
// shading. The group's origin is at the feet, facing +x.
//
// GLB swap slot (handover §3): drop a model at assets/models/unicorn.glb with
// animation clips named run, jump, fall, flap, idle, cheer and it replaces the
// primitive rig automatically. Scale it so the unicorn is about 1.5 units long,
// feet at y = 0, facing +x. Then add the file to FILES in sw.js.

import * as THREE from '../lib/three.module.min.js';

export const RAINBOW = ['#ff5c8a', '#ff9f43', '#ffd93d', '#6bdc6b', '#4fc3f7', '#9b7bff', '#e07bff'];
const GREY = new THREE.Color('#c9c3d1');

export function toonGradient() {
  const data = new Uint8Array([90, 160, 215, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export class Unicorn {
  // look (World 20 herd): { coat, mane } colours for a friend unicorn
  constructor(gradient, look = null) {
    this.look = look;
    this.root = new THREE.Group();     // positioned by main.js
    this.body = new THREE.Group();     // squash/stretch + turning
    this.root.add(this.body);
    const toon = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...extra });
    const white = toon(look ? look.coat : '#fff7fc'), hoof = toon('#f6a6c8'), gold = toon('#ffd36b', { emissive: '#7a4a00', emissiveIntensity: 0.4, roughness: 0.3, metalness: 0.3 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.62, 6, 12), white);
    torso.rotation.z = Math.PI / 2; torso.position.set(0, 0.78, 0);
    this.body.add(torso);

    // Legs (pivot at the hip so they can swing)
    this.legs = [];
    for (const [lx, lz] of [[0.36, 0.17], [0.36, -0.17], [-0.36, 0.17], [-0.36, -0.17]]) {
      const pivot = new THREE.Group(); pivot.position.set(lx, 0.62, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 8), white);
      leg.position.y = -0.27; pivot.add(leg);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.1, 8), hoof);
      h.position.y = -0.55; pivot.add(h);
      this.body.add(pivot); this.legs.push(pivot);
    }

    // Neck + head
    this.neck = new THREE.Group(); this.neck.position.set(0.48, 0.95, 0);
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 4, 10), white);
    neck.rotation.z = -0.55; neck.position.set(0.07, 0.15, 0);
    this.neck.add(neck);
    this.head = new THREE.Group(); this.head.position.set(0.26, 0.34, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), white);
    skull.scale.set(1.15, 1, 0.95); this.head.add(skull);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), toon('#ffe9f4'));
    snout.position.set(0.22, -0.08, 0); snout.scale.set(1.2, 0.9, 0.9); this.head.add(snout);
    for (const z of [0.2, -0.2]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: '#2b1d3a' }));
      eye.position.set(0.1, 0.05, z); this.head.add(eye);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), white);
      ear.position.set(-0.08, 0.25, z * 0.55); ear.rotation.z = 0.25; this.head.add(ear);
    }
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff9cc4' }));
    blush.position.set(0.18, -0.06, 0.2); this.head.add(blush);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 10), gold);
    horn.position.set(0.1, 0.36, 0); horn.rotation.z = -0.45; this.head.add(horn);
    this.horn = horn;
    // Horn shine (World 5 on): a soft glow around the horn, switched on by main.js
    this.hornGlow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.hornGlow.position.set(0.19, 0.53, 0); this.head.add(this.hornGlow);
    this.neck.add(this.head);
    this.body.add(this.neck);

    // Wings: feathers fanned from a shoulder pivot. Folded on the ground,
    // open in the air, a quick beat on every flap.
    this.wings = [];
    const feather = new THREE.SphereGeometry(1, 12, 8);
    this.featherMats = ['#ffffff', '#ffe3f1', '#e8dcff', '#d7f1ff', '#fff2c9'].map(c => toon(c, { roughness: 0.6 }));
    for (const side of [1, -1]) {
      const pivot = new THREE.Group(); pivot.position.set(0.02, 1.02, 0.2 * side);
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(feather, this.featherMats[i]);
        const len = 0.42 - i * 0.04;
        f.scale.set(0.09, len, 0.03);
        const a = 0.15 + i * 0.28;                       // fan backwards
        f.position.set(-Math.sin(a) * len * 0.9, Math.cos(a) * len * 0.9, 0);
        f.rotation.z = a;
        pivot.add(f);
      }
      pivot.userData.side = side;
      this.body.add(pivot); this.wings.push(pivot);
    }
    this.wingOpen = 0; this.wingBeat = 0;

    // Mane and tail: rainbow segments that wave procedurally.
    // Full rainbow = wings rested, soft grey = all flaps used.
    this.maneMats = RAINBOW.map(c => toon(c));
    this.mane = []; this.tail = [];
    const seg = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(seg, this.maneMats[i]);
      const t = i / 5;
      m.userData.base = new THREE.Vector3(0.42 + 0.25 * (1 - t) - 0.05, 0.95 + 0.55 * (1 - t), 0);
      m.scale.setScalar(0.11 - t * 0.02);
      this.body.add(m); this.mane.push(m);
    }
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(seg, this.maneMats[i]);
      m.scale.setScalar(0.12 - i * 0.008);
      this.body.add(m); this.tail.push(m);
    }

    this.time = 0; this.runPhase = 0;
    this.turn = 0;            // 0 = facing right, 1 = facing left
    this.squash = 1; this.squashV = 0;
    this.charged = 1;         // 1 = rainbow, 0 = grey
    this.flash = 0;
    this.mixer = null; this.actions = null;
  }

  // Try to load the artist's model. Silently keeps the primitive rig if missing.
  async tryLoadGLB(url = 'assets/models/unicorn.glb') {
    try {
      const { GLTFLoader } = await import('../lib/three.module.min.js');
      const gltf = await new GLTFLoader().loadAsync(url);
      this.body.visible = false;
      const model = gltf.scene;
      this.root.add(model); this.model = model;
      this.mixer = new THREE.AnimationMixer(model);
      this.actions = {};
      for (const clip of gltf.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
      this.current = null;
    } catch (e) { /* no model yet: primitive rig stays */ }
  }

  landed(speed) { this.squashV -= Math.min(6, speed * 0.45); }
  jumped() { this.squash = 0.8; this.squashV = 4; }
  refilled() { this.flash = 1; }

  // p: player, alpha-interpolated pos is set by main.js. dt in seconds.
  update(dt, p) {
    this.time += dt;
    const state = p.state;
    const t = this.time;

    // Turn smoothly; the head swings past the camera, which reads as a turn.
    const want = p.facing > 0 ? 0 : 1;
    this.turn += (want - this.turn) * Math.min(1, dt * 14);
    this.root.rotation.y = -this.turn * Math.PI;

    // Squash & stretch spring
    this.squashV += (1 - this.squash) * 180 * dt;
    this.squashV *= Math.exp(-14 * dt);
    this.squash += this.squashV * dt;
    let sx = 1 / Math.sqrt(Math.max(0.5, this.squash)), sy = this.squash;
    if (state === 'jump') { sy *= 1.06; sx *= 0.96; }
    this.body.scale.set(sx, sy, 1);

    // Body tilt
    let tilt = 0;
    if (state === 'jump') tilt = 0.18;
    else if (state === 'fall') tilt = -0.15;
    if (p.flying && !p.grounded) tilt = Math.max(-0.35, Math.min(0.3, p.vy * 0.05));
    else if (state === 'glide') tilt = -0.05;
    this.body.rotation.z += (tilt - this.body.rotation.z) * Math.min(1, dt * 12);

    // Legs
    const speed = Math.abs(p.vx);
    if (state === 'run') this.runPhase += dt * (6 + speed * 2.2);
    const legSwing = state === 'run' ? 0.75 : 0;
    this.legs.forEach((leg, i) => {
      let a;
      if (state === 'run') a = Math.sin(this.runPhase + (i === 0 || i === 3 ? 0 : Math.PI)) * legSwing;
      else if (state === 'jump') a = i < 2 ? -0.9 : 0.9;      // tucked
      else if (state === 'fall' || state === 'glide') a = i < 2 ? -0.35 : 0.5;
      else if (state === 'slide') a = 0.5;
      else a = 0;
      leg.rotation.z += (a - leg.rotation.z) * Math.min(1, dt * 18);
    });
    const bob = state === 'run' ? Math.abs(Math.sin(this.runPhase)) * 0.06
      : state === 'idle' ? Math.sin(t * 2.4) * 0.015 : 0;
    this.body.position.y = bob;
    this.neck.rotation.z = state === 'idle' ? Math.sin(t * 1.3) * 0.05 : state === 'run' ? -0.12 : 0;

    // Wings: folded on the ground, open in the air, a beat after each flap
    const air = !p.grounded && !p.rail && !p.dead;
    this.wingOpen += ((air ? 1 : 0) - this.wingOpen) * Math.min(1, dt * (air ? 10 : 6));
    const beat = p.flapTime < 0.3 ? Math.sin(p.flapTime / 0.3 * Math.PI) : 0;        // 0 → 1 → 0 downstroke
    const idleFlap = air ? Math.sin(t * (p.flying ? 9 : 5)) * (p.flying ? 0.35 : 0.15) : 0;
    this.wings.forEach(w => {
      const side = w.userData.side;
      // rotation.x: 0 = wing straight up, larger = swept out and down
      const open = 0.35 + beat * 1.9 + idleFlap;
      w.rotation.x = side * (this.wingOpen * open + (1 - this.wingOpen) * 1.35);
      w.rotation.z = (1 - this.wingOpen) * 1.25;          // folded back along the body
      w.scale.setScalar(0.85 + this.wingOpen * 0.25);
    });

    // Mane colour: rainbow while flaps are left, grey when all are used, flash on refill.
    const ready = p.flaps > 0 || p.flying || p.grounded;
    this.charged += ((ready ? 1 : 0) - this.charged) * Math.min(1, dt * (ready ? 12 : 8));
    this.flash = Math.max(0, this.flash - dt * 3);
    this.maneMats.forEach((m, i) => {
      if (this.look) m.color.set(this.look.mane[i % this.look.mane.length]);
      else m.color.set(RAINBOW[i]).lerp(GREY, 1 - this.charged);
      m.emissive.setScalar(this.flash * 0.6);
    });

    // Mane wave
    const wind = Math.min(1, speed / 7) + (p.vy < -2 ? 0.4 : 0);
    this.mane.forEach((m, i) => {
      const b = m.userData.base;
      m.position.set(b.x - wind * 0.06 * i, b.y + Math.sin(t * 9 - i * 0.8) * 0.03 * (1 + wind), Math.sin(t * 7 - i) * 0.03);
    });
    // Tail: a chain trailing back, lifted by speed and falls.
    let x = -0.62, y = 0.92;
    const lift = state === 'fall' ? 0.5 : state === 'jump' ? -0.3 : 0;
    this.tail.forEach((m, i) => {
      const ang = -2.4 + wind * 0.9 + lift * 0.5 + Math.sin(t * 7 - i * 0.7) * (0.18 + wind * 0.15);
      x += Math.cos(ang) * 0.11; y += Math.sin(ang) * 0.11 + (i === 0 ? 0.04 : 0);
      m.position.set(x, y, Math.sin(t * 5 - i) * 0.03);
    });

    // GLB model animation
    if (this.mixer) {
      const clip = { run: 'run', idle: 'idle', jump: p.flapTime < 0.3 ? 'flap' : 'jump', fall: 'fall', glide: 'fall', slide: 'fall' }[state] || 'idle';
      const a = this.actions[clip];
      if (a && this.current !== a) {
        if (this.current) this.current.fadeOut(0.12);
        a.reset().fadeIn(0.12).play(); this.current = a;
      }
      this.mixer.update(dt);
    }
  }
}
