// Rainbow rails (World 1 set piece, handover §9: "rainbow-rail grind").
// A rail is a line of points from left to right; its top is where the hooves
// slide. Land on one to grind along it; Jump to hop off, or ride off the end.
//
// Level entity: { "type": "rail", "x": firstX, "y": firstY, "points": [[x, y], ...] }

import * as THREE from '../../lib/three.module.min.js';
import { RAINBOW } from '../unicorn.js';

export function railData(level) {
  return level.entities.filter(e => e.type === 'rail').map((e) => {
    const pts = e.points.map(([x, y]) => ({ x, y }));
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    return { pts, cum, len: cum[cum.length - 1], x0: pts[0].x, x1: pts[pts.length - 1].x, cart: !!e.cart };
  });
}

// Height of the rail top at x (null outside it).
export function railY(r, x) {
  if (x < r.x0 || x > r.x1) return null;
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i];
    if (x <= b.x) return a.y + (b.y - a.y) * ((x - a.x) / Math.max(1e-6, b.x - a.x));
  }
  return null;
}

// Distance along the rail at x.
export function railS(r, x) {
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i];
    if (x <= b.x) return r.cum[i - 1] + (r.cum[i] - r.cum[i - 1]) * ((x - a.x) / Math.max(1e-6, b.x - a.x));
  }
  return r.len;
}

// Point and unit direction at distance s.
export function railAt(r, s) {
  s = Math.max(0, Math.min(r.len, s));
  let i = 1;
  while (i < r.pts.length - 1 && r.cum[i] < s) i++;
  const a = r.pts[i - 1], b = r.pts[i], seg = r.cum[i] - r.cum[i - 1] || 1;
  const k = (s - r.cum[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: (b.x - a.x) / seg, dy: (b.y - a.y) * 1 / seg };
}

export function buildRails(rails, world, scene) {
  const group = new THREE.Group();
  const post = new THREE.MeshStandardMaterial({ color: '#f3e9ff', roughness: 0.6 });
  const cap = new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb300', emissiveIntensity: 0.4, roughness: 0.4 });
  for (const r of rails) {
    const path = new THREE.CurvePath();
    for (let i = 1; i < r.pts.length; i++) {
      path.add(new THREE.LineCurve3(new THREE.Vector3(r.pts[i - 1].x, r.pts[i - 1].y, 0), new THREE.Vector3(r.pts[i].x, r.pts[i].y, 0)));
    }
    const segs = Math.max(8, Math.ceil(r.len * 3));
    if (r.cart) { buildTrack(r, path, segs, group); continue; }
    // Six thin coloured tubes stacked under the rail top: a rainbow band.
    RAINBOW.slice(0, 6).forEach((c, i) => {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(path, segs, 0.065, 6, false),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4 }));
      tube.position.set(0, -0.07 - i * 0.12, 0.05);
      group.add(tube);
    });
    // Golden end caps
    for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), cap);
      s.position.set(p.x, p.y - 0.35, 0.05); group.add(s);
    }
    // Posts down to the ground every ~4 tiles (none over pits)
    const n = Math.max(1, Math.round((r.x1 - r.x0) / 4));
    for (let i = 0; i <= n; i++) {
      const x = r.x0 + (r.x1 - r.x0) * (i / n), y = railY(r, x);
      const floor = world.floorBelow(x, y - 0.8);
      if (floor === null || y - floor > 14) continue;
      const h = y - 0.75 - floor;
      if (h < 0.2) continue;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 8), post);
      m.position.set(x, floor + h / 2, -0.05); group.add(m);
    }
  }
  scene.add(group);
  return group;
}

// Mine-cart track: two metal rails on wooden sleepers, with a crystal lamp post now and then.
// The cart's wheels sit on the rails, so the track is drawn a little below the hooves.
const CART_DROP = 0.55;
function buildTrack(r, path, segs, group) {
  const metal = new THREE.MeshStandardMaterial({ color: '#c9cfe0', metalness: 0.6, roughness: 0.35 });
  for (const z of [-0.35, 0.35]) {
    const t = new THREE.Mesh(new THREE.TubeGeometry(path, segs, 0.06, 6, false), metal);
    t.position.set(0, -CART_DROP, z); group.add(t);
  }
  const wood = new THREE.MeshStandardMaterial({ color: '#9a6b4a', roughness: 0.85 });
  const sleeper = new THREE.BoxGeometry(0.22, 0.12, 1.1);
  for (let s = 0.3; s < r.len; s += 0.8) {
    const p = railAt(r, s), m = new THREE.Mesh(sleeper, wood);
    m.position.set(p.x, p.y - CART_DROP - 0.1, 0); m.rotation.z = Math.atan2(p.dy, p.dx); group.add(m);
  }
  const lamp = new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#ffcf5c', emissiveIntensity: 1.2 });
  for (let s = 4; s < r.len; s += 12) {
    const p = railAt(r, s), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), lamp);
    m.position.set(p.x, p.y + 2.2, -1.2); group.add(m);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#6b5a8a' }));
    post.position.set(p.x, p.y + 0.9, -1.2); group.add(post);
  }
}

// The mine cart itself (drawn by main.js under Sparklemane while she rides).
export function buildCart() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.0), new THREE.MeshStandardMaterial({ color: '#8f6cff', roughness: 0.5, metalness: 0.2 }));
  body.position.y = -0.05; g.add(body);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 1.1), new THREE.MeshStandardMaterial({ color: '#ffe066', metalness: 0.4, roughness: 0.3 }));
  rim.position.y = 0.27; g.add(rim);
  const wheel = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), wm = new THREE.MeshStandardMaterial({ color: '#3a3150', metalness: 0.5 });
  for (const x of [-0.45, 0.45]) for (const z of [-0.35, 0.35]) {
    const w = new THREE.Mesh(wheel, wm); w.rotation.x = Math.PI / 2; w.position.set(x, -CART_DROP + 0.17, z); g.add(w);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#3cc7e6', emissiveIntensity: 0.8 }));
  gem.position.set(0, 0, 0.52); g.add(gem);
  return g;
}
