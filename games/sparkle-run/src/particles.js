// Pooled particles drawn as one THREE.Points batch each.
// 'star' = glowing four-point sparkles (additive light), 'puff' = soft dust/cloud dots.

import * as THREE from '../lib/three.module.min.js';

const VERT = `
attribute float size; attribute float alpha; attribute vec3 tint;
uniform float scale; varying float vA; varying vec3 vC;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * scale / -mv.z;
  gl_Position = projectionMatrix * mv;
  vA = alpha; vC = tint;
}`;
const FRAG_STAR = `
varying float vA; varying vec3 vC;
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p);
  float core = exp(-d * d * 9.0);
  float rays = max(0.0, 1.0 - abs(p.x) * 7.0) * max(0.0, 1.0 - abs(p.y) * 1.2)
             + max(0.0, 1.0 - abs(p.y) * 7.0) * max(0.0, 1.0 - abs(p.x) * 1.2);
  float a = (core + rays * 0.8) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.7) * a, a);
}`;
const FRAG_PUFF = `
varying float vA; varying vec3 vC;
void main(){
  float d = length(gl_PointCoord * 2.0 - 1.0);
  float a = smoothstep(1.0, 0.55, d) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vC, a);
}`;

export class Particles {
  constructor(scene, { max = 300, kind = 'star' } = {}) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.size = new Float32Array(max);
    this.alpha = new Float32Array(max); this.tint = new Float32Array(max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tint', new THREE.BufferAttribute(this.tint, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 400 } },
      vertexShader: VERT, fragmentShader: kind === 'star' ? FRAG_STAR : FRAG_PUFF,
      transparent: true, depthWrite: false,
      blending: kind === 'star' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    if (kind === 'star') this.mat.blending = THREE.CustomBlending, this.mat.blendSrc = THREE.OneFactor, this.mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    scene.add(this.points);
    this.p = Array.from({ length: max }, () => ({ life: 0 }));
    this.next = 0;
    this.c = new THREE.Color();
    this.scale = 1;   // lowered by a reduced-motion setting later
  }

  // Pixel height of the drawing buffer → size of one world unit at distance 1.
  setViewport(heightPx, fovDeg) { this.mat.uniforms.scale.value = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2))); }

  spawn(o) {
    const i = this.next; this.next = (this.next + 1) % this.max;
    Object.assign(this.p[i], {
      x: o.x, y: o.y, z: o.z ?? 0.3, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0,
      g: o.g ?? 0, drag: o.drag ?? 2, life: o.life ?? 0.5, max: o.life ?? 0.5, size: o.size ?? 0.25,
    });
    this.c.set(o.color ?? '#ffffff');
    this.tint.set([this.c.r, this.c.g, this.c.b], i * 3);
  }

  burst(x, y, n, opt = {}) {
    n = Math.round(n * this.scale);
    const colors = opt.colors ?? ['#ffffff'];
    for (let k = 0; k < n; k++) {
      const a = (opt.angle ?? 0) + (Math.random() - 0.5) * (opt.spread ?? Math.PI * 2);
      const sp = (opt.speed ?? 4) * (0.4 + Math.random() * 0.8);
      this.spawn({
        x: x + (Math.random() - 0.5) * (opt.jitter ?? 0.2), y: y + (Math.random() - 0.5) * (opt.jitter ?? 0.2),
        z: 0.3 + (Math.random() - 0.5) * (opt.depth ?? 0.6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (Math.random() - 0.5) * 2,
        g: opt.g ?? 0, drag: opt.drag ?? 3, life: (opt.life ?? 0.5) * (0.7 + Math.random() * 0.6),
        size: (opt.size ?? 0.3) * (0.6 + Math.random() * 0.8), color: colors[k % colors.length],
      });
    }
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (p.life <= 0) { this.alpha[i] = 0; continue; }
      p.life -= dt;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = Math.max(0, p.life / p.max);
      this.pos.set([p.x, p.y, p.z], i * 3);
      this.size[i] = p.size * (0.4 + 0.6 * Math.min(1, t * 2));
      this.alpha[i] = Math.min(1, t * 2.5);
    }
    for (const a of ['position', 'size', 'alpha', 'tint']) this.geo.attributes[a].needsUpdate = true;
  }
}
