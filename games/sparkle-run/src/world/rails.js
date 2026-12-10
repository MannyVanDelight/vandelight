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
    return { pts, cum, len: cum[cum.length - 1], x0: pts[0].x, x1: pts[pts.length - 1].x };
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
