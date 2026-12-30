// Collectibles (handover §8): 100 star-gems per level, 3 golden apples on
// optional or harder paths, 1 hidden moon shard, and the finish.

import * as THREE from '../../lib/three.module.min.js';
import { mat } from './levelLoader.js';
import { RAINBOW } from '../unicorn.js';

export function buildCollectibles(level, scene) {
  const gems = level.entities.filter(e => e.type === 'gem').map(e => ({ x: e.x, y: e.y, got: false }));
  const tmp = new THREE.Object3D();
  const gemMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0),
    mat('#ffffff', { roughness: 0.15, metalness: 0.2, emissive: '#7f5cff', emissiveIntensity: 0.25, flatShading: true }), Math.max(1, gems.length));
  const col = new THREE.Color();
  gems.forEach((g, i) => gemMesh.setColorAt(i, col.set(['#8ff3ff', '#c9a2ff', '#ff9fd6'][i % 3])));
  gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  gemMesh.count = gems.length;
  scene.add(gemMesh);

  // Golden apples
  const apples = level.entities.filter(e => e.type === 'goldenApple').map((e, i) => {
    const g = new THREE.Group();
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), mat('#ffcc33', { roughness: 0.25, metalness: 0.45, emissive: '#b37400', emissiveIntensity: 0.35 }));
    fruit.scale.set(1, 0.92, 1);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), mat('#8a5a2b'));
    stem.position.y = 0.34;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat('#6cc94f'));
    leaf.scale.set(1.3, 0.4, 0.7); leaf.position.set(0.12, 0.38, 0); leaf.rotation.z = 0.5;
    g.add(fruit, stem, leaf);
    g.position.set(e.x + 0.5, e.y, 0); scene.add(g);
    return { x: e.x + 0.5, y: e.y, i: e.index ?? i, mesh: g, got: false };
  });

  // Moon shard
  const moon = level.entities.filter(e => e.type === 'moonShard').map(e => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 8, 24, Math.PI * 1.3),
      mat('#d9e6ff', { roughness: 0.2, metalness: 0.4, emissive: '#7f9cff', emissiveIntensity: 0.6 }));
    c.rotation.z = 0.9; g.add(c);
    g.position.set(e.x + 0.5, e.y, 0); scene.add(g);
    return { x: e.x + 0.5, y: e.y, mesh: g, got: false };
  })[0] || null;

  // Finish: a rainbow ring on a cloud with a big star
  const goalE = level.entities.find(e => e.type === 'goal');
  let goal = null;
  if (goalE) {
    const g = new THREE.Group();
    RAINBOW.slice(0, 6).forEach((c, i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.9 - i * 0.15, 0.08, 8, 48),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.4 }));
      g.add(r);
    });
    const star = new THREE.Mesh(starGeometry(0.75, 0.32, 0.25), mat('#ffe066', { emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.2 }));
    g.add(star);
    g.position.set(goalE.x + 0.5, goalE.y + 2.1, -0.3);
    scene.add(g);
    goal = { x: goalE.x + 0.5, y: goalE.y, mesh: g, star, reached: false, locked: !!goalE.locked, popT: 1 };
    // (a locked finish stays hidden until the boss is cheered up)
    goal.unlock = () => { goal.locked = false; goal.popT = 0; g.visible = true; };
    g.visible = !goal.locked;
  }

  return {
    gems, apples, moon, goal, total: gems.length,
    reset() {
      gems.forEach(g => (g.got = false));
      apples.forEach(a => { a.got = false; a.mesh.visible = true; });
      if (moon) { moon.got = false; moon.mesh.visible = true; }
      if (goal) { goal.reached = false; goal.locked = !!goalE.locked; goal.mesh.visible = !goal.locked; goal.popT = 1; goal.mesh.scale.setScalar(1); }
    },
    // Fixed step
    step(p, emit) {
      if (p.dead || p.rescue) return;
      const cx = p.x, cy = p.y + p.h / 2;
      for (const g of gems) {
        if (g.got) continue;
        if (Math.abs(g.x - cx) < p.hw + 0.3 && Math.abs(g.y - cy) < p.h / 2 + 0.3) { g.got = true; emit('gem', g); }
      }
      for (const a of apples) {
        if (!a.got && Math.abs(a.x - cx) < p.hw + 0.35 && Math.abs(a.y - cy) < p.h / 2 + 0.35) { a.got = true; a.mesh.visible = false; emit('apple', a); }
      }
      if (moon && !moon.got && Math.abs(moon.x - cx) < p.hw + 0.35 && Math.abs(moon.y - cy) < p.h / 2 + 0.35) {
        moon.got = true; moon.mesh.visible = false; emit('moon', moon);
      }
      if (goal && !goal.reached && !goal.locked && Math.abs(goal.x - p.x) < 1.2 && p.y < goal.y + 7 && p.y + p.h > goal.y) {   // (gliding just over the arch counts too)
        goal.reached = true; emit('goal', goal);
      }
    },
    animate(dt, time) {
      gems.forEach((g, i) => {
        if (g.got) { tmp.scale.setScalar(0); }
        else { tmp.scale.set(1, 1.3, 1); }
        tmp.position.set(g.x, g.y + Math.sin(time * 3 + i * 0.5) * 0.06, 0);
        tmp.rotation.set(0, time * 2 + i * 0.3, 0);
        tmp.updateMatrix(); gemMesh.setMatrixAt(i, tmp.matrix);
      });
      gemMesh.instanceMatrix.needsUpdate = true;
      for (const a of apples) { a.mesh.rotation.y = time * 1.5; a.mesh.position.y = a.y + Math.sin(time * 2.5 + a.x) * 0.1; }
      if (moon) { moon.mesh.rotation.y = Math.sin(time * 1.5) * 0.6; moon.mesh.position.y = moon.y + Math.sin(time * 2) * 0.12; }
      if (goal && goal.popT < 1) { goal.popT = Math.min(1, goal.popT + dt * 1.5); const k = goal.popT; goal.mesh.scale.setScalar(k < 0.7 ? k / 0.7 * 1.15 : 1.15 - (k - 0.7) / 0.3 * 0.15); }
      if (goal) { goal.star.rotation.y = time * 1.6; goal.mesh.children.forEach((r, i) => { if (r !== goal.star) r.rotation.z = time * (0.3 + i * 0.05) * (i % 2 ? 1 : -1); }); }
    },
  };
}

// Flat five-point star, extruded.
function starGeometry(outer, inner, depth) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer, a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}
