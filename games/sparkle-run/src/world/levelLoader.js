// Loads a level JSON (handover §8 format) and builds its look.
// Collision still uses the tile grid, but the visuals hide it: solid tiles are
// merged into smooth land masses with soft rounded grass tops, a height-based
// colour gradient, embedded pebbles, flowers and tufts. One-way platforms are
// puffy clouds. Static meshes are merged / instanced to keep draw calls low.

import * as THREE from '../../lib/three.module.min.js';
import { TileWorld, SOLID, ONEWAY, HAZARD } from '../physics.js';

export async function loadLevel(id) {
  const res = await fetch(`levels/${id}.json`);
  if (!res.ok) throw new Error(`Level ${id} not found`);
  return res.json();
}

const FRONT = 0.9, BACK = -5;          // land depth (z)
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

// Merge non-indexed geometries that each carry a colour attribute.
function merge(geos) {
  const parts = geos.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

function paint(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(tmp, p.getX(i), p.getY(i), p.getZ(i)); c.set([tmp.r, tmp.g, tmp.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

// A rounded slab: rounded-rectangle profile extruded along z with a soft bevel.
function slab(w, h, depth, r) {
  const s = new THREE.Shape();
  r = Math.min(r, h / 2, w / 2);
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function buildLevel(level) {
  const world = new TileWorld(level);
  const group = new THREE.Group();
  const W = world.w, H = world.h;
  const solid = (x, y) => world.get(x, y) === SOLID && x >= 0 && x < W;

  // ---- Earth: one box per horizontal run, coloured by world height ----
  const earth = [];
  const earthCol = (c, x, y, z) => {
    const depth = Math.min(1.4, Math.max(0, 1 - y / 12));
    c.setHSL(0.03 - depth * 0.06 + Math.sin(y * 1.7 + x * 0.15) * 0.006, 0.5 - depth * 0.12, 0.64 - depth * 0.2);
    // soft strata bands
    c.offsetHSL(0, 0, Math.sin(y * 3.1 + Math.sin(x * 0.4)) * 0.018);
    if (z < FRONT - 0.01) c.offsetHSL(0, 0, -0.07);   // sides/top slightly darker than the face
  };
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (!solid(x, y)) { x++; continue; }
      const x0 = x; while (x < W && solid(x, y)) x++;
      const g = new THREE.BoxGeometry(x - x0, 1, FRONT - BACK);
      g.translate((x0 + x) / 2, y + 0.5, (FRONT + BACK) / 2);
      earth.push(paint(g, earthCol));
    }
  }
  // Ground continues below the bottom of the screen, so the land looks deep
  // and pits read as real holes rather than more meadow behind.
  const DEEP = -14;
  const colTop = (x) => { let y = 0; while (solid(x, y)) y++; return y; };
  {
    let x = 0;
    while (x < W) {
      if (!solid(x, 0)) { x++; continue; }
      const x0 = x; while (x < W && solid(x, 0)) x++;
      const g = new THREE.BoxGeometry(x - x0, -DEEP, FRONT - BACK);
      g.translate((x0 + x) / 2, DEEP / 2, (FRONT + BACK) / 2);
      earth.push(paint(g, earthCol));
    }
  }
  // Pits: a dark, deep back wall between the cliff faces
  const chasm = [];
  {
    let x = 0;
    while (x < W) {
      if (solid(x, 0)) { x++; continue; }
      const x0 = x; while (x < W && !solid(x, 0)) x++;
      const top = Math.max(colTop(x0 - 1), colTop(x)) - 0.05;
      const g = new THREE.PlaneGeometry(x - x0, top - DEEP, 1, 8);
      g.translate((x0 + x) / 2, (top + DEEP) / 2, BACK + 0.05);
      chasm.push(paint(g, (c, gx, gy) => {
        const k = Math.max(0, Math.min(1, (top - gy) / 7));
        c.set('#7a5aa0').lerp(new THREE.Color('#1d1233'), k);
      }));
    }
  }
  if (chasm.length) group.add(new THREE.Mesh(merge(chasm), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));

  const earthMesh = new THREE.Mesh(merge(earth), mat('#ffffff', { vertexColors: true }));
  group.add(earthMesh);

  // ---- Grass: rounded slabs on every exposed top run ----
  const grass = [], drips = [], tops = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (!(solid(x, y) && !solid(x, y + 1))) { x++; continue; }
      const x0 = x; while (x < W && solid(x, y) && !solid(x, y + 1)) x++;
      const overL = solid(x0 - 1, y) ? 0 : 0.14, overR = solid(x, y) ? 0 : 0.14;
      const w = x - x0 + overL + overR;
      const g = slab(w, 0.42, FRONT - BACK + 0.1, 0.2);
      g.translate((x0 + x) / 2 + (overR - overL) / 2, y + 0.71, (FRONT + BACK) / 2);
      grass.push(paint(g, (c, gx, gy, gz) => {
        c.setHSL(0.28 + Math.sin(gx * 0.3) * 0.015, 0.62, 0.4 + (gy - (y + 0.71)) * 0.22 + (gz > 0 ? 0.03 : -0.04));
      }));
      for (let tx = x0; tx < x; tx++) tops.push([tx, y + 1]);
      // grass drips hanging over the front edge
      for (let tx = x0; tx < x; tx++) if (rnd(tx * 7 + y) < 0.55) drips.push([tx + 0.2 + rnd(tx + y * 3) * 0.6, y + 0.42, FRONT + 0.08, 0.13 + rnd(tx * 2 + y) * 0.1]);
    }
  }
  group.add(new THREE.Mesh(merge(grass), mat('#ffffff', { vertexColors: true, roughness: 0.75 })));

  const tmp = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, material, items, place) => {
    if (!items.length) return null;
    const m = new THREE.InstancedMesh(geo, material, items.length);
    items.forEach((it, i) => { place(tmp, it, i); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
    group.add(m); return m;
  };
  const dripMesh = inst(new THREE.SphereGeometry(1, 10, 8), mat('#7fcf5f', { roughness: 0.75 }), drips, (o, [x, y, z, r]) => {
    o.position.set(x, y, z); o.scale.set(r * 1.2, r * 1.5, r); o.rotation.set(0, 0, 0);
  });
  void dripMesh;

  // ---- Pebbles and crystals set into the earth's front face ----
  const pebbles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y) || !solid(x, y + 1) || !solid(x, y + 2)) continue;
    if (rnd(x * 13 + y * 7) < 0.16) pebbles.push([x + 0.2 + rnd(x + y) * 0.6, y + 0.2 + rnd(x * 3 + y) * 0.6, rnd(x * 5 + y * 11)]);
  }
  const peb = inst(new THREE.IcosahedronGeometry(1, 1), mat('#ffffff', { roughness: 0.6 }), pebbles, (o, [x, y, k]) => {
    o.position.set(x, y, FRONT); o.scale.set(0.16 + k * 0.12, 0.12 + k * 0.08, 0.08); o.rotation.set(0, 0, k * 3);
  });
  if (peb) pebbles.forEach(([, , k], i) => peb.setColorAt(i, col.set(k < 0.2 ? '#9fe8ff' : k < 0.35 ? '#ffc6e6' : '#e9c9b5').offsetHSL(0, 0, (k - 0.5) * 0.08)));

  // ---- Flowers, tufts and mushrooms on top surfaces (mostly behind the play plane) ----
  const flowers = [], tufts = [], shrooms = [];
  tops.forEach(([x, y], i) => {
    if (world.get(x, y) === HAZARD) return;
    const r = rnd(x * 3.3 + y * 17);
    const zBack = -0.8 - rnd(x + y * 9) * 3.5;
    if (r < 0.5) flowers.push([x + rnd(x * 2 + y) , y + 0.1, zBack, i]);
    if (rnd(x * 9 + y) < 0.35) flowers.push([x + rnd(x * 4 + y), y + 0.1, FRONT - 0.15, i + 7]);
    if (r > 0.45) tufts.push([x + rnd(x + 1), y + 0.1, -0.6 - rnd(x * 7) * 4]);
    if (r > 0.93) shrooms.push([x + 0.5, y + 0.1, -2.5 - rnd(x) * 2]);
  });
  const petal = inst(new THREE.SphereGeometry(1, 8, 6), mat('#ffffff', { roughness: 0.6 }), flowers, (o, [x, y, z, k]) => {
    const s = 0.1 + rnd(k) * 0.07; o.position.set(x, y + 0.22 + rnd(k * 3) * 0.15, z); o.scale.set(s, s * 0.7, s);
  });
  if (petal) flowers.forEach(([, , , k], i) => petal.setColorAt(i, col.set(['#ff8fc0', '#fff07a', '#ffffff', '#c7a6ff', '#ffb36b'][Math.floor(rnd(k * 5) * 5)])));
  inst(new THREE.ConeGeometry(0.09, 0.5, 5), mat('#68c34f', { roughness: 0.8 }), tufts.flatMap(t => [[...t, -0.3], [...t, 0], [...t, 0.3]]), (o, [x, y, z, a]) => {
    o.position.set(x + a * 0.25, y + 0.2, z); o.rotation.set(0, 0, a * 0.8); o.scale.set(1, 0.7 + Math.abs(a), 1);
  });
  inst(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ff7f9e', { roughness: 0.5 }), shrooms, (o, [x, y, z]) => {
    o.position.set(x, y + 0.35, z); o.scale.set(1, 0.8, 1);
  });
  inst(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 8), mat('#fff3e6'), shrooms, (o, [x, y, z]) => { o.position.set(x, y + 0.18, z); });

  // ---- One-way platforms: puffy clouds ----
  const puffs = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (world.get(x, y) !== ONEWAY) { x++; continue; }
      const x0 = x; while (x < W && world.get(x, y) === ONEWAY) x++;
      const n = (x - x0) * 2 + 1;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const edge = Math.sin(Math.PI * t);
        puffs.push([x0 + 0.1 + t * (x - x0 - 0.2), y + 0.62 + edge * 0.06, (rnd(i + x0) - 0.5) * 0.5, 0.3 + edge * 0.18 + rnd(i * 3 + y) * 0.08]);
        if (i % 2) puffs.push([x0 + t * (x - x0), y + 0.55, -0.9 - rnd(i) * 0.3, 0.42]);
      }
    }
  }
  const cloud = inst(new THREE.SphereGeometry(1, 16, 12), mat('#ffffff', { roughness: 0.95, emissive: '#e8e0ff', emissiveIntensity: 0.25 }), puffs, (o, [x, y, z, r]) => {
    o.position.set(x, y, z); o.scale.set(r * 1.25, r * 0.85, r * 1.1);
  });
  if (cloud) puffs.forEach(([, , , r], i) => cloud.setColorAt(i, col.set(r > 0.4 ? '#ffffff' : '#f6f0ff')));

  // ---- Brambles: round purple thorn bushes ----
  const brambles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (world.get(x, y) === HAZARD) brambles.push([x, y]);
  inst(new THREE.IcosahedronGeometry(0.42, 1), mat('#9b6bd6', { roughness: 0.7, flatShading: true }), brambles, (o, [x, y]) => {
    o.position.set(x + 0.5, y + 0.35, -0.1); o.scale.set(1.1, 0.85, 1.4);
  });
  const thorns = brambles.flatMap(([x, y], i) => Array.from({ length: 6 }, (_, j) => [x, y, j, i]));
  inst(new THREE.ConeGeometry(0.07, 0.3, 5), mat('#f0c8ff', { roughness: 0.5 }), thorns, (o, [x, y, j]) => {
    const a = -1.2 + (j % 3) * 1.2;
    o.position.set(x + 0.5 + Math.sin(a) * 0.42, y + 0.38 + Math.cos(a) * 0.32, j < 3 ? 0.35 : -0.5);
    o.rotation.set(0, 0, -a);
  });

  return { world, group };
}

// ---- Backdrop: sky, sun, far mountains, castle, rainbow, hills, trees, clouds ----
export function buildBackdrop(scene, level) {
  const [W] = level.size;
  const group = new THREE.Group();
  const horizon = new THREE.Color('#ffe6f2');

  // Sky dome with a soft sun glow
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#5cbcff') }, mid: { value: new THREE.Color('#a9dcff') }, bot: { value: horizon }, sun: { value: new THREE.Vector3(-0.35, 0.35, -1).normalize() } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, bot, sun; varying vec3 v;
      void main(){ float h = v.y; vec3 c = mix(bot, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.6, h));
        float s = max(dot(normalize(v), sun), 0.); c += vec3(1.,.93,.78) * (pow(s, 600.) * 1.2 + pow(s, 12.) * 0.25);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  scene.userData.sky = sky;
  scene.fog = new THREE.Fog('#d9ecff', 50, 230);

  const m = (c, o) => mat(c, o);

  // Far mountains (fade into the fog)
  const mtn = new THREE.ConeGeometry(1, 1, 7, 1);
  for (let x = -80, i = 0; x < W + 120; x += 26 + rnd(i) * 20, i++) {
    const h = 22 + rnd(i * 3) * 20;
    const o = new THREE.Mesh(mtn, m(i % 2 ? '#9fb4ea' : '#8fa6e0', { flatShading: true }));
    o.scale.set(h * 1.1, h, h * 0.6); o.position.set(x, -14 + h / 2, -175 - rnd(i * 7) * 20); o.rotation.y = rnd(i) * 2;
    group.add(o);
    const cap = new THREE.Mesh(mtn, m('#ffffff', { flatShading: true }));
    cap.scale.set(h * 0.34, h * 0.3, h * 0.2); cap.position.set(x, -14 + h * 0.85, o.position.z + 2); cap.rotation.y = o.rotation.y;
    group.add(cap);
  }

  // Rainbow Castle on the horizon
  const castle = new THREE.Group();
  const cm = m('#f3c6ea'), roof = m('#b48cff');
  [[-6, 14, 2.2], [6, 14, 2.2], [0, 22, 3], [-12, 9, 1.6], [12, 9, 1.6]].forEach(([x, h, r]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), cm); t.position.set(x, h / 2, 0); castle.add(t);
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, r * 2.6, 12), roof); c.position.set(x, h + r * 1.3, 0); castle.add(c);
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 3), cm); wall.position.y = 3.5; castle.add(wall);
  castle.position.set(W * 0.75, 4, -120); castle.scale.setScalar(1.3);
  group.add(castle);

  // Rainbow arc behind the castle
  ['#ff7aa2', '#ffb35c', '#ffe066', '#7fe08a', '#6fd0ff', '#a98bff'].forEach((c, i) => {
    const a = new THREE.Mesh(new THREE.TorusGeometry(70 - i * 3, 1.5, 6, 60, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    a.position.set(W * 0.75, -10, -170); group.add(a);
  });

  // Rolling hills in two layers, with lollipop trees
  const hill = new THREE.SphereGeometry(1, 28, 14);
  const layers = [
    { z: -32, c: '#79c96a', r: [9, 15], y: -5, step: 13, trees: true },
    { z: -62, c: '#93cf98', r: [18, 28], y: -12, step: 24 },
  ];
  const treeTop = new THREE.SphereGeometry(1, 14, 10), trunk = new THREE.CylinderGeometry(0.25, 0.35, 1, 8);
  for (const L of layers) {
    const hm = m(L.c);
    for (let x = -50, i = 0; x < W + 70; x += L.step, i++) {
      const r = L.r[0] + rnd(i * 37 + L.z) * (L.r[1] - L.r[0]);
      const o = new THREE.Mesh(hill, hm); o.scale.set(r * 1.5, r, r * 0.7); o.position.set(x, L.y, L.z);
      group.add(o);
      if (L.trees && rnd(i * 5) < 0.8) {
        const tx = x + (rnd(i) - 0.5) * r, ty = L.y + r * Math.sqrt(Math.max(0, 1 - ((tx - x) / (r * 1.5)) ** 2)) - 0.5;
        const t = new THREE.Mesh(trunk, m('#c9926b')); t.scale.y = 2.4; t.position.set(tx, ty + 1.1, L.z + 2); group.add(t);
        const tc = ['#ff9ccc', '#7fd36a', '#ffc27a', '#b9a2ff'][Math.floor(rnd(i * 9) * 4)];
        const top = new THREE.Mesh(treeTop, m(tc)); top.scale.set(1.8, 1.6, 1.6); top.position.set(tx, ty + 3.2, L.z + 2); group.add(top);
      }
    }
  }

  // Near-back bushes just behind the play area
  const bush = new THREE.SphereGeometry(1, 14, 10);
  for (let x = 2, i = 0; x < W; x += 5 + rnd(i) * 6, i++) {
    const b = new THREE.Mesh(bush, m(i % 3 ? '#79c95f' : '#a2dd6e'));
    const s = 0.8 + rnd(i * 3) * 0.7;
    b.scale.set(s * 1.4, s, s); b.position.set(x, 2.4, -6.5 - rnd(i) * 2);
    group.add(b);
  }

  // Drifting clouds at several depths
  const clouds = [];
  const puff = new THREE.SphereGeometry(1, 16, 12), cmat = m('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 });
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 4 + Math.floor(rnd(i) * 3);
    for (let j = 0; j < n; j++) {
      const p = new THREE.Mesh(puff, cmat);
      const s = 1.2 + rnd(i * 10 + j) * 1.3;
      p.scale.set(s * 1.3, s, s); p.position.set(j * 1.7 - n * 0.8, Math.sin(j / (n - 1) * Math.PI) * 1.1, rnd(j) - 0.5);
      c.add(p);
    }
    const z = -25 - rnd(i * 4) * 70;
    c.position.set(rnd(i * 2) * (W + 60) - 30, 16 + rnd(i * 6) * 12 + (-z) * 0.05, z);
    c.userData.speed = 0.3 + rnd(i * 8) * 0.5;
    group.add(c); clouds.push(c);
  }

  scene.add(group);
  return {
    update(dt, camX) {
      sky.position.x = camX;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > W + 50) c.position.x = -40;
      }
    },
  };
}
