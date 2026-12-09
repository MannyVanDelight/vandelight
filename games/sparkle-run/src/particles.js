// Pooled particles in a single InstancedMesh (one draw call).

import * as THREE from '../lib/three.module.min.js';

export class Particles {
  constructor(scene, max = 400) {
    this.max = max;
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), max);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = [];
    for (let i = 0; i < max; i++) this.p.push({ life: 0 });
    this.next = 0;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.c = new THREE.Color();
    for (let i = 0; i < max; i++) { this.mesh.setColorAt(i, this.c.set('#fff')); }
    this.hideAll();
    scene.add(this.mesh);
    this.scale = 1; // reduced-motion setting will lower this
  }

  hideAll() {
    this.m4.makeScale(0, 0, 0);
    for (let i = 0; i < this.max; i++) this.mesh.setMatrixAt(i, this.m4);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  spawn(o) {
    const i = this.next; this.next = (this.next + 1) % this.max;
    const p = this.p[i];
    Object.assign(p, {
      x: o.x, y: o.y, z: o.z ?? 0, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0,
      g: o.g ?? 0, drag: o.drag ?? 2, life: o.life ?? 0.5, max: o.life ?? 0.5,
      size: o.size ?? 0.08, spin: Math.random() * 6,
    });
    this.mesh.setColorAt(i, this.c.set(o.color ?? '#ffffff'));
    this.mesh.instanceColor.needsUpdate = true;
  }

  burst(x, y, n, opt = {}) {
    n = Math.round(n * this.scale);
    for (let k = 0; k < n; k++) {
      const a = (opt.angle ?? 0) + (Math.random() - 0.5) * (opt.spread ?? Math.PI * 2);
      const sp = (opt.speed ?? 4) * (0.4 + Math.random() * 0.8);
      const colors = opt.colors ?? ['#ffffff'];
      this.spawn({
        x: x + (Math.random() - 0.5) * (opt.jitter ?? 0.2), y: y + (Math.random() - 0.5) * (opt.jitter ?? 0.2),
        z: (Math.random() - 0.5) * (opt.depth ?? 0.6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (Math.random() - 0.5) * 2,
        g: opt.g ?? 0, drag: opt.drag ?? 3, life: (opt.life ?? 0.5) * (0.7 + Math.random() * 0.6),
        size: (opt.size ?? 0.08) * (0.7 + Math.random() * 0.6), color: colors[k % colors.length],
      });
    }
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { this.m4.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m4); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.spin += dt * 5;
      const s = p.size * Math.min(1, (p.life / p.max) * 2);
      this.q.setFromAxisAngle(this.v.set(0.3, 1, 0.2).normalize(), p.spin);
      this.m4.compose(this.v.set(p.x, p.y, p.z), this.q, this.s.set(s, s, s));
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
