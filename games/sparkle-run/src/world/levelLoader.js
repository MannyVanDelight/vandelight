// Loads a level JSON (handover §8 format) and builds its tile meshes.
// Static tiles are InstancedMeshes: one draw call per tile type.

import * as THREE from '../../lib/three.module.min.js';
import { TileWorld, SOLID, ONEWAY, HAZARD } from '../physics.js';

export async function loadLevel(id) {
  const res = await fetch(`levels/${id}.json`);
  if (!res.ok) throw new Error(`Level ${id} not found`);
  return res.json();
}

const DEPTH = 2.4; // tiles are this deep (z), centred slightly behind the play plane

export function buildLevel(level, gradient) {
  const world = new TileWorld(level);
  const group = new THREE.Group();
  const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: gradient });

  const solids = [], caps = [], oneways = [], brambles = [];
  for (let ty = 0; ty < world.h; ty++) {
    for (let tx = 0; tx < world.w; tx++) {
      const k = world.get(tx, ty);
      if (k === SOLID) {
        solids.push([tx, ty]);
        if (ty + 1 >= world.h || world.get(tx, ty + 1) !== SOLID) caps.push([tx, ty]);
      } else if (k === ONEWAY) oneways.push([tx, ty]);
      else if (k === HAZARD) brambles.push([tx, ty]);
    }
  }

  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const zc = -DEPTH / 2 + 0.6;

  // Earth blocks (slight per-tile colour variation so the grid isn't flat)
  const dirt = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, DEPTH), toon('#ffffff'), solids.length);
  solids.forEach(([x, y], i) => {
    m4.makeTranslation(x + 0.5, y + 0.5, zc); dirt.setMatrixAt(i, m4);
    const n = ((x * 73856093) ^ (y * 19349663)) % 7 / 7;
    col.set('#c98f6b').offsetHSL(0, 0, (n - 0.5) * 0.06 - Math.min(0.12, (world.h - y) * 0.004));
    dirt.setColorAt(i, col);
  });
  group.add(dirt);

  // Grass caps on top surfaces
  const grass = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 0.28, DEPTH + 0.08), toon('#ffffff'), caps.length);
  caps.forEach(([x, y], i) => {
    m4.makeTranslation(x + 0.5, y + 0.88, zc); grass.setMatrixAt(i, m4);
    col.set('#7ed957').offsetHSL(((x * 31) % 5) * 0.004, 0, ((x * 17 + y) % 3) * 0.02);
    grass.setColorAt(i, col);
  });
  group.add(grass);

  // One-way platforms: puffy cloud planks
  if (oneways.length) {
    const cloud = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 10), toon('#ffffff'), oneways.length);
    const rot = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
    const sc = new THREE.Matrix4().makeScale(1, 1, 3.2);
    oneways.forEach(([x, y], i) => {
      m4.makeTranslation(x + 0.5, y + 0.8, 0).multiply(sc).multiply(rot);
      cloud.setMatrixAt(i, m4);
      cloud.setColorAt(i, col.set(i % 2 ? '#fff4fb' : '#f3ecff'));
    });
    group.add(cloud);
  }

  // Brambles: friendly purple thorn bushes
  if (brambles.length) {
    const per = 4;
    const thorn = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.55, 6), toon('#ffffff'), brambles.length * per);
    const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0), toon('#8b5fbf'), brambles.length);
    const q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    brambles.forEach(([x, y], i) => {
      m4.makeTranslation(x + 0.5, y + 0.28, 0); bush.setMatrixAt(i, m4);
      for (let j = 0; j < per; j++) {
        const a = (j / per) * Math.PI - Math.PI / 2 + 0.3;
        q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a * 0.8);
        p.set(x + 0.5 + Math.sin(a) * 0.3, y + 0.4 + Math.cos(a) * 0.15, (j % 2 ? 0.25 : -0.25));
        m4.compose(p, q, s); thorn.setMatrixAt(i * per + j, m4);
        thorn.setColorAt(i * per + j, col.set(j % 2 ? '#c38be8' : '#e0a6ff'));
      }
    });
    group.add(bush, thorn);
  }

  return { world, group };
}

// Sky gradient + a few soft background hills so the sandbox already has depth.
// (Full parallax layers come in milestone 3.)
export function buildBackdrop(scene, level, gradient) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#8fd3ff'); grd.addColorStop(0.55, '#c9e9ff'); grd.addColorStop(1, '#ffe3f1');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
  scene.fog = new THREE.Fog('#dff0ff', 40, 140);

  const group = new THREE.Group();
  const [w] = level.size;
  const hill = new THREE.SphereGeometry(1, 20, 12);
  const layers = [
    { z: -30, color: '#9ee08a', r: [10, 16], y: -6, step: 14 },
    { z: -70, color: '#b7d8f5', r: [22, 34], y: -14, step: 30 },
  ];
  for (const L of layers) {
    const mat = new THREE.MeshToonMaterial({ color: L.color, gradientMap: gradient });
    for (let x = -40, i = 0; x < w + 60; x += L.step, i++) {
      const r = L.r[0] + ((i * 37) % 10) / 10 * (L.r[1] - L.r[0]);
      const m = new THREE.Mesh(hill, mat);
      m.scale.set(r * 1.4, r, r * 0.6);
      m.position.set(x, L.y, L.z);
      group.add(m);
    }
  }
  scene.add(group);
  return group;
}
