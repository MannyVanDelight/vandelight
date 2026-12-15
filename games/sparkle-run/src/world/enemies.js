// Friendly-looking opponents (handover §9). No blood, no scary deaths:
// touching one poofs the unicorn back to the last wishing well (or bounces it
// back in Rainbow Gates mode). Bounce on one (or flap up into a bee) and it
// turns happy and harmless and gives a gem.
//
//   bee        sleepy bumble-bee, patrols left-right or up-down
//   rainCloud  grumpy rain cloud, drifts and rains now and then (the rain is the danger)
//   puffball   grumpy puffball, waddles along the ground and turns at walls and edges
//   stormCloud thundery cloud in the sky levels: fly around it (it can't be cheered up)
//              { x, y: centre, w, h: size in tiles, range/axis/speed: optional drift }

import * as THREE from '../../lib/three.module.min.js';
import { derived } from '../tuning.js';
import { isSolid, isPlatform } from '../physics.js';
import { mat } from './levelLoader.js';

const SPECS = {
  bee: { w: 0.8, h: 0.7 },
  rainCloud: { w: 1.9, h: 0.9 },
  puffball: { w: 0.8, h: 0.75 },
  stormCloud: { w: 2.4, h: 1.4, range: 0 },
};

function eye(group, x, y, z, r = 0.07, lid = false) {
  const white = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat('#ffffff', { roughness: 0.3 }));
  white.position.set(x, y, z); group.add(white);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 8, 6), new THREE.MeshBasicMaterial({ color: '#2b1d3a' }));
  pupil.position.set(x + r * 0.35, y - r * 0.1, z + r * 0.55); group.add(pupil);
  if (lid) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f5c64a'));
    l.position.set(x, y, z); l.rotation.z = -0.35; group.add(l);
  }
}
function brow(group, x, y, z, tilt) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), new THREE.MeshBasicMaterial({ color: '#3a2650' }));
  b.position.set(x, y, z); b.rotation.z = tilt; group.add(b);
  return b;
}

function buildBee() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat('#ffcf3f', { roughness: 0.45 }));
  body.scale.set(0.42, 0.33, 0.33); g.add(body);
  for (const x of [-0.08, 0.12]) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 20), mat('#3b2b4f'));
    s.position.x = x; s.rotation.y = Math.PI / 2; s.scale.set(1, 1.05 - Math.abs(x), 1.05 - Math.abs(x)); g.add(s);
  }
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), mat('#3b2b4f'));
  sting.rotation.z = Math.PI / 2; sting.position.x = -0.46; g.add(sting);
  eye(g, 0.3, 0.08, 0.16, 0.075, true);
  eye(g, 0.3, 0.08, -0.16, 0.075, true);
  const wings = [];
  for (const z of [0.12, -0.12]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), mat('#ffffff', { transparent: true, opacity: 0.7, roughness: 0.2 }));
    w.scale.set(0.24, 0.08, 0.15); w.position.set(-0.02, 0.36, z); g.add(w); wings.push(w);
  }
  g.userData = { wings, body };
  return g;
}

function buildRainCloud() {
  const g = new THREE.Group();
  const cm = mat('#a59cc4', { roughness: 0.95 });
  [[-0.6, 0, 0.42], [-0.15, 0.16, 0.55], [0.4, 0.06, 0.48], [0.8, -0.06, 0.34], [0.1, -0.12, 0.42]].forEach(([x, y, r]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), cm); p.scale.set(r * 1.15, r * 0.9, r); p.position.set(x, y, 0); g.add(p);
  });
  eye(g, -0.14, 0.05, 0.5, 0.09); eye(g, 0.22, 0.05, 0.47, 0.09);
  const b1 = brow(g, -0.14, 0.2, 0.56, -0.35), b2 = brow(g, 0.22, 0.2, 0.53, 0.35);
  g.userData = { cm, brows: [b1, b2] };
  return g;
}

function buildPuffball() {
  const g = new THREE.Group();
  const fur = mat('#9a6be0', { roughness: 0.9, flatShading: true });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), fur);
  body.position.y = 0.42; g.add(body);
  eye(g, 0.18, 0.5, 0.3, 0.09); eye(g, -0.08, 0.5, 0.33, 0.09);
  const b1 = brow(g, 0.18, 0.64, 0.36, 0.35), b2 = brow(g, -0.08, 0.64, 0.39, -0.35);
  const feet = [];
  for (const x of [-0.16, 0.16]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#ffb3d9'));
    f.scale.set(1.3, 0.6, 1); f.position.set(x, 0.06, 0.08); g.add(f); feet.push(f);
  }
  g.userData = { fur, feet, brows: [b1, b2] };
  return g;
}

function buildStormCloud(w, h) {
  const g = new THREE.Group();
  const cm = mat('#5d5878', { roughness: 0.95 });
  const nx = Math.max(1, Math.round(w / 0.85)), ny = Math.max(1, Math.round(h / 0.85));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const r = 0.52 + ((i * 7 + j * 3) % 5) * 0.04;
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), cm);
    p.scale.set(r * 1.1, r, r);
    p.position.set(-w / 2 + (i + 0.5) * w / nx + ((j % 2) - 0.5) * 0.15, -h / 2 + (j + 0.5) * h / ny, ((i + j) % 3 - 1) * 0.12);
    g.add(p);
  }
  const fy = h / 2 - 0.35;
  eye(g, -0.2, fy, 0.55, 0.1); eye(g, 0.2, fy, 0.55, 0.1);
  brow(g, -0.2, fy + 0.17, 0.62, -0.4); brow(g, 0.2, fy + 0.17, 0.62, 0.4);
  // A little zigzag of lightning that flickers
  const bolt = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([
    [0, 0], [0.22, -0.35], [0.05, -0.35], [0.25, -0.75], [-0.12, -0.25], [0.05, -0.25], [-0.1, 0],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.MeshBasicMaterial({ color: '#ffe066', side: THREE.DoubleSide }));
  bolt.geometry.setIndex([0, 1, 6, 1, 2, 6, 2, 5, 6, 2, 3, 4, 2, 4, 5]);
  bolt.position.set(0.1, -h / 2 + 0.05, 0.5);
  g.add(bolt);
  g.userData = { cm, bolt };
  return g;
}

export function buildEnemies(level, world, scene) {
  const list = [];
  for (const e of level.entities) {
    if (!SPECS[e.type]) continue;
    const spec = { ...SPECS[e.type], ...(e.type === 'stormCloud' ? { w: e.w ?? 2.4, h: e.h ?? 1.4 } : {}) };
    const mesh = e.type === 'bee' ? buildBee() : e.type === 'rainCloud' ? buildRainCloud()
      : e.type === 'stormCloud' ? buildStormCloud(spec.w, spec.h) : buildPuffball();
    scene.add(mesh);
    const en = {
      ...e, ...spec, mesh,
      bx: e.x + 0.5, by: e.y, x: e.x + 0.5, y: e.y, dir: e.dir ?? 1,
      range: e.range ?? spec.range ?? 3, axis: e.axis ?? 'x', speed: e.speed ?? 1.6, phase: e.phase ?? 0,
      period: e.period ?? 3.4, state: 'grumpy', t: 0, happyT: 0,
    };
    list.push(en);
  }
  const resetAll = () => {
    for (const e of list) {
      e.x = e.bx; e.y = e.by; e.state = 'grumpy'; e.t = e.phase; e.happyT = 0; e.dir = 1;
      e.mesh.visible = true; e.mesh.scale.setScalar(1);
      if (e.type === 'rainCloud') e.mesh.userData.cm.color.set('#a59cc4');
      if (e.type === 'puffball') e.mesh.userData.fur.color.set('#9a6be0');
    }
  };
  resetAll();
  return { list, reset: resetAll };
}

const overlap = (p, x0, y0, x1, y1) => p.x + p.hw > x0 && p.x - p.hw < x1 && p.y + p.h > y0 && p.y < y1;

// Fixed step. ctx: { world, emit, rain(x, y) }
export function stepEnemies(list, p, dt, ctx) {
  const { world } = ctx;
  for (const e of list) {
    e.t += dt;
    if (e.state === 'happy') { e.happyT += dt; continue; }

    // ---- Movement ----
    if (e.type === 'bee' || e.type === 'stormCloud') {
      const o = Math.sin(e.t * e.speed / Math.max(0.5, e.range)) * e.range;
      const nx = e.axis === 'x' ? e.bx + o : e.bx, ny = e.axis === 'y' ? e.by + o : e.by;
      if (e.axis === 'x' && nx !== e.x) e.dir = Math.sign(nx - e.x);
      e.x = nx; e.y = ny;
    } else if (e.type === 'rainCloud') {
      e.x = e.bx + Math.sin(e.t * 0.5) * e.range;
      const c = e.t % e.period;
      e.raining = c > e.period * 0.45 && c < e.period * 0.85;
      e.warning = c > e.period * 0.3 && c <= e.period * 0.45;
      if (e.raining || e.warning) {
        e.floor = world.floorBelow(e.x, e.y - 0.4) ?? -5;
        if (Math.random() < (e.raining ? 0.9 : 0.15)) ctx.rain(e.x + (Math.random() - 0.5) * 1.3, e.y - 0.35);
      }
    } else if (e.type === 'puffball') {
      const nx = e.x + e.dir * e.speed * dt;
      const ahead = Math.floor(nx + e.dir * (e.w / 2 + 0.02));
      const wall = isSolid(world.get(ahead, Math.floor(e.y + 0.3)));
      const below = world.get(ahead, Math.floor(e.y) - 1);
      const edge = !(isSolid(below) || isPlatform(below));
      if (wall || edge) e.dir = -e.dir; else e.x = nx;
    }

    // ---- Contact with the unicorn ----
    if (p.dead || p.rescue) continue;
    let x0, y0, x1, y1;
    if (e.type === 'stormCloud') {
      // (a forgiving box: a little smaller than the cloud looks)
      if (overlap(p, e.x - e.w / 2 + 0.25, e.y - e.h / 2 + 0.2, e.x + e.w / 2 - 0.25, e.y + e.h / 2 - 0.2)) p.kill('hazard');
      continue;
    }
    if (e.type === 'bee') { x0 = e.x - e.w / 2; x1 = e.x + e.w / 2; y0 = e.y - e.h / 2; y1 = e.y + e.h / 2; }
    else if (e.type === 'rainCloud') { x0 = e.x - e.w / 2; x1 = e.x + e.w / 2; y0 = e.y - e.h / 2; y1 = e.y + e.h / 2; }
    else { x0 = e.x - e.w / 2; x1 = e.x + e.w / 2; y0 = e.y; y1 = e.y + e.h; }

    if (overlap(p, x0, y0, x1, y1)) {
      const stomp = p.vy < 0 && p.py >= y1 - 0.35;
      if (stomp) {
        e.state = 'happy'; e.happyT = 0;
        p.y = y1; p.vy = ctx.jumpHeld ? derived().jumpVelocity * 1.05 : derived().jumpVelocity * 0.8;
        p.rising = false; p.refillWings('stomp');
        ctx.emit('enemyHappy', { x: e.x, y: (y0 + y1) / 2, type: e.type });
        continue;
      }
      if (e.type !== 'rainCloud') { p.kill('hazard'); continue; }   // the cloud itself is soft
    }
    // Rain column below a raining cloud
    if (e.type === 'rainCloud' && e.raining && overlap(p, e.x - 0.55, e.floor ?? -5, e.x + 0.55, e.y - 0.4)) p.kill('hazard');
  }
}

export function animateEnemies(list, dt, time) {
  for (const e of list) {
    const m = e.mesh, u = m.userData;
    m.position.set(e.x, e.y, 0.1);
    if (e.state === 'happy') {
      if (e.type === 'rainCloud') {
        u.cm.color.lerp(new THREE.Color('#ffffff'), Math.min(1, dt * 4));
        for (const b of u.brows) b.rotation.z *= 0.9;
        m.position.y = e.y + Math.sin(time * 2) * 0.1;
        continue;
      }
      // Bees and puffballs: little happy hop, then float off and fade
      const k = e.happyT;
      m.position.y = e.y + Math.sin(Math.min(1, k * 2.5) * Math.PI) * 0.6 + Math.max(0, k - 0.5) * 2.5;
      m.rotation.z = Math.sin(k * 12) * 0.2;
      const s = Math.max(0, 1 - Math.max(0, k - 0.6) * 1.6);
      m.scale.setScalar(s); m.visible = s > 0.01;
      if (e.type === 'puffball') u.fur.color.lerp(new THREE.Color('#ff9ccf'), Math.min(1, dt * 6));
      if (e.type === 'bee') for (const w of u.wings) w.rotation.x = Math.sin(time * 50) * 0.5;
      continue;
    }
    if (e.type === 'bee') {
      m.rotation.y = e.dir > 0 ? 0 : Math.PI;
      m.position.y = e.y + Math.sin(time * 5 + e.bx) * 0.08;
      u.wings.forEach((w, i) => { w.rotation.x = Math.sin(time * 45 + i * Math.PI) * 0.6; });
    } else if (e.type === 'stormCloud') {
      m.position.y = e.y + Math.sin(time * 1.3 + e.bx) * 0.06;
      u.bolt.visible = Math.sin(time * 7 + e.bx * 3) > 0.2;
    } else if (e.type === 'rainCloud') {
      const target = new THREE.Color(e.raining ? '#7d74a3' : e.warning ? '#8f87b4' : '#a59cc4');
      u.cm.color.lerp(target, Math.min(1, dt * 6));
      m.position.y = e.y + Math.sin(time * 1.5 + e.bx) * 0.08 + (e.warning ? Math.sin(time * 40) * 0.03 : 0);
    } else if (e.type === 'puffball') {
      m.scale.x = e.dir > 0 ? 1 : -1;   // mirror so the face stays toward the camera
      u.feet.forEach((f, i) => { f.position.y = 0.06 + Math.max(0, Math.sin(time * 12 + i * Math.PI)) * 0.08; });
      m.children[0].position.y = 0.42 + Math.abs(Math.sin(time * 12)) * 0.04;
    }
  }
}
