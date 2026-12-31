// Tiles that change while you play (World 1 gimmicks):
//   bouncy clouds   – pink, launch you up (hold Jump for extra height)
//   crumble clouds  – grey-lilac, shake, drop after a moment, puff back later
//   crystal walls   – cracked crystal, solid until a Rainbow Dash shatters it
//                     (handover: cracked crystal walls always hide something)

import * as THREE from '../../lib/three.module.min.js';
import { tuning } from '../tuning.js';
import { BOUNCY, CRUMBLE, CRYSTAL, EMPTY } from '../physics.js';
import { mat } from './levelLoader.js';

const rnd = (i) => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const key = (x, y) => `${x},${y}`;

export class DynamicTiles {
  constructor(world, scene, theme) {
    this.world = world;
    this.tiles = new Map();
    const lists = { [BOUNCY]: [], [CRUMBLE]: [], [CRYSTAL]: [] };
    for (let y = 0; y < world.h; y++) for (let x = 0; x < world.w; x++) {
      const k = world.get(x, y);
      if (lists[k]) lists[k].push([x, y]);
    }
    const tmp = new THREE.Object3D();
    const build = (kind, geo, material, per, place) => {
      const list = lists[kind];
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, material, list.length * per);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      let i = 0;
      for (const [x, y] of list) {
        const t = { x, y, kind, insts: [], base: [], state: 'solid', t: 0, squish: 0, mesh };
        for (let j = 0; j < per; j++) {
          place(tmp, x, y, j); tmp.updateMatrix();
          mesh.setMatrixAt(i, tmp.matrix);
          t.insts.push(i); t.base.push({ p: tmp.position.clone(), s: tmp.scale.clone(), r: tmp.rotation.clone() });
          i++;
        }
        this.tiles.set(key(x, y), t);
      }
      scene.add(mesh);
      return mesh;
    };
    const puff = new THREE.SphereGeometry(1, 14, 10);
    build(BOUNCY, puff, mat('#ff9fd0', { roughness: 0.5, emissive: '#ff6fb3', emissiveIntensity: 0.25 }), 3, (o, x, y, j) => {
      o.position.set(x + 0.2 + j * 0.3, y + 0.62 + (j === 1 ? 0.08 : 0), (j - 1) * 0.2);
      const r = j === 1 ? 0.44 : 0.36; o.scale.set(r * 1.2, r * 0.85, r * 1.3); o.rotation.set(0, 0, 0);
    });
    if (theme === 'toybox') {   // Toybox Tower: wobbly toy blocks instead of crumbly clouds
      const m = build(CRUMBLE, new THREE.BoxGeometry(0.9, 0.9, 1.3), mat('#ffffff', { roughness: 0.5 }), 1, (o, x, y) => {
        o.position.set(x + 0.5, y + 0.5, 0); o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0);
      });
      if (m) { const c = new THREE.Color(); let i = 0; for (const [x, y] of lists[CRUMBLE]) m.setColorAt(i++, c.set(['#ff6a6a', '#ffd04a', '#4ab0ff', '#6ad86a'][(x + y) % 4])); }
    } else build(CRUMBLE, puff, mat('#d7cfe8', { roughness: 0.95 }), 3, (o, x, y, j) => {
      o.position.set(x + 0.2 + j * 0.3, y + 0.62, (rnd(x * 3 + j) - 0.5) * 0.4);
      const r = 0.3 + rnd(x + y + j) * 0.1; o.scale.set(r * 1.25, r * 0.8, r * 1.2); o.rotation.set(0, 0, 0);
    });
    build(CRYSTAL, new THREE.OctahedronGeometry(1, 0),
      mat('#9ff0ff', { roughness: 0.15, metalness: 0.1, emissive: '#3cc7e6', emissiveIntensity: 0.45, transparent: true, opacity: 0.85, flatShading: true }), 2, (o, x, y, j) => {
        o.position.set(x + 0.5 + (j ? 0.12 : -0.12), y + 0.5 + (j ? -0.05 : 0.05), j ? 0.2 : -0.25);
        o.scale.set(0.42, 0.62, 0.5); o.rotation.set(0, rnd(x + y * 7 + j) * 3, j ? 0.25 : -0.2);
      });
    this.tmp = tmp;
  }

  // Connected tiles of the same kind in a row (a cloud) or blob (a wall).
  group(x, y, kind, rowOnly) {
    const out = [], seen = new Set(), stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop(); const k = key(cx, cy);
      if (seen.has(k)) continue; seen.add(k);
      const t = this.tiles.get(k);
      if (!t || t.kind !== kind || t.state === 'gone') continue;
      out.push(t);
      stack.push([cx - 1, cy], [cx + 1, cy]);
      if (!rowOnly) stack.push([cx, cy - 1], [cx, cy + 1]);
    }
    return out;
  }

  onBounce(tiles) { for (const [x, y] of tiles) for (const t of this.group(x, y, BOUNCY, true)) t.squish = 1; }

  // Returns how many tiles just started shaking (0 while already shaking).
  onCrumble(tiles) {
    let n = 0;
    for (const [x, y] of tiles) for (const t of this.group(x, y, CRUMBLE, true)) if (t.state === 'solid') { t.state = 'shaking'; t.t = 0; n++; }
    return n;
  }

  // Returns the centres of shattered tiles (for sparkles).
  onBreak(tiles) {
    const out = [];
    for (const [x, y] of tiles) for (const t of this.group(x, y, CRYSTAL, false)) {
      t.state = 'gone'; t.t = 0; this.world.set(t.x, t.y, EMPTY);
      this.draw(t, 1, 1, 0, 0, 0);
      out.push([t.x + 0.5, t.y + 0.5]);
    }
    return out;
  }

  // Fixed-step logic (timers). player is used to avoid respawning a cloud inside the unicorn.
  step(dt, p, emit) {
    for (const t of this.tiles.values()) {
      if (t.kind !== CRUMBLE) continue;
      if (t.state === 'shaking') {
        t.t += dt;
        if (t.t >= tuning.crumbleDelay) {
          t.state = 'gone'; t.t = 0; this.world.set(t.x, t.y, EMPTY);
          emit('crumbled', { x: t.x + 0.5, y: t.y + 0.6 });
        }
      } else if (t.state === 'gone') {
        t.t += dt;
        const inside = p.x + p.hw > t.x && p.x - p.hw < t.x + 1 && p.y < t.y + 1 && p.y + p.h > t.y;
        if (t.t >= tuning.crumbleRespawn && !inside) {
          t.state = 'solid'; t.t = 0; this.world.set(t.x, t.y, CRUMBLE);
          emit('crumbleBack', { x: t.x + 0.5, y: t.y + 0.6 });
        }
      }
    }
  }

  // Reset everything (new run / restart).
  reset() {
    for (const t of this.tiles.values()) {
      t.state = 'solid'; t.t = 0; t.squish = 0; this.world.set(t.x, t.y, t.kind);
      this.draw(t, 1, 1, 0, 0, 1);
    }
  }

  draw(t, sx, sy, dy, jx, vis) {
    const o = this.tmp;
    t.insts.forEach((i, j) => {
      const b = t.base[j];
      o.position.set(b.p.x + jx, b.p.y + dy, b.p.z);
      o.rotation.copy(b.r);
      o.scale.set(b.s.x * sx * vis, b.s.y * sy * vis, b.s.z * vis);
      o.updateMatrix(); t.mesh.setMatrixAt(i, o.matrix);
    });
    t.mesh.instanceMatrix.needsUpdate = true;
  }

  animate(dt, time) {
    for (const t of this.tiles.values()) {
      let sx = 1, sy = 1, dy = 0, jx = 0, vis = 1;
      if (t.kind === BOUNCY) {
        if (t.squish > 0) t.squish = Math.max(0, t.squish - dt * 4);
        const k = Math.sin(t.squish * Math.PI);
        sx = 1 + k * 0.25; sy = 1 - k * 0.35; dy = Math.sin(time * 2 + t.x) * 0.03;
      } else if (t.kind === CRUMBLE) {
        if (t.state === 'shaking') jx = Math.sin(time * 60 + t.x) * 0.05 * (0.5 + t.t / tuning.crumbleDelay);
        if (t.state === 'gone') {
          const k = Math.min(1, t.t / 0.5);
          dy = -k * k * 2.5; vis = 1 - k;
          const back = tuning.crumbleRespawn - 0.3;
          if (t.t > back) { vis = Math.min(1, (t.t - back) / 0.3); dy = 0; }
        }
      } else continue;   // crystal walls only change when they break
      this.draw(t, sx, sy, dy, jx, vis);
    }
  }
}
