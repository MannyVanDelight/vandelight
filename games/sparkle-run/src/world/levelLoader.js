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

// Per-world colours. meadow = World 1, cave = World 2 (Glimmer Caves), candy = World 3 (Candy Cliffs).
// light: hemisphere, sun, fill, rim intensities and sky colour for main.js.
export const THEMES = {
  meadow: {
    earth: { h: 0.03, hd: -0.06, s: 0.5, l: 0.64 }, grass: { h: 0.28, s: 0.62, l: 0.4 }, drip: '#7fcf5f', tuft: '#68c34f',
    flowers: ['#ff8fc0', '#fff07a', '#ffffff', '#c7a6ff', '#ffb36b'], flowerGlow: 0, shroom: '#ff7f9e', shroomGlow: 0,
    pebbles: ['#9fe8ff', '#ffc6e6', '#e9c9b5'], chasm: ['#7a5aa0', '#1d1233'], bramble: '#9b6bd6',
    light: { hemi: 0.85, sun: 1.5, fill: 1.1, rim: 1.1, bg: '#a9dcff', ground: '#9fc77f' },
  },
  cave: {
    earth: { h: 0.72, hd: 0.04, s: 0.28, l: 0.5 }, grass: { h: 0.47, s: 0.55, l: 0.42 }, drip: '#4fd1c5', tuft: '#3fb3a8',
    flowers: ['#7ff0ff', '#c9a2ff', '#ff9fd6', '#9fffe0'], flowerGlow: 0.8, shroom: '#59e3ff', shroomGlow: 1.1,
    pebbles: ['#7ff0ff', '#e0a6ff', '#9c8fc0'], chasm: ['#3a2a6a', '#06030f'], bramble: '#5b7bd6',
    light: { hemi: 0.55, sun: 0.7, fill: 0.9, rim: 1.3, bg: '#1d1538', ground: '#3b2f66' },
  },
  // Cake cliffs: pink sponge with cream layers, white icing on top, sprinkles
  candy: {
    earth: { h: 0.94, hd: 0.04, s: 0.55, l: 0.76 }, strata: 0.06, grass: { h: 0.93, s: 0.35, l: 0.93 }, drip: '#ffffff', tuft: '#ff6fa5',
    flowers: ['#ff5c8a', '#ffe066', '#7fe08a', '#6fc8ff', '#b98cff'], flowerGlow: 0, shroom: '#ff7aa2', shroomGlow: 0,
    pebbles: ['#6fc8ff', '#ffe066', '#7fe08a'], chasm: ['#c0608f', '#3a1030'], bramble: '#7a2a4a',
    light: { hemi: 0.9, sun: 1.4, fill: 1.1, rim: 1.0, bg: '#ffd6ec', ground: '#ffc2dc' },
  },
  // Rainbow Castle: pale lilac stone blocks with a cream walkway on top
  castle: {
    earth: { h: 0.74, hd: 0.02, s: 0.22, l: 0.78 }, strata: 0.05, grass: { h: 0.12, s: 0.5, l: 0.9 }, drip: '#fff1d6', tuft: '#ffd6ec',
    flowers: ['#ff7aa2', '#ffe066', '#7fe08a', '#6fc8ff', '#b98cff'], flowerGlow: 0.2, shroom: '#ff9fd6', shroomGlow: 0.6,
    pebbles: ['#ffe066', '#b9a2ff', '#ffffff'], chasm: ['#7a6ab0', '#1d1538'], bramble: '#6a3f8f',
    light: { hemi: 0.75, sun: 1.1, fill: 1.0, rim: 1.2, bg: '#8f7fc8', ground: '#d9cdf0' },
  },
  // Heart of the Sky: warm rosy rock, bright spring grass, flowers in every colour
  heart: {
    earth: { h: 0.95, hd: 0.02, s: 0.45, l: 0.72 }, strata: 0.05, grass: { h: 0.32, s: 0.6, l: 0.62 }, drip: '#9fe08a', tuft: '#b8f0a0',
    flowers: ['#ff5c8a', '#ffd93d', '#4fc3f7', '#9b7bff', '#ff9f43'], flowerGlow: 0.2, shroom: '#ff9fd0', shroomGlow: 0.3,
    pebbles: ['#ffd8e8', '#ffe8c8', '#e8d8ff'], chasm: ['#ffc8e0', '#d8a8ff'], bramble: '#8a4a7a',
    light: { hemi: 1.15, sun: 1.25, fill: 0.9, rim: 1.1, bg: '#ffd8e8', ground: '#ffe8d0' },
  },
  // Storm's Eye: dark slate rock, silver-blue grass bent by the wind, little yellow flowers
  storm: {
    earth: { h: 0.7, hd: 0.02, s: 0.12, l: 0.4 }, strata: 0.06, grass: { h: 0.58, s: 0.25, l: 0.62 }, drip: '#9ab0d0', tuft: '#b0c4e0',
    flowers: ['#ffe04a', '#ffffff', '#9ab0ff'], flowerGlow: 0.4, shroom: '#ffe04a', shroomGlow: 0.8,
    pebbles: ['#7a7a9a', '#5a5a7a', '#9a9ab8'], chasm: ['#2a2a40', '#08081a'], bramble: '#4a3a5a',
    light: { hemi: 0.8, sun: 0.9, fill: 1.0, rim: 1.3, bg: '#5a5a80', ground: '#4a4a66' },
  },
  // Starlight Garden: pale blue moon rock, glowing teal moss, flowers that shine
  starlight: {
    earth: { h: 0.65, hd: 0.03, s: 0.25, l: 0.55 }, strata: 0.05, grass: { h: 0.47, s: 0.6, l: 0.55 }, drip: '#5ae0d0', tuft: '#8af0e0',
    flowers: ['#fff27a', '#ff9fe0', '#9fe0ff', '#ffffff'], flowerGlow: 1.0, shroom: '#9fe0ff', shroomGlow: 1.0,
    pebbles: ['#c8d8ff', '#e0e8ff', '#9fb0e0'], chasm: ['#2a2a6a', '#05051a'], bramble: '#8a6ad8',
    light: { hemi: 0.75, sun: 0.9, fill: 1.0, rim: 1.4, bg: '#3a3a8a', ground: '#5a6ab0' },
  },
  // Toybox Tower: warm wooden floorboards with a bright teal rug on top, little toys for flowers
  toybox: {
    earth: { h: 0.08, hd: 0.02, s: 0.45, l: 0.55 }, strata: 0.06, grass: { h: 0.48, s: 0.55, l: 0.55 }, drip: '#4ac8c0', tuft: '#6ad8d0',
    flowers: ['#ff6a6a', '#ffd04a', '#4ab0ff', '#6ad86a'], flowerGlow: 0, shroom: '#ffd04a', shroomGlow: 0.6,
    pebbles: ['#ff6a6a', '#ffd04a', '#4ab0ff'], chasm: ['#8a5a3a', '#3a2010'], bramble: '#5a4a6a',
    light: { hemi: 0.95, sun: 1.3, fill: 1.1, rim: 1.0, bg: '#ffe0b0', ground: '#d8a870' },
  },
  // Dreamy Clouds: pink and lilac cloud fluff, soft yellow stars for flowers
  dream: {
    earth: { h: 0.85, hd: 0.03, s: 0.45, l: 0.84 }, strata: 0.04, grass: { h: 0.82, s: 0.5, l: 0.93 }, drip: '#ffe0fa', tuft: '#f4e0ff',
    flowers: ['#fff4a0', '#ffffff', '#bfe0ff'], flowerGlow: 0.5, shroom: '#ffb8f0', shroomGlow: 0.6,
    pebbles: ['#ffd8f4', '#e0d8ff', '#ffffff'], chasm: ['#b8a0e8', '#6a50a8'], bramble: '#8a5ab0',
    light: { hemi: 0.95, sun: 1.1, fill: 1.1, rim: 1.2, bg: '#d8c0f0', ground: '#ffe0fa' },
  },
  // Silver Lake: pale silver-grey stone, blue-green lawn, white and blue flowers
  lake: {
    earth: { h: 0.6, hd: 0.03, s: 0.15, l: 0.5 }, strata: 0.05, grass: { h: 0.45, s: 0.4, l: 0.5 }, drip: '#7fc8b0', tuft: '#8fd8c0',
    flowers: ['#ffffff', '#bfe0ff', '#fff4a0'], flowerGlow: 0.6, shroom: '#bfe0ff', shroomGlow: 0.8,
    pebbles: ['#c8d0e0', '#a8b8d0', '#e8ecf4'], chasm: ['#2a4a6a', '#05101a'], bramble: '#5a8aaa',
    light: { hemi: 0.75, sun: 0.95, fill: 0.9, rim: 1.3, bg: '#8aa8d8', ground: '#5a7a8a' },
  },
  // Sleepy Ghost Manor: grey-violet stone, a soft purple lawn, pale glowing flowers
  manor: {
    earth: { h: 0.72, hd: 0.03, s: 0.15, l: 0.32 }, strata: 0.06, grass: { h: 0.75, s: 0.25, l: 0.45 }, drip: '#8a7ab0', tuft: '#9a8ac0',
    flowers: ['#e8e0ff', '#bfe0ff', '#ffb3d9'], flowerGlow: 0.8, shroom: '#c8b8ff', shroomGlow: 0.9,
    pebbles: ['#5a5070', '#7a7090', '#4a4060'], chasm: ['#2a2040', '#08050f'], bramble: '#6a4a8a',
    light: { hemi: 0.65, sun: 0.8, fill: 0.95, rim: 1.4, bg: '#3a3060', ground: '#3a3050' },
  },
  // Ember Hills: dark red-brown rock, dry orange grass, glowing ember flowers
  ember: {
    earth: { h: 0.03, hd: 0.02, s: 0.35, l: 0.3 }, strata: 0.08, grass: { h: 0.08, s: 0.55, l: 0.5 }, drip: '#c86a3a', tuft: '#d88a4a',
    flowers: ['#ffd04a', '#ff8a3a', '#ff5a5a'], flowerGlow: 0.9, shroom: '#ffb04a', shroomGlow: 1.0,
    pebbles: ['#5a3a30', '#7a4a3a', '#3a2a28'], chasm: ['#ff6a2a', '#5a1a0a'], bramble: '#ff6a3a',
    light: { hemi: 0.7, sun: 1.0, fill: 0.85, rim: 1.4, bg: '#8a4a5a', ground: '#6a3a2a' },
  },
  // Starsand Desert: warm golden sandstone, sandy top, little desert flowers
  desert: {
    earth: { h: 0.09, hd: 0.02, s: 0.45, l: 0.6 }, strata: 0.08, grass: { h: 0.11, s: 0.55, l: 0.74 }, drip: '#e8c890', tuft: '#9fbf5a',
    flowers: ['#ff9fd6', '#fff27a', '#ff8a5a'], flowerGlow: 0.3, shroom: '#ffb36a', shroomGlow: 0.6,
    pebbles: ['#c89a58', '#e8c890', '#a87a40'], chasm: ['#6a4a3a', '#1a100a'], bramble: '#4f9f4a',
    light: { hemi: 0.8, sun: 1.15, fill: 0.8, rim: 1.1, bg: '#ffd8a8', ground: '#c8a070' },
  },
  // Firefly Marsh: dark peat, soft green moss, reeds and pink lilies
  marsh: {
    earth: { h: 0.09, hd: 0.03, s: 0.28, l: 0.3 }, grass: { h: 0.27, s: 0.42, l: 0.42 }, drip: '#5f9f4a', tuft: '#6faf4a',
    flowers: ['#ffb3d9', '#fff27a', '#ffffff'], flowerGlow: 0.5, shroom: '#fff27a', shroomGlow: 0.8,
    pebbles: ['#6f7f5a', '#8f9f6a', '#5a6a4a'], chasm: ['#1a3a2a', '#05100a'], bramble: '#6a5a2f',
    light: { hemi: 0.65, sun: 0.85, fill: 0.9, rim: 1.3, bg: '#3a4a5a', ground: '#3a5a3a' },
  },
  // Moonrise Observatory: dark blue-grey stone, silvery moss, glowing night flowers
  moon: {
    earth: { h: 0.65, hd: 0.03, s: 0.2, l: 0.34 }, strata: 0.06, grass: { h: 0.6, s: 0.25, l: 0.6 }, drip: '#c8d8ff', tuft: '#9fb8e8',
    flowers: ['#fff4a0', '#bfe0ff', '#e0c8ff'], flowerGlow: 0.8, shroom: '#bfe0ff', shroomGlow: 0.9,
    pebbles: ['#8fa0c0', '#c8d8ff', '#fff4a0'], chasm: ['#1a1a40', '#05050f'], bramble: '#6a4faf',
    light: { hemi: 0.65, sun: 0.8, fill: 0.95, rim: 1.4, bg: '#2a2a5a', ground: '#3a4060' },
  },
  // Tinker Gardens: rich garden soil, neat green lawn, bright flowers
  tinker: {
    earth: { h: 0.07, hd: 0.02, s: 0.35, l: 0.42 }, strata: 0.06, grass: { h: 0.3, s: 0.55, l: 0.5 }, drip: '#7fd06a', tuft: '#5fbf5a',
    flowers: ['#ff7aa2', '#ffd04a', '#7fb8ff'], flowerGlow: 0.15, shroom: '#ffb04a', shroomGlow: 0.25,
    pebbles: ['#e0b050', '#c9a050', '#a07020'], chasm: ['#6a4a2a', '#2a1a0a'], bramble: '#5a3a6a',
    light: { hemi: 0.95, sun: 1.35, fill: 1.0, rim: 1.0, bg: '#bfe8ff', ground: '#f0f8e0' },
  },
  // Bubble Lagoon: warm sand with pale sand on top, pink coral flowers
  lagoon: {
    earth: { h: 0.11, hd: 0.02, s: 0.45, l: 0.68 }, strata: 0.06, grass: { h: 0.13, s: 0.55, l: 0.86 }, drip: '#fff4d6', tuft: '#7fd88a',
    flowers: ['#ff7aa2', '#ffb36b', '#c9a2ff'], flowerGlow: 0.15, shroom: '#ff8fb8', shroomGlow: 0.25,
    pebbles: ['#fff4e0', '#ffd6a0', '#9fe8ff'], chasm: ['#2f9fd0', '#0f3a6a'], bramble: '#d04a7a',
    light: { hemi: 0.95, sun: 1.35, fill: 1.0, rim: 1.0, bg: '#9fe8ff', ground: '#fff0d0' },
  },
  // Frosty Peaks: blue-grey rock with deep snow on top
  frost: {
    earth: { h: 0.6, hd: 0.02, s: 0.18, l: 0.62 }, strata: 0.05, grass: { h: 0.58, s: 0.25, l: 0.97 }, drip: '#ffffff', tuft: '#dff2ff',
    flowers: ['#bfeaff', '#ffffff', '#c9b8ff'], flowerGlow: 0.2, shroom: '#9fdcff', shroomGlow: 0.3,
    pebbles: ['#bfeaff', '#ffffff', '#8fa6c0'], chasm: ['#5a78a8', '#14203a'], bramble: '#5a6fa8',
    light: { hemi: 0.9, sun: 1.3, fill: 1.1, rim: 1.1, bg: '#bfe0ff', ground: '#eef6ff' },
  },
  // Cloud Kingdom: soft white cloud ground with a sky-blue shadow underneath
  clouds: {
    earth: { h: 0.58, hd: 0.02, s: 0.45, l: 0.86 }, strata: 0.04, grass: { h: 0.6, s: 0.2, l: 0.98 }, drip: '#ffffff', tuft: '#e6f4ff',
    flowers: ['#ffe066', '#ff9fd6', '#9fdcff', '#ffffff'], flowerGlow: 0, shroom: '#9fdcff', shroomGlow: 0,
    pebbles: ['#9fdcff', '#ffe066', '#ffffff'], chasm: ['#7fb8f0', '#3a6ab0'], bramble: '#7a5ab0',
    light: { hemi: 0.95, sun: 1.4, fill: 1.1, rim: 1.0, bg: '#9fd6ff', ground: '#e6f4ff' },
  },
  // Whispering Woods: dark loam, moss on top, glowing blue flowers and mushrooms
  woods: {
    earth: { h: 0.05, hd: 0.03, s: 0.32, l: 0.36 }, grass: { h: 0.36, s: 0.45, l: 0.34 }, drip: '#3f8f5f', tuft: '#4fa070',
    flowers: ['#7fd8ff', '#b9a2ff', '#9fffe0', '#fff4a0'], flowerGlow: 0.7, shroom: '#7fd8ff', shroomGlow: 0.9,
    pebbles: ['#8fa0c0', '#b9a2ff', '#6f8f7f'], chasm: ['#2a2050', '#06030f'], bramble: '#7a4faf',
    light: { hemi: 0.6, sun: 0.85, fill: 0.9, rim: 1.4, bg: '#3d3a70', ground: '#2f4a3f' },
  },
};
export const themeOf = (level) => THEMES[level.theme] || THEMES.meadow;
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
  const T = themeOf(level);

  // ---- Earth: one box per horizontal run, coloured by world height ----
  const earth = [];
  const earthCol = (c, x, y, z) => {
    const depth = Math.min(1.4, Math.max(0, 1 - y / 12));
    c.setHSL(T.earth.h + depth * T.earth.hd + Math.sin(y * 1.7 + x * 0.15) * 0.006, T.earth.s - depth * 0.12, T.earth.l - depth * 0.2);
    // soft strata bands
    c.offsetHSL(0, 0, Math.sin(y * 3.1 + Math.sin(x * 0.4)) * (T.strata || 0.018));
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
        c.set(T.chasm[0]).lerp(new THREE.Color(T.chasm[1]), k);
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
        c.setHSL(T.grass.h + Math.sin(gx * 0.3) * 0.015, T.grass.s, T.grass.l + (gy - (y + 0.71)) * 0.22 + (gz > 0 ? 0.03 : -0.04));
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
  const dripMesh = inst(new THREE.SphereGeometry(1, 10, 8), mat(T.drip, { roughness: 0.75, emissive: T.flowerGlow ? T.drip : '#000000', emissiveIntensity: T.flowerGlow * 0.3 }), drips, (o, [x, y, z, r]) => {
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
  if (peb) pebbles.forEach(([, , k], i) => peb.setColorAt(i, col.set(k < 0.2 ? T.pebbles[0] : k < 0.35 ? T.pebbles[1] : T.pebbles[2]).offsetHSL(0, 0, (k - 0.5) * 0.08)));

  // ---- Flowers, tufts and mushrooms on top surfaces (mostly behind the play plane) ----
  const flowers = [], tufts = [], shrooms = [];
  tops.forEach(([x, y], i) => {
    if (world.get(x, y) === HAZARD) return;
    const r = rnd(x * 3.3 + y * 17);
    const zBack = -0.8 - rnd(x + y * 9) * 3.5;
    if (r < 0.5) flowers.push([x + rnd(x * 2 + y) , y + 0.1, zBack, i]);
    if (rnd(x * 9 + y) < 0.35) flowers.push([x + rnd(x * 4 + y), y + 0.1, FRONT - 0.15, i + 7]);
    if (r > 0.45) tufts.push([x + rnd(x + 1), y + 0.1, -0.6 - rnd(x * 7) * 4]);
    if (r > (T.shroomGlow ? 0.8 : 0.93)) shrooms.push([x + 0.5, y + 0.1, -2.5 - rnd(x) * 2]);
  });
  const petal = inst(T.flowerGlow ? new THREE.OctahedronGeometry(1, 0) : new THREE.SphereGeometry(1, 8, 6),
    mat('#ffffff', { roughness: 0.6, emissive: '#ffffff', emissiveIntensity: T.flowerGlow * 0.35, flatShading: !!T.flowerGlow }), flowers, (o, [x, y, z, k]) => {
    const s = 0.1 + rnd(k) * 0.07; o.position.set(x, y + 0.22 + rnd(k * 3) * 0.15, z); o.scale.set(s, s * 0.7, s);
  });
  if (petal) flowers.forEach(([, , , k], i) => petal.setColorAt(i, col.set(T.flowers[Math.floor(rnd(k * 5) * T.flowers.length)])));
  inst(new THREE.ConeGeometry(0.09, 0.5, 5), mat(T.tuft, { roughness: 0.8 }), tufts.flatMap(t => [[...t, -0.3], [...t, 0], [...t, 0.3]]), (o, [x, y, z, a]) => {
    o.position.set(x + a * 0.25, y + 0.2, z); o.rotation.set(0, 0, a * 0.8); o.scale.set(1, 0.7 + Math.abs(a), 1);
  });
  inst(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(T.shroom, { roughness: 0.5, emissive: T.shroom, emissiveIntensity: T.shroomGlow }), shrooms, (o, [x, y, z]) => {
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
  inst(new THREE.IcosahedronGeometry(0.42, 1), mat(T.bramble, { roughness: 0.7, flatShading: true }), brambles, (o, [x, y]) => {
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
const SKIES = {
  meadow: { top: '#5cbcff', mid: '#a9dcff', horizon: '#ffe6f2', fog: '#d9ecff', mtn: ['#9fb4ea', '#8fa6e0'], cap: '#ffffff',
    hills: ['#79c96a', '#93cf98'], trees: ['#ff9ccc', '#7fd36a', '#ffc27a', '#b9a2ff'], trunk: '#c9926b', bush: ['#79c95f', '#a2dd6e'] },
  // Candy Cliffs: strawberry ice-cream mountains with cream tops, pink and peach hills, gumdrop trees, candy canes
  candy: { top: '#7cc4ff', mid: '#ffc8e6', horizon: '#fff0d6', fog: '#ffe2f0', mtn: ['#f7a8d0', '#e99ac8'], cap: '#fff6e6',
    hills: ['#ffb3d1', '#ffd3ae'], trees: ['#ff5c8a', '#7fe08a', '#ffe066', '#6fc8ff', '#b98cff'], trunk: '#ffffff', bush: ['#ffc2e0', '#bff0d6'], canes: true },
  // Rainbow Castle: above the clouds, under the Grumble Storm; towers just behind the path
  castle: { top: '#3d3478', mid: '#8f7fc8', horizon: '#ffd6ec', fog: '#b9a8e0', fogNear: 40, fogFar: 200, mtn: ['#ffffff', '#f4ecff'], cap: '#ffffff',
    hills: ['#ffffff', '#f4ecff'], trees: ['#ff9fd6', '#b9a2ff'], trunk: '#ffffff', bush: ['#ffffff', '#f4ecff'], towers: true, sun: false, cloud: '#8a80b8', noCastle: true, stormSky: true },
  // Heart of the Sky: a golden sunrise after the storm, the castle far away
  heart: { top: '#ff9fcf', mid: '#ffc8b0', horizon: '#fff0c0', fog: '#ffe0d8', fogNear: 45, fogFar: 220, mtn: ['#e8b8e0', '#f0c8e8'], cap: '#ffffff',
    hills: ['#b8e8a0', '#c8f0b0'], trees: ['#ff9fd6', '#ffd36b', '#9fd8ff'], trunk: '#ffffff', bush: ['#b8e8a0', '#ffd8f0'], sun: true, cloud: '#ffffff' },
  // Storm's Eye: a dark swirling storm all around, a calm bright eye far above
  storm: { top: '#2a2a50', mid: '#5a5a88', horizon: '#a8a0c8', fog: '#5a5878', fogNear: 35, fogFar: 180, mtn: ['#3a3a5a', '#444466'], cap: '#8a8ab0',
    hills: ['#3a3a58', '#454566'], trees: ['#5a5a80', '#6a6a90'], trunk: '#3a3a50', bush: ['#3a3a58', '#454566'], stormSky: true, vortex: true, sun: false, cloud: '#6a6890', noCastle: true },
  // Starlight Garden: deep space blue, a starfield, pastel planets with rings, glowing flower trees
  starlight: { top: '#0e0e3a', mid: '#3a3a8a', horizon: '#9a8ae0', fog: '#3a3a7a', fogNear: 40, fogFar: 200, mtn: ['#3a3a7a', '#44448a'], cap: '#c8d8ff',
    hills: ['#3a4a8a', '#44559a'], trees: ['#ff9fe0', '#9fe0ff', '#fff27a'], trunk: '#c8d8ff', bush: ['#3a4a8a', '#4a5aa0'], starfield: true, planets: true, sun: false, cloud: '#8a8ad8', noCastle: true },
  // Toybox Tower: a warm nursery sky, giant toy blocks, a ball and the block tower behind
  toybox: { top: '#6ab0ff', mid: '#ffd8a8', horizon: '#fff4d8', fog: '#ffe8c8', mtn: ['#ffb8a0', '#ffc8b0'], cap: '#fff4e0',
    hills: ['#ffd8a0', '#ffe0b8'], trees: ['#ff8a8a', '#8ad0ff', '#ffe08a'], trunk: '#c8a070', bush: ['#ffd8a0', '#ffe8c0'], toys: true, noCastle: true },
  // Dreamy Clouds: a pink and lilac dream sky full of stars, cloud hills all around
  dream: { top: '#6a5ac8', mid: '#d8a8e8', horizon: '#ffe0f0', fog: '#e8c8f0', fogNear: 40, fogFar: 200, mtn: ['#ffffff', '#f8e8ff'], cap: '#ffffff',
    hills: ['#fff0fa', '#f0e0ff'], trees: ['#ffd8f4', '#e0d8ff', '#fff4c0'], trunk: '#ffffff', bush: ['#fff0fa', '#f4e8ff'], starfield: true, sun: false, cloud: '#ffffff', noCastle: true },
  // Silver Lake: a soft blue twilight over a still lake, the nearly full Moon above, birches on the shore
  lake: { top: '#2a3a7a', mid: '#7a9ad0', horizon: '#e0e8ff', fog: '#9ab0d8', fogNear: 40, fogFar: 200, mtn: ['#5a6a9a', '#6a7aaa'], cap: '#ffffff',
    hills: ['#4a7a7a', '#558a85'], trees: ['#8fbfa0', '#9fcfb0', '#a8d8c0'], trunk: '#f0f0f0', bush: ['#5a8a7a', '#6a9a8a'], lake: true, starfield: true, sun: false, cloud: '#c8d0f0', noCastle: true },
  // Sleepy Ghost Manor: a purple night, a pale Moon, the old manor with warm windows on the hill
  manor: { top: '#1a1440', mid: '#4a3a80', horizon: '#a890d0', fog: '#3a3060', fogNear: 30, fogFar: 160, mtn: ['#2a2448', '#322a55'], cap: '#8a80b0',
    hills: ['#3a3460', '#433c6a'], trees: ['#2a2440', '#33294a'], trunk: '#2a2030', bush: ['#3a3058', '#433865'], manor: true, starfield: true, fireflies: true, sun: false, cloud: '#7a70a8', noCastle: true },
  // Ember Hills: a smoky orange sky, dark hills and a big friendly volcano puffing steam
  ember: { top: '#4a2a4a', mid: '#c85a4a', horizon: '#ffb06a', fog: '#a85a50', fogNear: 30, fogFar: 170, mtn: ['#4a2a2a', '#5a3030'], cap: '#ff8a4a',
    hills: ['#5a3a30', '#6a4035'], trees: ['#c86a2a', '#d88a3a'], trunk: '#3a2a20', bush: ['#8a4a2a', '#9a5a30'], volcano: true, sun: false, cloud: '#e8a08a', noCastle: true },
  // Starsand Desert: a golden evening, rolling dunes, cacti, the first stars and the pale Moon
  desert: { top: '#5a5aa0', mid: '#f0a080', horizon: '#ffe0a0', fog: '#f0c8a0', fogNear: 40, fogFar: 200, mtn: ['#d8a070', '#e8b880'], cap: '#f8d8a8',
    hills: ['#e8c080', '#f0cc90'], trees: ['#4f9f4a', '#5faf55'], trunk: '#4f9f4a', bush: ['#9fbf5a', '#afcf6a'], cacti: true, starfield: true, sun: false, cloud: '#f8c8b0', noCastle: true },
  // Firefly Marsh: a warm dusk over the marsh, willows and fireflies
  marsh: { top: '#3a3a70', mid: '#8a6aa0', horizon: '#ffb98a', fog: '#6a6a80', fogNear: 30, fogFar: 160, mtn: ['#4a5a6a', '#55657a'], cap: '#8a9aaa',
    hills: ['#3f6a4a', '#4a7a55'], trees: ['#4f8a4a', '#5f9a5a', '#3f7a4a'], trunk: '#4a3a2a', bush: ['#4f7a45', '#5f8a50'], forest: true, fireflies: true, sun: false, cloud: '#a08ab0', noCastle: true },
  // Moonrise Observatory: a starry night, a big pale Moon, the observatory dome on the hill
  moon: { top: '#141440', mid: '#3a3a80', horizon: '#9a8fd0', fog: '#2a2a60', fogNear: 30, fogFar: 170, mtn: ['#2a2f5a', '#323866'], cap: '#c8d8ff',
    hills: ['#2a3a5a', '#34466a'], trees: ['#3a5a8a', '#4a6a9a'], trunk: '#3a3050', bush: ['#3a5a7a', '#4a6a8a'], fireflies: true, sun: false, cloud: '#6a6aa0', starfield: true, observatory: true, noCastle: true },
  // Tinker Gardens: soft sky, green hills, clockwork gears turning in the distance
  tinker: { top: '#6ab8ff', mid: '#bfe4ff', horizon: '#fff0d8', fog: '#dff0ff', mtn: ['#8fc89a', '#a0d4a8'], cap: '#c8e8c0',
    hills: ['#8fd88a', '#7fcf7a'], trees: ['#4faf5a', '#5fbf6a'], trunk: '#7a5a3a', bush: ['#5fcf6a', '#7fdf7a'], gears: true, noCastle: true },
  // Bubble Lagoon: bright sky over a turquoise sea, palm trees, rising bubbles
  lagoon: { top: '#3fa8ff', mid: '#9fe0ff', horizon: '#fff4e0', fog: '#cff0ff', mtn: ['#7fc8a8', '#9fd8b8'], cap: '#9fd8b8',
    hills: ['#ffe8b8', '#ffd89a'], trees: ['#3faa5a', '#4fbf6a'], trunk: '#a0704a', bush: ['#5fcf7a', '#7fdf8a'], palms: true, sea: true, noCastle: true },
  // Frosty Peaks: icy blue sky, tall snowy mountains, snowy pines, falling snow
  frost: { top: '#5f9fe8', mid: '#bfe0ff', horizon: '#f4f8ff', fog: '#e0eeff', mtn: ['#9fb8dc', '#b8cce8'], cap: '#ffffff',
    hills: ['#f4f8ff', '#e2ecf8'], trees: ['#3f7a6a', '#4f8f7a'], trunk: '#6a4a3a', bush: ['#ffffff', '#e8f2ff'], pines: true, snow: true, noCastle: true },
  // Cloud Kingdom: a bright sky, cloud mountains and hills, kites on the wind
  clouds: { top: '#3fa8ff', mid: '#9fd6ff', horizon: '#fff4e0', fog: '#d6ecff', mtn: ['#ffffff', '#eef6ff'], cap: '#ffffff',
    hills: ['#ffffff', '#e6f2ff'], trees: ['#ffffff', '#fff4c0', '#ffd6ec'], trunk: '#ffffff', bush: ['#ffffff', '#eaf4ff'], kites: true, noCastle: true },
  // Whispering Woods: a dusky purple sky, tall dark trees close behind, fireflies
  woods: { top: '#26245a', mid: '#6b5aa6', horizon: '#f4b6c6', fog: '#4a4680', fogNear: 30, fogFar: 160, mtn: ['#3d3a70', '#35325f'], cap: '#8a7fc0',
    hills: ['#2f5a4a', '#3c4f6a'], trees: ['#2f7a5a', '#3b8f6a', '#4a6fa0', '#5a4f90'], trunk: '#4a3328', bush: ['#2f6a50', '#3f7f5f'], forest: true, fireflies: true, sun: false, cloud: '#9d8fd0' },
};

// Red-and-white stripes for candy canes
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ff4f7a';
  for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i + 14 + 64, 64); g.lineTo(i + 64, 64); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 1);
  return t;
}

export function buildBackdrop(scene, level) {
  if (level.theme === 'cave') return buildCaveBackdrop(scene, level);
  let P = SKIES[level.theme] || SKIES.meadow;
  // A dark level outside the caves: the same land at night
  if (level.dark) P = { ...P, top: '#07061a', mid: '#15123a', horizon: '#2a2050', fog: '#0b0920', fogNear: 18, fogFar: 100, sun: false, cloud: '#3a3466' };
  const [W] = level.size;
  const group = new THREE.Group();
  const horizon = new THREE.Color(P.horizon);

  // Sky dome with a soft sun glow
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.top) }, mid: { value: new THREE.Color(P.mid) }, bot: { value: horizon }, sun: { value: new THREE.Vector3(-0.35, 0.35, -1).normalize() } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `#define SUNK ${P.sun === false ? '0.25' : '1.0'}
      uniform vec3 top, mid, bot, sun; varying vec3 v;
      void main(){ float h = v.y; vec3 c = mix(bot, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.6, h));
        float s = max(dot(normalize(v), sun), 0.); c += SUNK * vec3(1.,.93,.78) * (pow(s, 600.) * 1.2 + pow(s, 12.) * 0.25);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  scene.userData.sky = sky;
  scene.fog = new THREE.Fog(P.fog, P.fogNear ?? 50, P.fogFar ?? 230);

  const m = (c, o) => mat(c, o);

  // Far mountains (fade into the fog)
  const mtn = new THREE.ConeGeometry(1, 1, 7, 1);
  for (let x = -80, i = 0; x < W + 120; x += 26 + rnd(i) * 20, i++) {
    const h = 22 + rnd(i * 3) * 20;
    const o = new THREE.Mesh(mtn, m(P.mtn[i % 2], { flatShading: true }));
    o.scale.set(h * 1.1, h, h * 0.6); o.position.set(x, -14 + h / 2, -175 - rnd(i * 7) * 20); o.rotation.y = rnd(i) * 2;
    group.add(o);
    const cap = new THREE.Mesh(mtn, m(P.cap, { flatShading: true }));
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
  // (it comes a little closer with every world, and the Grumble Storm hangs
  // over it until World 5)
  const wn = Math.min(5, level.world || 1);
  castle.position.set(W * 0.75, 4, -132 + wn * 8); castle.scale.setScalar(1.1 + wn * 0.2);
  if (!P.noCastle) group.add(castle);
  if (wn < 5) {
    const storm = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: '#5d547f', transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), sm);
      const s = 5 + rnd(i * 13) * 5;
      p.scale.set(s * 1.5, s * 0.8, s); p.position.set((i - 4) * 6 + rnd(i) * 3, rnd(i * 3) * 4, rnd(i * 5) * 4);
      storm.add(p);
    }
    const bolt = new THREE.Mesh(new THREE.ConeGeometry(1.2, 9, 4), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false }));
    bolt.rotation.z = Math.PI + 0.3; bolt.position.set(-4, -6, 3); storm.add(bolt);
    storm.position.set(W * 0.75 + 22, 58 + wn * 2, -140 + wn * 8);
    group.add(storm); scene.userData.stormBolt = bolt;
  }

  // Rainbow arc behind the castle
  ['#ff7aa2', '#ffb35c', '#ffe066', '#7fe08a', '#6fd0ff', '#a98bff'].forEach((c, i) => {
    const a = new THREE.Mesh(new THREE.TorusGeometry(70 - i * 3, 1.5, 6, 60, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    a.position.set(W * 0.75, -10, -170); group.add(a);
  });

  // Rolling hills in two layers, with lollipop trees
  const hill = new THREE.SphereGeometry(1, 28, 14);
  const layers = [
    { z: -32, c: P.hills[0], r: [9, 15], y: -5, step: 13, trees: true },
    { z: -62, c: P.hills[1], r: [18, 28], y: -12, step: 24 },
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
        const t = new THREE.Mesh(trunk, m(P.trunk)); t.scale.y = 2.4; t.position.set(tx, ty + 1.1, L.z + 2); group.add(t);
        const tc = P.trees[Math.floor(rnd(i * 9) * P.trees.length)];
        const top = new THREE.Mesh(treeTop, m(tc)); top.scale.set(1.8, 1.6, 1.6); top.position.set(tx, ty + 3.2, L.z + 2); group.add(top);
      }
    }
  }

  // Near-back bushes just behind the play area
  const bush = new THREE.SphereGeometry(1, 14, 10);
  for (let x = 2, i = 0; x < W; x += 5 + rnd(i) * 6, i++) {
    const b = new THREE.Mesh(bush, m(i % 3 ? P.bush[0] : P.bush[1]));
    const s = 0.8 + rnd(i * 3) * 0.7;
    b.scale.set(s * 1.4, s, s); b.position.set(x, 2.4, -6.5 - rnd(i) * 2);
    group.add(b);
  }

  // Candy canes stuck in the hills
  if (P.canes) {
    const tex = stripeTexture(), caneMat = mat('#ffffff', { map: tex, roughness: 0.35 });
    class Cane extends THREE.Curve {
      getPoint(t, out = new THREE.Vector3()) {
        if (t < 0.7) return out.set(0, (t / 0.7) * 8, 0);
        const a = ((t - 0.7) / 0.3) * Math.PI;   // the hook
        return out.set(-1.2 + Math.cos(a) * 1.2, 8 + Math.sin(a) * 1.2, 0);
      }
    }
    const caneGeo = new THREE.TubeGeometry(new Cane(), 40, 0.38, 10, false);
    for (let x = 8, i = 0; x < W + 20; x += 22 + rnd(i * 3) * 18, i++) {
      const c = new THREE.Mesh(caneGeo, caneMat);
      const s = 0.8 + rnd(i * 7) * 0.6;
      c.scale.setScalar(s); c.position.set(x, -3, -22 - rnd(i * 5) * 16); c.rotation.set(0, rnd(i) * 0.8 - 0.4, (rnd(i * 2) - 0.5) * 0.25);
      group.add(c);
    }
  }

  // Rainbow Castle: towers with pointed roofs and banners behind the path,
  // and the Grumble Storm hanging low over everything
  // Moonrise Observatory: a field of stars, a big pale Moon and the domed observatory far behind
  if (P.starfield) {
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(i * 1.7) * (W + 160) - 80; pos[i * 3 + 1] = 12 + rnd(i * 2.9) * 70; pos[i * 3 + 2] = -60 - rnd(i * 4.3) * 40; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    group.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff8e0', size: 0.5, sizeAttenuation: true, fog: false })));
    const moonM = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: '#e8e4d0', fog: false }));
    moonM.position.set(W * 0.6, 46, -95); group.add(moonM);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: '#c8c0ff', transparent: true, opacity: 0.18, fog: false }));
    halo.position.set(W * 0.6, 46, -96); group.add(halo);
  }
  if (P.observatory) {
    const dm = m('#d8dcf0'), bm = m('#6a6a9a');
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 6, 20), bm);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 8, 10), m('#c9a050'));
    base.position.set(W * 0.75, 3, -45); dome.position.set(W * 0.75, 6, -45); scope.position.set(W * 0.75 + 2, 10, -45); scope.rotation.z = -0.7;
    group.add(base, dome, scope);
  }
  // Storm's Eye: great rings of storm cloud far behind, round the bright calm eye
  if (P.vortex) {
    for (let k = 0; k < 4; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(30 + k * 16, 5 + k, 8, 40), new THREE.MeshBasicMaterial({ color: ['#4a4870', '#55537a', '#605e88', '#6a6890'][k], fog: false, transparent: true, opacity: 0.85 }));
      ring.position.set(W * 0.5, 50, -150 - k * 8); ring.rotation.x = -0.25; group.add(ring);
    }
    const eye = new THREE.Mesh(new THREE.CircleGeometry(24, 32), new THREE.MeshBasicMaterial({ color: '#d8d0f0', fog: false }));
    eye.position.set(W * 0.5, 50, -175); group.add(eye);
  }
  // Starlight Garden: two pastel planets, one with a ring
  if (P.planets) {
    const pl = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 18), new THREE.MeshBasicMaterial({ color: '#ff9fd0', fog: false })); pl.position.set(W * 0.3, 40, -170); group.add(pl);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(22, 1.6, 4, 48), new THREE.MeshBasicMaterial({ color: '#ffe0f4', fog: false, transparent: true, opacity: 0.7 })); ring.position.copy(pl.position); ring.rotation.x = 1.25; ring.rotation.y = 0.3; group.add(ring);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: '#9fe8d8', fog: false })); p2.position.set(W * 0.75, 52, -160); group.add(p2);
  }
  // Toybox Tower: giant toy blocks, a beach ball and the tall block tower far behind
  if (P.toys) {
    const cols = ['#ff6a6a', '#ffd04a', '#4ab0ff', '#6ad86a', '#c88aff'];
    for (let x = -20, i = 0; x < W + 40; x += 22 + rnd(i * 7) * 14, i++) {
      const n = 1 + Math.floor(rnd(i * 3) * 3), s = 3 + rnd(i * 5) * 2;
      for (let k = 0; k < n; k++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), m(cols[(i + k) % cols.length]));
        b.position.set(x + (k % 2) * s * 0.3, -1 + s / 2 + k * s, -26 - rnd(i) * 8); b.rotation.y = (rnd(i + k) - 0.5) * 0.6; group.add(b);
      }
      if (rnd(i * 11) < 0.35) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 12), m(cols[(i + 2) % cols.length])); ball.position.set(x + 9, 1.2, -22); group.add(ball);
        const band = new THREE.Mesh(new THREE.TorusGeometry(2.21, 0.25, 6, 24), m('#ffffff')); band.position.copy(ball.position); band.rotation.y = 0.6; group.add(band);
      }
    }
    for (let k = 0; k < 9; k++) {   // the Toybox Tower
      const b = new THREE.Mesh(new THREE.BoxGeometry(8 - k * 0.4, 6, 8 - k * 0.4), m(cols[k % cols.length]));
      b.position.set(W * 0.75, 2 + k * 6, -90); b.rotation.y = k * 0.25; group.add(b);
    }
  }
  // Silver Lake: a wide still lake behind the path that mirrors the sky
  if (P.lake) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(W + 200, 80), new THREE.MeshStandardMaterial({ color: '#8ab0e8', metalness: 0.8, roughness: 0.12, emissive: '#3a5a9a', emissiveIntensity: 0.25 }));
    water.rotation.x = -Math.PI / 2; water.position.set(W / 2, -1.2, -48); group.add(water);
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(14, 60), new THREE.MeshBasicMaterial({ color: '#fff8e0', transparent: true, opacity: 0.25, fog: false }));
    glint.rotation.x = -Math.PI / 2; glint.position.set(W * 0.6, -1.1, -60); group.add(glint);
  }
  // Sleepy Ghost Manor: the old house on the hill, with glowing windows and a crooked tower
  if (P.manor) {
    const wm = m('#2a2440'), win = new THREE.MeshBasicMaterial({ color: '#ffd88a', fog: false });
    const hx = W * 0.5, hz = -70;
    const main = new THREE.Mesh(new THREE.BoxGeometry(30, 16, 8), wm); main.position.set(hx, 8, hz); group.add(main);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(19, 9, 4), wm); roof.rotation.y = Math.PI / 4; roof.position.set(hx, 20.5, hz); roof.scale.z = 0.4; group.add(roof);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 26, 12), wm); tower.position.set(hx + 15, 13, hz + 1); tower.rotation.z = 0.05; group.add(tower);
    const tcap = new THREE.Mesh(new THREE.ConeGeometry(4, 7, 12), wm); tcap.position.set(hx + 15.7, 29, hz + 1); tcap.rotation.z = 0.15; group.add(tcap);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
      if ((r * 5 + c) % 3 === 1) continue;
      const wnd = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3), win); wnd.position.set(hx - 11 + c * 5.5, 5 + r * 6, hz + 4.05); group.add(wnd);
    }
    const tw = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), win); tw.position.set(hx + 15.2, 22, hz + 4.1); group.add(tw);
  }
  // Ember Hills: a big volcano far behind with a glowing top and slow steam clouds
  if (P.volcano) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(38, 40, 24, 1, true), m('#4a2a2a'));
    cone.position.set(W * 0.55, 8, -110); group.add(cone);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 2, 20), new THREE.MeshBasicMaterial({ color: '#ff8a3a', fog: false }));
    glow.position.set(W * 0.55, 27.5, -110); group.add(glow);
    for (let i = 0; i < 5; i++) {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(5 + i * 1.5, 12, 10), new THREE.MeshBasicMaterial({ color: '#e8d8d0', transparent: true, opacity: 0.5 - i * 0.07, fog: false }));
      sm.position.set(W * 0.55 + i * 4, 33 + i * 6, -112); group.add(sm);
    }
  }
  // Starsand Desert: tall cacti with round arms dotted over the dunes
  if (P.cacti) {
    const cm = m('#4f9f4a');
    for (let i = 0; i < Math.ceil(W / 14); i++) {
      const c = new THREE.Group(), h = 2.5 + rnd(i * 5.1) * 3;
      const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, h, 4, 10), cm); trunk.position.y = h / 2 + 0.4; c.add(trunk);
      for (const sd of [-1, 1]) if (rnd(i * 3.3 + sd) > 0.3) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2, 4, 8), cm); arm.position.set(sd * 0.85, h * 0.6 + 0.6, 0); c.add(arm);
        const elbow = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.5, 4, 8), cm); elbow.rotation.z = Math.PI / 2; elbow.position.set(sd * 0.5, h * 0.6, 0); c.add(elbow);
      }
      c.position.set(i * 14 + rnd(i * 7.7) * 8 - 10, -0.5, -14 - rnd(i * 2.2) * 16); group.add(c);
    }
  }
  // Tinker Gardens: big brass gears turning slowly behind the path
  if (P.gears) {
    const gm = m('#c9a050'), dm = m('#8a6a3a');
    for (let x = 6, i = 0; x < W + 20; x += 14 + rnd(i * 11) * 12, i++) {
      const R = 2 + rnd(i * 5) * 3, z = -12 - rnd(i * 3) * 16, y = 4 + rnd(i * 7) * 8;
      const gear = new THREE.Group();
      gear.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.35, 6, 28), gm));
      const n = Math.round(R * 5);
      for (let k = 0; k < n; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.5), gm); const a = k / n * Math.PI * 2; t.position.set(Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0); t.rotation.z = a; gear.add(t); }
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(R * 2, 0.35, 0.3), gm); sp.rotation.z = k * Math.PI / 3; gear.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 10), dm); hub.rotation.x = Math.PI / 2; gear.add(hub);
      gear.position.set(x, y, z);
      const sp = (i % 2 ? 1 : -1) * (0.25 + rnd(i * 13) * 0.3);
      gear.onBeforeRender = () => {};
      gear.children[0].onBeforeRender = () => { gear.rotation.z = performance.now() / 1000 * sp; };
      group.add(gear);
    }
  }
  // Bubble Lagoon: a turquoise sea at the horizon and palm trees behind the path
  if (P.sea) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(W + 400, 200), new THREE.MeshBasicMaterial({ color: '#3fc8e0' }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, -0.5, -120); group.add(sea);
  }
  if (P.palms) {
    const tm = m('#a0704a'), lm = m('#3faa5a'), cm = m('#7a4a2a');
    const seg = new THREE.CylinderGeometry(0.22, 0.28, 1, 6), leaf = new THREE.ConeGeometry(0.5, 3.2, 4), nut = new THREE.SphereGeometry(0.22, 6, 5);
    for (let x = -4, i = 0; x < W + 20; x += 7 + rnd(i * 13) * 9, i++) {
      const z = -6 - rnd(i * 3) * 14, h = 5 + rnd(i * 5) * 3, lean = (rnd(i * 7) - 0.5) * 0.5;
      const top = new THREE.Vector3(x + lean * h, 2.5 + h, z);
      for (let j = 0; j < h; j++) {
        const s = new THREE.Mesh(seg, tm); s.position.set(x + lean * (j + 0.5), 2.5 + j + 0.5, z); s.rotation.z = -lean; group.add(s);
      }
      for (let k = 0; k < 6; k++) {
        const l = new THREE.Mesh(leaf, lm); const a = k / 6 * Math.PI * 2;
        l.scale.set(1, 1, 0.25); l.position.set(top.x + Math.cos(a) * 1.3, top.y - 0.2, z + Math.sin(a) * 1.3);
        l.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2 - Math.PI / 2 * Math.sign(Math.cos(a) || 1) * 0.2); group.add(l);
      }
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(nut, cm); c.position.set(top.x + (k - 1) * 0.3, top.y - 0.5, z + 0.3); group.add(c); }
    }
  }
  // Frosty Peaks: snowy pine trees behind the path and slow falling snow
  if (P.pines) {
    const pm = m('#3f7a6a'), sm = m('#ffffff'), tm = m('#6a4a3a');
    const cone = new THREE.ConeGeometry(1, 1, 8), trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 6);
    for (let x = -4, i = 0; x < W + 20; x += 5 + rnd(i * 17) * 7, i++) {
      const z = -7 - rnd(i * 3) * 14, h = 4 + rnd(i * 5) * 4, s = 0.8 + rnd(i * 7) * 0.5;
      const t = new THREE.Mesh(trunkG, tm); t.scale.set(s, 1.2, s); t.position.set(x, 2.4, z); group.add(t);
      for (let j = 0; j < 3; j++) {
        const c = new THREE.Mesh(cone, pm); c.scale.set(s * (1.9 - j * 0.5), h * 0.45, s * (1.9 - j * 0.5));
        c.position.set(x, 3 + h * 0.25 + j * h * 0.25, z); group.add(c);
        const cap = new THREE.Mesh(cone, sm); cap.scale.set(s * (1.2 - j * 0.32), h * 0.18, s * (1.2 - j * 0.32));
        cap.position.set(x, 3 + h * 0.25 + j * h * 0.25 + h * 0.15, z); group.add(cap);
      }
    }
  }
  if (P.snow) {
    const n = Math.round(W * 2.5), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(i * 3.3) * (W + 20) - 10; pos[i * 3 + 1] = rnd(i * 5.1) * 30; pos[i * 3 + 2] = -2 - rnd(i * 7.7) * 20; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flakes = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.18, transparent: true, opacity: 0.85, depthWrite: false }));
    flakes.onBeforeRender = () => { flakes.position.y = -((performance.now() / 1000) * 1.2 % 30); };
    const flakes2 = flakes.clone(); flakes2.position.y = 30;
    flakes2.onBeforeRender = () => { flakes2.position.y = 30 - ((performance.now() / 1000) * 1.2 % 30); };
    group.add(flakes, flakes2);
  }
  // Cloud Kingdom: kites with ribbon tails dancing in the wind behind the path
  if (P.kites) {
    const cols = ['#ff7aa2', '#ffe066', '#7fe08a', '#6fc8ff', '#b98cff', '#ffb35c'];
    const kg = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 1), new THREE.Vector2(0.65, 0), new THREE.Vector2(0, -1.4), new THREE.Vector2(-0.65, 0)]));
    for (let x = 4, i = 0; x < W + 20; x += 16 + rnd(i * 11) * 14, i++) {
      const k = new THREE.Group();
      const body = new THREE.Mesh(kg, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
      k.add(body);
      for (let j = 0; j < 4; j++) {
        const bow = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.18), new THREE.MeshBasicMaterial({ color: cols[(i + j + 2) % cols.length], side: THREE.DoubleSide }));
        bow.position.set(Math.sin(j * 1.3) * 0.25, -1.8 - j * 0.7, 0); k.add(bow);
      }
      const z = -18 - rnd(i * 5) * 20;
      k.position.set(x, 16 + rnd(i * 3) * 10, z); k.rotation.z = -0.3 + rnd(i * 7) * 0.6; k.scale.setScalar(1.2 + rnd(i * 2) * 0.8);
      group.add(k);
    }
  }
  if (P.towers) {
    const stone = m('#efe6ff'), roofs = ['#ff9fd6', '#b98cff', '#6fc8ff', '#ffb35c'].map(c => m(c));
    const tg = new THREE.CylinderGeometry(1, 1.05, 1, 14), rg = new THREE.ConeGeometry(1, 1, 14), bg = new THREE.PlaneGeometry(1, 1.6);
    for (let x = -6, i = 0; x < W + 20; x += 14 + rnd(i * 13) * 10, i++) {
      const z = -26 - rnd(i * 3) * 22, h = 9 + rnd(i * 5) * 9, r = 1.5 + rnd(i * 7) * 1.0;
      const t = new THREE.Mesh(tg, stone); t.scale.set(r, h, r); t.position.set(x, -3 + h / 2, z); group.add(t);
      const c = new THREE.Mesh(rg, roofs[i % roofs.length]); c.scale.set(r * 1.3, r * 2.4, r * 1.3); c.position.set(x, -3 + h + r * 1.2, z); group.add(c);
      const win = new THREE.Mesh(new THREE.CircleGeometry(r * 0.32, 12), new THREE.MeshBasicMaterial({ color: '#ffe8a0' }));
      win.scale.setScalar(0.7); win.position.set(x, -3 + h * 0.8, z + r + 0.02); group.add(win);
      const ban = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: ['#ff7aa2', '#ffe066', '#7fe08a', '#6fd0ff', '#a98bff'][i % 5], side: THREE.DoubleSide }));
      ban.scale.setScalar(r * 0.5); ban.position.set(x, -3 + h * 0.55, z + r + 0.05); group.add(ban);
    }
    // a long wall between the towers
    const wall2 = new THREE.Mesh(new THREE.BoxGeometry(W + 60, 6, 2), stone); wall2.position.set(W / 2, 0, -24); group.add(wall2);
  }
  if (P.stormSky && !level.calm) {
    const sm = new THREE.MeshBasicMaterial({ color: '#4d4570', transparent: true, opacity: 0.9, fog: false });
    for (let x = -40, i = 0; x < W + 60; x += 14, i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), sm);
      const s = 9 + rnd(i * 17) * 7;
      p.scale.set(s * 1.6, s * 0.6, s); p.position.set(x, 44 + rnd(i * 3) * 6, -60 - rnd(i * 5) * 30); group.add(p);
    }
  }

  // Whispering Woods: tall trunks with dark round canopies just behind the path,
  // and fireflies that drift and blink
  const flies = [];
  if (P.forest) {
    const tr = new THREE.CylinderGeometry(0.7, 1.1, 1, 9), crown = new THREE.SphereGeometry(1, 14, 10);
    const tm = m(P.trunk), cms = P.trees.map(c => m(c));
    for (let x = -10, i = 0; x < W + 20; x += 6 + rnd(i * 11) * 7, i++) {
      const z = -9 - rnd(i * 3) * 18, h = 22 + rnd(i * 5) * 14, s = 0.8 + rnd(i * 7) * 0.8;
      const t = new THREE.Mesh(tr, tm); t.scale.set(s, h, s); t.position.set(x, -2 + h / 2, z); group.add(t);
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(crown, cms[(i + k) % cms.length]);
        const r = 4 + rnd(i * 17 + k) * 3;
        c.scale.set(r * 1.2, r * 0.8, r); c.position.set(x + (k - 1) * 3, h - 3 + rnd(i + k) * 3, z - 1); group.add(c);
      }
    }
  }
  if (P.fireflies) {
    const fg = new THREE.SphereGeometry(0.09, 6, 4);
    for (let i = 0; i < Math.round(W / 3); i++) {
      const f = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#fff4a0', transparent: true, fog: false }));
      f.userData = { x: rnd(i * 3.1) * W, y: 4 + rnd(i * 5.3) * 9, z: -1.5 - rnd(i * 7.7) * 8, ph: rnd(i) * 6.28 };
      f.position.set(f.userData.x, f.userData.y, f.userData.z);
      group.add(f); flies.push(f);
    }
  }

  // Drifting clouds at several depths
  const clouds = [];
  const puff = new THREE.SphereGeometry(1, 16, 12), cmat = m(P.cloud || '#ffffff', { roughness: 1, emissive: P.cloud || '#ffffff', emissiveIntensity: 0.35 });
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
      if (flies.length) {
        const t = performance.now() / 1000;
        for (const f of flies) {
          const u = f.userData;
          f.position.set(u.x + Math.sin(t * 0.5 + u.ph) * 1.2, u.y + Math.sin(t * 0.8 + u.ph * 2) * 0.6, u.z);
          f.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2 + u.ph * 3));
        }
      }
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > W + 50) c.position.x = -40;
      }
    },
  };
}

// ---- Glimmer Caves backdrop: a deep cavern with glowing crystals ----
function buildCaveBackdrop(scene, level) {
  const [W, H] = level.size;
  const group = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: level.dark   // Mushroom Dark: a much darker cave
      ? { top: { value: new THREE.Color('#030208') }, mid: { value: new THREE.Color('#0a0718') }, bot: { value: new THREE.Color('#141029') } }
      : { top: { value: new THREE.Color('#0b0720') }, mid: { value: new THREE.Color('#231a4a') }, bot: { value: new THREE.Color('#3d2f6e') } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, bot; varying vec3 v;
      void main(){ float h = v.y; vec3 c = mix(bot, mid, smoothstep(-0.1, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.5, h)); gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  scene.userData.sky = sky;
  scene.fog = level.dark ? new THREE.Fog('#07051a', 22, 120) : new THREE.Fog('#2a2052', 40, 190);

  // Cavern walls far back: big rock lumps, and a ceiling of hanging stalactites
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const rockMat = (c) => mat(c, { flatShading: true, roughness: 0.9 });
  for (let x = -60, i = 0; x < W + 80; x += 18 + rnd(i) * 14, i++) {
    const r = 16 + rnd(i * 3) * 14;
    const o = new THREE.Mesh(rock, rockMat(i % 2 ? '#4a3b80' : '#3f3270'));
    o.scale.set(r * 1.3, r, r * 0.6); o.position.set(x, -6, -90 - rnd(i * 5) * 30); o.rotation.set(rnd(i), rnd(i * 2), 0);
    group.add(o);
  }
  const cone = new THREE.ConeGeometry(1, 1, 6);
  for (let x = -40, i = 0; x < W + 60; x += 3 + rnd(i * 7) * 5, i++) {
    const z = -12 - rnd(i * 3) * 60, h = 4 + rnd(i) * 10;
    const o = new THREE.Mesh(cone, rockMat(z < -40 ? '#3a2d68' : '#4d3f88'));
    o.scale.set(1 + h * 0.18, h, 1 + h * 0.18); o.rotation.x = Math.PI;
    o.position.set(x, H + 3 - h / 2 + rnd(i * 9) * 3 + (-z) * 0.05, z);
    group.add(o);
  }

  // Glowing crystal clusters at several depths
  const crystal = new THREE.OctahedronGeometry(1, 0);
  const glow = ['#7ff0ff', '#c9a2ff', '#ff9fd6', '#9fffe0'];
  for (let x = -20, i = 0; x < W + 40; x += 6 + rnd(i * 11) * 10, i++) {
    const z = -8 - rnd(i * 13) * 45, c = glow[i % glow.length];
    const cm = mat(c, { emissive: c, emissiveIntensity: level.dark ? 0.35 : 0.9, flatShading: true, roughness: 0.2 });
    const n = 2 + Math.floor(rnd(i) * 3);
    for (let j = 0; j < n; j++) {
      const o = new THREE.Mesh(crystal, cm), s = 0.6 + rnd(i * 5 + j) * 1.4;
      o.scale.set(s * 0.45, s * 1.4, s * 0.45);
      o.position.set(x + j * 0.9 - n * 0.4, 1 + s * 0.8 + (-z) * 0.04, z);
      o.rotation.z = (j - n / 2) * 0.35;
      group.add(o);
    }
  }

  // Floating light motes
  const N = 220, pos = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = rnd(i * 3) * (W + 40) - 20; pos[i * 3 + 1] = rnd(i * 5) * (H + 6); pos[i * 3 + 2] = -2 - rnd(i * 7) * 40;
    seeds.push(rnd(i * 9) * 6.28);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#bff6ff', size: 0.25, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(motes);

  scene.add(group);
  let t = 0;
  return {
    update(dt, camX) {
      sky.position.x = camX; t += dt;
      for (let i = 0; i < N; i++) pos[i * 3 + 1] += Math.sin(t * 0.8 + seeds[i]) * dt * 0.25;
      geo.attributes.position.needsUpdate = true;
    },
  };
}
