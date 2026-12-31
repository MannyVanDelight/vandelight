// World 2 objects that move:
//   mover   – a floating crystal platform gliding back and forth (you ride it)
//   glowShroom – a big glowing mushroom that lights up dark caves
//   icicle  – a crystal icicle on the cave ceiling: it wobbles when you pass
//             under it, then drops. Grows back after a moment.
//
// Level entities:
//   { "type": "mover", "x": left, "y": top, "w": width, "axis": "x" | "y", "range": tiles, "period": s, "phase": 0..1, "pause": 0..0.4 }
//   { "type": "icicle", "x": tile, "y": height of its root (the ceiling underside) }

import * as THREE from '../../lib/three.module.min.js';
import { mat } from './levelLoader.js';

export function buildMovers(level, world, scene) {
  const movers = [], icicles = [];
  const slab = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1);
  for (const e of level.entities) {
    if (e.type === 'mover') {
      const w = e.w ?? 3;
      const g = new THREE.Group();
      const leaf = level.theme === 'woods';   // (Whispering Woods: a floating leaf instead of a crystal)
      const brass = level.theme === 'tinker'; // (Tinker Gardens: a brass plate)
      const ghost = level.theme === 'manor';  // (Ghost Manor: a friendly ghost you ride on its flat back)
      const toy = e.axis === 'wind';          // (Toybox Tower: a wind-up toy car that drives off when you hop on)
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, 1.6), toy ? mat('#ff5a7a', { roughness: 0.4 }) : ghost ? mat('#f4f0ff', { roughness: 0.8, transparent: true, opacity: 0.9, emissive: '#a8a0d8', emissiveIntensity: 0.3 }) : brass ? mat('#e0b050', { roughness: 0.35, metalness: 0.5 }) : leaf ? mat('#5fc77a', { roughness: 0.6, emissive: '#1f6f3f', emissiveIntensity: 0.3 }) : mat('#b9a2ff', { roughness: 0.3, emissive: '#7f5cff', emissiveIntensity: 0.35 }));
      top.position.set(w / 2, -0.16, 0);
      g.add(top);
      const n = Math.max(2, Math.round(w * 1.5));
      for (let i = 0; i < (leaf || brass || ghost || toy ? 0 : n); i++) {
        const c = new THREE.Mesh(slab, mat(['#7ff0ff', '#c9a2ff', '#ff9fd6'][i % 3], { emissive: ['#3cc7e6', '#8f6cff', '#ff6fb3'][i % 3], emissiveIntensity: 0.6, flatShading: true, roughness: 0.2 }));
        const h = 0.4 + ((i * 37) % 7) / 10;
        c.scale.set(0.35, h, 0.35); c.rotation.x = Math.PI;
        c.position.set((i + 0.5) * w / n, -0.32 - h / 2, ((i % 3) - 1) * 0.35);
        g.add(c);
      }
      if (leaf) {   // a leaf vein and a curled tip
        const vein = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.05, 0.08), mat('#c8f5a0'));
        vein.position.set(w / 2, 0.01, 0.3); g.add(vein);
        const tip = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 6, 10, Math.PI), mat('#5fc77a'));
        tip.position.set(w + 0.05, 0.1, 0); g.add(tip);
      }
      if (ghost) {   // a sheet that hangs down in wavy tails, two sleepy eyes and rosy cheeks
        const gm = mat('#f4f0ff', { roughness: 0.8, transparent: true, opacity: 0.88, emissive: '#a8a0d8', emissiveIntensity: 0.3 });
        for (let i = 0; i < w * 2; i++) { const tl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 6), gm); tl.rotation.x = Math.PI; tl.position.set((i + 0.5) * 0.5, -0.6, 0.1 * ((i % 2) * 2 - 1)); g.add(tl); }
        const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, 1.4), gm); sheet.position.set(w / 2, -0.45, 0); g.add(sheet);
        for (const sd of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 4, 10, Math.PI), mat('#3a2a5a')); eye.position.set(w / 2 + sd * 0.35, -0.35, 0.76); eye.rotation.z = Math.PI; g.add(eye);
          const ch = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), mat('#ffb3d9')); ch.position.set(w / 2 + sd * 0.6, -0.5, 0.76); g.add(ch);
        }
      }
      if (toy) {   // a toy car: a body below the deck, four wheels, a big wind-up key that turns while it drives
        const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.5, 1.4), mat('#ffd04a', { roughness: 0.4 })); body.position.set(w / 2, -0.55, 0); g.add(body);
        const wm = mat('#3a3a5a', { roughness: 0.6 });
        for (const wx of [0.5, w - 0.5]) for (const wz of [-0.6, 0.6]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), wm); wh.rotation.x = Math.PI / 2; wh.position.set(wx, -0.85, wz); g.add(wh); }
        const key = new THREE.Group(); key.position.set(w / 2, -0.3, -0.85); g.add(key);
        const km = mat('#c0c8d8', { roughness: 0.3, metalness: 0.7 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), km); stem.rotation.x = Math.PI / 2; stem.position.z = -0.2; key.add(stem);
        for (const sd of [-1, 1]) { const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), km); lobe.position.set(sd * 0.25, 0, -0.45); key.add(lobe); }
        g.userData.key = key;
      }
      if (brass) {   // rivets along the plate
        for (let i = 0; i < w; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), mat('#a07020')); r.position.set(i + 0.5, 0.02, 0.81); g.add(r); }
      }
      if (e.axis === 'circle') {   // the big gear it turns on, behind the path
        const gear = new THREE.Group(); const gm = mat('#c9a050', { roughness: 0.4, metalness: 0.6 });
        const R = e.range ?? 4;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.25, 6, 32), gm); gear.add(ring);
        for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(R * 2, 0.3, 0.3), gm); sp.rotation.z = i * Math.PI / 6 * 2 / 2; gear.add(sp); }
        for (let i = 0; i < 16; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.4), gm); const a = i / 16 * Math.PI * 2; t.position.set(Math.cos(a) * (R + 0.3), Math.sin(a) * (R + 0.3), 0); t.rotation.z = a; gear.add(t); }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 12), mat('#8a6a3a')); hub.rotation.x = Math.PI / 2; gear.add(hub);
        gear.position.set(e.x, e.y, -2.6); scene.add(gear);
        g.userData.gear = gear;
      }
      scene.add(g);
      movers.push({ bx: e.x, by: e.y, w, axis: e.axis ?? 'x', range: e.range ?? 4, period: e.period ?? 4, phase: e.phase ?? 0, pause: e.pause ?? 0, dir: e.dir ?? 1,
        x0: e.x, x1: e.x + w, top: e.y, dx: 0, dy: 0, mesh: g, t: 0 });
    } else if (e.type === 'icicle') {
      const g = new THREE.Group();
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.3, 6), mat('#cdf6ff', { roughness: 0.15, emissive: '#5fd8f0', emissiveIntensity: 0.5, flatShading: true, transparent: true, opacity: 0.92 }));
      spike.rotation.x = Math.PI; spike.position.y = -0.65;
      g.add(spike);
      g.position.set(e.x + 0.5, e.y, 0);
      scene.add(g);
      const floor = world.floorBelow(e.x + 0.5, e.y - 0.1);
      icicles.push({ x: e.x + 0.5, y: e.y, ty: e.y, vy: 0, floor: floor ?? -10, state: 'hang', t: 0, mesh: g, spike });
    }
  }
  // Glowing mushrooms (Mushroom Dark): big, bright, and they light the way
  const shrooms = [];
  const cap = new THREE.SphereGeometry(0.75, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), stem = new THREE.CylinderGeometry(0.16, 0.22, 1, 10);
  const makeHalo = () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  };
  let halo = null;
  for (const e of level.entities) {
    if (e.type !== 'glowShroom') continue;
    halo ||= makeHalo();
    const col = e.color || ['#59e3ff', '#c38bff', '#7dffb8'][shrooms.length % 3];
    const g = new THREE.Group();
    const h = e.h ?? 1.1;
    const st = new THREE.Mesh(stem, mat('#e9f6ff', { emissive: '#9fdcff', emissiveIntensity: 0.4 })); st.scale.y = h; st.position.y = h / 2; g.add(st);
    const cp = new THREE.Mesh(cap, mat(col, { emissive: col, emissiveIntensity: 1.4, roughness: 0.4 })); cp.position.y = h; cp.scale.set(1, 0.7, 1); g.add(cp);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(4.5); sp.position.y = h + 0.2; g.add(sp);
    g.position.set(e.x + 0.5, e.y, e.z ?? -0.9);
    scene.add(g);
    shrooms.push({ x: e.x + 0.5, y: e.y + h, color: col, mesh: g, halo: sp });
  }

  // Fireflies (Firefly Marsh): a little cloud of lights that waits for Sparklemane,
  // then flies on to the next spot along its path. They light up the dark like the mushrooms.
  for (const e of level.entities) {
    if (e.type !== 'fireflies') continue;
    halo ||= makeHalo();
    const g = new THREE.Group();
    const bugs = [];
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff27a' }));
      g.add(b); bugs.push(b);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#fff27a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(4); g.add(sp);
    const path = e.path.map(([x, y]) => [x + 0.5, y]);
    g.position.set(path[0][0], path[0][1], 0.4);
    scene.add(g);
    shrooms.push({ x: path[0][0], y: path[0][1] - 0.6, color: '#fff27a', mesh: g, halo: sp, ff: { path, i: 0, bugs } });
  }

  const place = (m) => {
    // `pause` (0..0.4): share of the period spent resting at each end (World 4 leaf lifts)
    let u = (m.t / m.period + m.phase) % 1, k;
    if (m.pause) {
      const p = m.pause, run = 0.5 - p;
      if (u < p) k = 0;
      else if (u < p + run) k = 0.5 - 0.5 * Math.cos((u - p) / run * Math.PI);
      else if (u < 2 * p + run) k = 1;
      else k = 0.5 + 0.5 * Math.cos((u - 2 * p - run) / run * Math.PI);
    } else k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    if (m.axis === 'circle') {   // Tinker Gardens: a platform on a turning gear, round and round
      const a = (m.t / m.period + m.phase) * Math.PI * 2 * (m.dir ?? 1);
      return [m.bx - m.w / 2 + Math.cos(a) * m.range, m.by + Math.sin(a) * m.range];
    }
    if (m.axis === 'wind') return [m.bx + (m.k || 0) * m.range, m.by];   // (driven by step: k goes 0 → 1 while ridden)
    return m.axis === 'x' ? [m.bx + k * m.range, m.by] : [m.bx, m.by + k * m.range];
  };
  return {
    movers, icicles, shrooms,
    reset() {
      for (const m of movers) { m.t = 0; m.k = 0; m.idle = 0; [m.x0, m.top] = place(m); m.x1 = m.x0 + m.w; m.dx = m.dy = 0; }
      for (const sh of shrooms) if (sh.ff) { sh.ff.i = 0; [sh.x, sh.y] = sh.ff.path[0]; sh.y -= 0.6; }
      for (const c of icicles) { c.state = 'hang'; c.t = 0; c.ty = c.y; c.vy = 0; c.mesh.visible = true; c.mesh.scale.setScalar(1); }
    },
    // Fixed step, before the player moves (so riders are carried).
    step(dt, p, emit) {
      for (const sh of shrooms) {
        const f = sh.ff; if (!f) continue;
        const [tx, ty] = f.path[f.i];
        // waiting at a spot: fly on when Sparklemane comes close
        if (Math.abs(sh.x - tx) < 0.05 && Math.abs(sh.y + 0.6 - ty) < 0.05) {
          if (f.i < f.path.length - 1 && Math.hypot(p.x - sh.x, p.y + 0.6 - sh.y) < 4.5) { f.i++; emit('fireflies', { x: sh.x, y: sh.y }); }
        } else {
          const dx = tx - sh.x, dy = ty - 0.6 - sh.y, d = Math.hypot(dx, dy), s = Math.min(d, 7 * dt);
          sh.x += dx / d * s; sh.y += dy / d * s;
        }
      }
      for (const m of movers) {
        m.t += dt;
        if (m.axis === 'wind') {   // drive to the end while ridden; after a rest with nobody on, drive back home
          const riding = p.onMover === m && !p.dead;
          if (riding) { m.idle = 0; if ((m.k || 0) < 1) { if (!m.k) emit('windUp', { x: m.x0 + m.w / 2, y: m.top }); m.k = Math.min(1, (m.k || 0) + dt / m.period); } }
          else { m.idle = (m.idle || 0) + dt; if (m.idle > 1.5 && m.k > 0) m.k = Math.max(0, m.k - dt / m.period * 1.5); }
          m.going = riding && m.k < 1 || (!riding && m.idle > 1.5 && m.k > 0);
        }
        const [x, y] = place(m);
        m.dx = x - m.x0; m.dy = y - m.top; m.x0 = x; m.x1 = x + m.w; m.top = y;
      }
      for (const c of icicles) {
        c.t += dt;
        if (c.state === 'hang') {
          if (!p.dead && Math.abs(p.x - c.x) < 1.7 && p.y < c.y && p.y > c.floor - 0.5) { c.state = 'shake'; c.t = 0; emit('icicleShake', { x: c.x, y: c.y }); }
        } else if (c.state === 'shake') {
          if (c.t > 0.5) { c.state = 'fall'; c.vy = 0; }
        } else if (c.state === 'fall') {
          c.vy -= 32 * dt; c.ty += c.vy * dt;
          const tip = c.ty - 1.3;
          if (!p.dead && !p.rescue && Math.abs(p.x - c.x) < p.hw + 0.2 && tip < p.y + p.h - 0.1 && c.ty > p.y + 0.2) p.kill('hazard');
          if (tip <= c.floor) { c.state = 'gone'; c.t = 0; emit('icicleShatter', { x: c.x, y: c.floor + 0.3 }); }
        } else if (c.state === 'gone') {
          if (c.t > 2.5) { c.state = 'hang'; c.ty = c.y; c.t = 0; emit('icicleBack', { x: c.x, y: c.y }); }
        }
      }
    },
    animate(dt, time) {
      shrooms.forEach((sh, i) => {
        sh.halo.material.opacity = 0.45 + Math.sin(time * 2 + i) * 0.1;
        if (sh.ff) {
          sh.mesh.position.set(sh.x, sh.y + 0.6, 0.4);
          sh.ff.bugs.forEach((b, k) => b.position.set(Math.sin(time * (1.3 + k * 0.17) + k) * 0.7, Math.cos(time * (1.1 + k * 0.13) + k * 2) * 0.5, Math.sin(time * 0.9 + k) * 0.3));
        }
      });
      for (const m of movers) { m.mesh.position.set(m.x0, m.top, 0); if (m.mesh.userData.gear) m.mesh.userData.gear.rotation.z = (m.t / m.period + m.phase) * Math.PI * 2 * m.dir; if (m.mesh.userData.key && m.going) m.mesh.userData.key.rotation.z -= dt * 6; }
      for (const c of icicles) {
        c.mesh.visible = c.state !== 'gone' || c.t > 2.0;
        const grow = c.state === 'gone' ? Math.min(1, (c.t - 2.0) / 0.5) : 1;
        c.mesh.scale.setScalar(Math.max(0.01, grow));
        const shake = c.state === 'shake' ? Math.sin(time * 70) * 0.06 : 0;
        c.mesh.position.set(c.x + shake, c.state === 'gone' ? c.y : c.ty, 0);
      }
    },
  };
}
