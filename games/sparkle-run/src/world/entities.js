// Interactive objects: wishing-well checkpoints, springs, feather crystals
// (wing refills) and candy updrafts (World 3).
//
//   { "type": "updraft", "x": left tile, "y": base height, "w": width (2), "h": height (8) }
//   A column of warm pink sugar air. In the air inside it, Sparklemane floats up;
//   holding Jump makes her rise fast. At the top she glides out.

import * as THREE from '../../lib/three.module.min.js';
import { tuning, derived } from '../tuning.js';
import { SOLID, EMPTY, ONEWAY } from '../physics.js';

const rnd01 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function buildEntities(level, gradient, scene) {
  const toon = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
  const list = [];
  let spawn = { x: 2, y: 3 };

  for (const e of level.entities) {
    if (e.type === 'spawn') { spawn = { x: e.x + 0.5, y: e.y }; continue; }
    const g = new THREE.Group();
    g.position.set(e.x + 0.5, e.y, 0);
    const ent = { ...e, x: e.x + 0.5, mesh: g, t: 0 };

    if (e.type === 'checkpoint') {
      // Wishing well, set back a little so it never hides the unicorn
      g.position.z = -0.7;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.45, 14), toon('#d9d2e9'));
      stone.position.y = 0.22;
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), new THREE.MeshBasicMaterial({ color: '#7fd4ff' }));
      water.rotation.x = -Math.PI / 2; water.position.y = 0.46;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.45, 4), toon('#ff9cc4'));
      roof.position.y = 1.35; roof.rotation.y = Math.PI / 4;
      for (const x of [-0.36, 0.36]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), toon('#b98a64'));
        post.position.set(x, 0.85, 0); g.add(post);
      }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), toon('#ffe066', { emissive: '#000000' }));
      star.position.y = 1.85; star.visible = false;
      g.add(stone, water, roof, star);
      ent.star = star; ent.water = water; ent.active = false;
      ent.box = [e.x, e.y, e.x + 1, e.y + 3];
      if (e.float) {
        // Sky levels: the well rides on a little cloud, and flying past it at any height counts
        for (const [x, y, r] of [[-0.5, -0.1, 0.42], [0, -0.2, 0.55], [0.5, -0.1, 0.42]]) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), toon('#ffffff', { emissive: '#efe6ff', emissiveIntensity: 0.3 }));
          c.scale.set(r * 1.3, r * 0.75, r); c.position.set(x, y, 0); g.add(c);
        }
        ent.box = [e.x - 0.5, -20, e.x + 1.5, 200];
      }
    } else if (e.type === 'spring') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.9), toon('#8fb8d9'));
      base.position.y = 0.08;
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10, 1, true), toon('#c0c8d6', { side: THREE.DoubleSide }));
      coil.position.y = 0.3;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), toon('#ff6fa5'));
      pad.position.y = 0.5;
      g.add(base, coil, pad);
      ent.coil = coil; ent.pad = pad; ent.squish = 0;
      ent.box = [e.x + 0.05, e.y, e.x + 0.95, e.y + 0.6];
    } else if (e.type === 'dashCrystal') {      // a feather crystal: touch it to rest your wings
      g.position.x = e.x;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), toon('#7ff0ff', { emissive: '#1b6c7a' }));
      gem.scale.y = 1.4;
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }));
      g.add(gem, halo);
      ent.x = e.x; ent.gem = gem; ent.halo = halo; ent.cooldown = 0;
      ent.box = [e.x - 0.7, e.y - 0.7, e.x + 0.7, e.y + 0.7];   // (generous: easy to touch in flight)
    } else if (e.type === 'updraft') {
      const w = e.w ?? 2, h = e.h ?? 8;
      g.position.set(e.x + w / 2, e.y, -0.2);
      // a candy vent at the bottom (Whispering Woods: a mossy stump and a whirl of green air)
      const woods = level.theme === 'woods';
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.5, 0.35, 18), toon(woods ? '#6a4a35' : '#ff8fc0'));
      vent.position.y = 0.17;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(w * 0.42, 0.08, 8, 24), toon(woods ? '#5fc77a' : '#ffffff'));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.35;
      g.add(vent, rim);
      // the soft column of air
      const col = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.45, h, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: woods ? '#9fffc0' : '#ff9fd0', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
      col.position.y = h / 2;
      g.add(col);
      // rising rings of sugar air
      const rings = [];
      const rm = new THREE.MeshBasicMaterial({ color: woods ? '#c8f5a0' : '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
      for (let i = 0; i < 5; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(w * 0.36, 0.08, 6, 24), rm.clone());
        r.rotation.x = Math.PI / 2; r.userData.k = i / 5; g.add(r); rings.push(r);
      }
      ent.rings = rings; ent.h = h; ent.w = w;
      ent.box = [e.x + 0.15, e.y + 0.3, e.x + w - 0.15, e.y + h];
    } else if (e.type === 'zap') {       // Storm's Eye: a little thundercloud. It flickers, then a lightning bolt strikes straight down
      const h = e.h ?? 7;
      const cloud = new THREE.Group(); cloud.position.y = h;
      const cm = new THREE.MeshStandardMaterial({ color: '#9a9ac4', roughness: 0.9, emissive: '#ffe04a', emissiveIntensity: 0 });
      [[-0.5, 0, 0.55], [0.1, 0.15, 0.7], [0.65, 0, 0.5]].forEach(([x, y, r]) => { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), cm); c.position.set(x, y, 0); cloud.add(c); });
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, 0.2), new THREE.MeshBasicMaterial({ color: '#fff4a0', transparent: true, opacity: 0.95 }));
      bolt.position.y = h / 2; bolt.visible = false;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.0, h, 0.1), new THREE.MeshBasicMaterial({ color: '#ffe04a', transparent: true, opacity: 0.3, depthWrite: false }));
      glow.position.y = h / 2; glow.visible = false;
      const mark = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ color: '#ffe04a', transparent: true, opacity: 0, depthWrite: false }));
      mark.rotation.x = -Math.PI / 2; mark.position.y = 0.05;
      g.add(cloud, bolt, glow, mark); g.position.set(e.x + 0.5, e.y, 0);
      ent.cm = cm; ent.bolt = bolt; ent.glow = glow; ent.mark = mark; ent.t = (e.phase ?? 0) * (e.period ?? 3); ent.was = false;
      ent.box = [e.x + 0.2, e.y, e.x + 0.8, e.y + h];
    } else if (e.type === 'hopStar') {   // Starlight Garden: a floating star. Touch it in the air for a fresh jump (it comes back soon)
      const shape = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.22 : 0.5; i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: '#fff27a', emissive: '#ffcc33', emissiveIntensity: 0.7, roughness: 0.3 }));
      star.position.z = -0.12;
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), new THREE.MeshBasicMaterial({ color: '#fff8c0', transparent: true, opacity: 0.25, depthWrite: false }));
      halo.position.z = -0.2;
      g.add(halo, star); g.position.set(e.x + 0.5, e.y + 0.5, 0.2);
      ent.star = star; ent.halo = halo; ent.cx = e.x + 0.5; ent.cy = e.y + 0.5; ent.wait = 0;
    } else if (e.type === 'jack') {      // Toybox Tower: a jack-in-the-box. Stand on its lid: every few seconds it pops and throws you high
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.2), toon('#ff6a8a', { roughness: 0.5 }));
      box.position.y = -0.5;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.2, 1.22), toon('#ffe060')); stripe.position.y = -0.5;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 1.26), toon('#4ab0ff')); lid.position.y = 0.06;
      const pop = new THREE.Group();
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 10, 1, true), toon('#c0c8d8', { metalness: 0.6 })); coil.position.y = 0.5; pop.add(coil);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), toon('#fff0e0')); head.position.y = 1.2; pop.add(head);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 10), toon('#8a5aff')); hat.position.y = 1.7; pop.add(hat);
      for (const sd of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#2a2040' })); ey.position.set(sd * 0.13, 1.27, 0.34); pop.add(ey); }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), toon('#ff4a4a')); nose.position.set(0, 1.17, 0.38); pop.add(nose);
      pop.scale.y = 0.01; pop.visible = false;
      g.add(box, stripe, lid, pop); g.position.set(e.x + 0.5, e.y, 0);
      ent.lid = lid; ent.pop = pop; ent.t = (e.phase ?? 0) * (e.period ?? 3); ent.hit = false;
      ent.box = [e.x - 0.1, e.y - 0.1, e.x + 1.1, e.y + 1.4];
    } else if (e.type === 'flipOrb') {   // Dreamy Clouds: a dream bubble with an arrow. Touch it and gravity points that way
      const up = e.dir !== 'down';
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshStandardMaterial({ color: up ? '#ffb8f0' : '#b8d8ff', transparent: true, opacity: 0.55, roughness: 0.1, emissive: up ? '#c060b0' : '#4a7ac8', emissiveIntensity: 0.45 }));
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      arrow.rotation.z = up ? 0 : Math.PI;
      g.add(ball, arrow); g.position.set(e.x + 0.5, e.y + 0.6, 0.1);
      ent.ball = ball; ent.arrow = arrow; ent.up = up; ent.cx = e.x + 0.5; ent.cy = e.y + 0.6;
    } else if (e.type === 'mirror') {    // Silver Lake: a tall magic mirror. Run through it to flip between the sun side and the moon side
      const h = e.h ?? 3.2;
      const frame = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 28), toon('#e8d8a0', { metalness: 0.6, roughness: 0.3 }));
      frame.scale.set(0.7, h / 2, 1); frame.position.y = h / 2;
      const glass = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: '#d8e8ff', metalness: 0.9, roughness: 0.1, emissive: '#6a8acc', emissiveIntensity: 0.35, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
      glass.scale.set(0.68, h / 2 - 0.05, 1); glass.position.set(0, h / 2, -0.02);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#fff4a0' })); star.position.y = h + 0.3;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff8d0', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = h + 4.5;
      g.add(frame, glass, star, beam); g.position.set(e.x + 0.5, e.y, 0); ent.beam = beam;
      ent.glass = glass; ent.star = star; ent.cx = e.x + 0.5; ent.y0 = e.y; ent.h = h; ent.side = -1; ent.cool = 0;   // (Sparklemane starts on its left)
    } else if (e.type === 'sleepy') {    // Ghost Manor: a sleepy ghost you can stand on. It dozes off now and then (fades away), then wakes up
      const w = e.w ?? 3;
      g.position.set(e.x + w / 2, e.y, 0);
      const gm = new THREE.MeshStandardMaterial({ color: '#f4f0ff', roughness: 0.8, transparent: true, opacity: 0.9, emissive: '#a8a0d8', emissiveIntensity: 0.35 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.32, 1.5), gm); back.position.y = -0.16; g.add(back);
      for (let i = 0; i < w * 2; i++) { const tl = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 6), gm); tl.rotation.x = Math.PI; tl.position.set((i + 0.5) * 0.5 - w / 2, -0.6, 0); g.add(tl); }
      const zz = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 4, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#3a2a5a', transparent: true }));
      zz.position.set(0, -0.2, 0.77); zz.rotation.z = Math.PI; g.add(zz);
      ent.gm = gm; ent.tx = e.x; ent.ty = e.y - 1; ent.w = w; ent.solid = false; ent.t = (e.phase ?? 0) * (e.period ?? 4);
    } else if (e.type === 'fakeWall') {  // Ghost Manor: a see-through wall. It looks solid, but you can walk right through it
      const w = e.w ?? 2, h = e.h ?? 4;
      const wm = new THREE.MeshStandardMaterial({ color: e.color ?? '#6a5a8a', roughness: 0.9, transparent: true, opacity: 1 });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.9), wm);
      wall.position.set(e.x + w / 2, e.y + h / 2, 0); scene.add(wall);
      ent.wm = wm; ent.box = [e.x - 0.5, e.y - 0.5, e.x + w + 0.5, e.y + h + 0.5]; ent.fade = 1;
    } else if (e.type === 'geyser') {    // Ember Hills: a steam vent that puffs now and then and launches you up
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.18, 8, 16), toon('#7a5a4a', { roughness: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: '#3a2018' }));
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.12;
      const h = e.h ?? 6;
      const steam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.4, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
      steam.position.y = 0.5; steam.scale.y = 0.01;
      const puffs = new THREE.Group(); puffs.position.y = 0.1;
      for (let i = 0; i < 6; i++) { const pf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })); puffs.add(pf); }
      g.add(ring, hole, steam, puffs);
      g.position.set(e.x + 0.5, e.y, 0);
      ent.steam = steam; ent.puffs = puffs; ent.h = h; ent.t = (e.phase ?? 0) * (e.period ?? 3); ent.hit = false;
      ent.box = [e.x - 0.15, e.y - 0.1, e.x + 1.15, e.y + h];
    } else if (e.type === 'slide') {     // Starsand Desert: a streaming sand slide that carries you fast
      const w = e.w, dir = e.dir ?? 1;
      g.position.set(e.x + w / 2, e.y, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 1.7), toon('#f0c878', { roughness: 0.9 }));
      strip.position.y = 0.02; g.add(strip);
      const arrows = new THREE.Group(); g.add(arrows);
      for (let i = 0; i < w; i += 1.5) {
        const a = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 3), new THREE.MeshBasicMaterial({ color: '#fff4c8' }));
        a.rotation.z = -dir * Math.PI / 2; a.rotation.y = Math.PI / 2; a.position.set(i - w / 2 + 0.5, 0.1, 0.5); arrows.add(a);
      }
      ent.arrows = arrows; ent.w = w; ent.dir = dir; ent.box = [e.x, e.y - 0.05, e.x + w, e.y + 0.3];
    } else if (e.type === 'sand') {      // Starsand Desert: sinking sand. Slow going; stand still and you sink
      const w = e.w;
      g.position.set(e.x + w / 2, e.y, 0);
      const pool = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 1.7), toon('#c89a58', { roughness: 1 }));
      pool.position.y = 0.0; g.add(pool);
      for (let i = 0; i < w; i += 2) {
        const sw = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 4, 14), new THREE.MeshBasicMaterial({ color: '#a87a40' }));
        sw.rotation.x = -Math.PI / 2; sw.position.set(i - w / 2 + 1, 0.1, 0.2 + (i % 4) * 0.1); g.add(sw);
      }
      ent.pool = pool; ent.box = [e.x, e.y - 0.05, e.x + w, e.y + 0.3];
    } else if (e.type === 'lily') {      // Firefly Marsh: a lily pad on the bog. Stand still too long and it sinks
      const w = e.w ?? 2;
      g.position.set(e.x + w / 2, e.y, 0);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + 0.15, w / 2 + 0.1, 0.14, 20, 1, false, 0.3, Math.PI * 2 - 0.6), toon('#5fbf4a', { roughness: 0.6 }));
      pad.position.y = -0.07; pad.scale.z = 0.75;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), toon('#ffb3d9')); fl.position.set(w / 4, 0.1, 0.3);
      g.add(pad, fl); ent.pad = g; ent.tx = e.x; ent.ty = e.y - 1; ent.w = w; ent.state = 'up'; ent.t = 0; ent.placed = false;
    } else if (e.type === 'bog') {       // Firefly Marsh: murky water over a pit (falling in = a poof)
      const w = e.w;
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, 4), new THREE.MeshStandardMaterial({ color: '#3a6a4a', transparent: true, opacity: 0.8, roughness: 0.2 }));
      front.position.set(e.x + w / 2, e.y - 2, 1.42);
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, 6), new THREE.MeshStandardMaterial({ color: '#4a8a5a', transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.2 }));
      surf.rotation.x = -Math.PI / 2; surf.position.set(e.x + w / 2, e.y - 0.25, -1.5);
      scene.add(front, surf); ent.front = front;
    } else if (e.type === 'starStep') {  // Moonrise Observatory: a starlight ledge that is only there while Sparklemane's horn is close
      const w = e.w ?? 3;
      g.position.set(e.x + w / 2, e.y, 0);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.3, 1.6), new THREE.MeshStandardMaterial({ color: '#fff4a0', emissive: '#ffe27a', emissiveIntensity: 0.9, transparent: true, opacity: 0.2, roughness: 0.3 }));
      slab.position.y = -0.15;
      for (let i = 0; i < w; i++) {
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }));
        st.position.set(i + 0.5 - w / 2, 0.15, 0.6); g.add(st);
      }
      g.add(slab); ent.slab = slab; ent.tx = e.x; ent.ty = e.y - 1; ent.w = w; ent.solid = false; ent.glow = 0;
    } else if (e.type === 'telescope') { // Moonrise Observatory: stand on the pad and the telescope shows a hidden star bridge for a while
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.15, 16), toon('#6a6a9a', { metalness: 0.3 }));
      pad.position.y = 0.07;
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 6), toon('#8a6a3a'));
      stand.position.set(0.3, 0.75, -0.4);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 10), toon('#c9a050', { metalness: 0.6, roughness: 0.3 }));
      tube.position.set(0.55, 1.6, -0.4); tube.rotation.z = -0.9;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), new THREE.MeshBasicMaterial({ color: '#bfe8ff' }));
      lens.position.set(1.15, 2.05, -0.4); lens.rotation.y = Math.PI / 2;
      g.add(pad, stand, tube, lens); ent.lens = lens; ent.t = 0; ent.timer = 0;
      ent.box = [e.x - 0.2, e.y - 0.05, e.x + 1.2, e.y + 0.6];
    } else if (e.type === 'starBridge') {
      const w = e.w ?? 6;
      g.position.set(e.x + w / 2, e.y, 0);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.3, 1.6), new THREE.MeshStandardMaterial({ color: '#bfe0ff', emissive: '#7fb8ff', emissiveIntensity: 0.9, transparent: true, opacity: 0.08, roughness: 0.3 }));
      slab.position.y = -0.15; g.add(slab);
      ent.slab = slab; ent.tx = e.x; ent.ty = e.y - 1; ent.w = w; ent.solid = false;
    } else if (e.type === 'switch') {    // Tinker Gardens: a red or blue floor button; step on it to make blocks of its colour solid
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.15, 16), toon('#8a6a3a', { metalness: 0.4 }));
      base.position.y = 0.07;
      const isBlue = e.color === 'blue';
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 16), toon(isBlue ? '#4a8aff' : '#ff5a6a', { emissive: isBlue ? '#1a4aff' : '#ff2a4a', emissiveIntensity: 0.4 }));
      cap.position.y = 0.22;
      g.add(base, cap); ent.cap = cap; ent.down = false;
      ent.box = [e.x - 0.1, e.y - 0.05, e.x + 1.1, e.y + 0.4];
    } else if (e.type === 'swBlock') {   // Tinker Gardens: a red or blue block, solid only while its colour is on
      // (Silver Lake: 'sun' and 'moon' blocks follow the mirrors instead: sun blocks on the sun side, moon blocks on the moon side)
      const w = e.w ?? 1, h = e.h ?? 1, blue = e.color === 'blue', sun = e.color === 'sun', moon = e.color === 'moon';
      g.position.set(e.x + w / 2, e.y, 0);
      const box = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 1.6), new THREE.MeshStandardMaterial({ color: sun ? '#ffd060' : moon ? '#b8d0ff' : blue ? '#4a8aff' : '#ff4a6a', roughness: 0.3, metalness: sun || moon ? 0.5 : 0, transparent: true, opacity: 0.95, emissive: sun ? '#9a6a10' : moon ? '#4a6aaa' : blue ? '#1a3a9a' : '#9a1a3a', emissiveIntensity: 0.3 }));
      box.position.y = h / 2;
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
      edge.position.y = h / 2;
      g.add(box, edge); ent.boxMesh = box;
      ent.tx = e.x; ent.ty = e.y; ent.w = w; ent.h = h; ent.solid = undefined;
    } else if (e.type === 'water') {     // Bubble Lagoon: a pool of water to swim in (from the floor of the pool up to y+h)
      const w = e.w ?? 6, h = e.h ?? 4;
      g.position.set(e.x + w / 2, e.y, 0);
      // the water's front face (in front of the path, so Sparklemane looks underwater) and a darker back
      const body = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#2fb0e8', transparent: true, opacity: 0.34, depthWrite: false }));
      body.position.set(0, h / 2, 1.42); body.renderOrder = 2;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#1f7fc0', transparent: true, opacity: 0.55, depthWrite: false }));
      back.position.set(0, h / 2, -4.5); g.add(back);
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, 6, Math.max(2, Math.round(w)), 1), new THREE.MeshStandardMaterial({ color: '#9fe8ff', roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
      surf.rotation.x = -Math.PI / 2; surf.position.set(0, h - 0.02, -1.6); surf.renderOrder = 3;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.08), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
      line.position.set(0, h - 0.05, 1.41); line.renderOrder = 3;
      g.add(body, surf, line);
      ent.surf = surf; ent.line = line;
      ent.box = [e.x, e.y, e.x + w, e.y + h - 0.35];
    } else if (e.type === 'bubble') {    // Bubble Lagoon: a big bubble that rises from y to top; touch it to ride, Jump to hop off
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), new THREE.MeshStandardMaterial({ color: '#cff4ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, emissive: '#7fd8ff', emissiveIntensity: 0.2, depthWrite: false }));
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));
      shine.position.set(-0.4, 0.45, 0.6);
      ball.renderOrder = 4; g.add(ball, shine);
      ent.y0 = e.y; ent.top = e.top ?? e.y + 8; ent.speed = e.speed ?? 2; ent.y = e.y + (e.phase ?? 0) * (ent.top - e.y); ent.rider = false; ent.pop = false; ent.wait = 0;
    } else if (e.type === 'ice') {       // Frosty Peaks: a glassy ice sheet on top of the ground (slippery)
      const w = e.w ?? 6;
      g.position.set(e.x + w / 2, e.y, 0);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 5.6), new THREE.MeshStandardMaterial({ color: '#bfeaff', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }));
      sheet.position.set(0, 0.03, -2.1);
      const shine = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 0.06), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }));
      shine.position.set(0, 0.1, 0.75);
      g.add(sheet, shine);
      ent.box = [e.x, e.y - 0.05, e.x + w, e.y + 0.25];
    } else if (e.type === 'iceBlock') {  // Frosty Peaks: a solid block of ice; a horn stomp on top smashes it
      const w = e.w ?? 2, h = e.h ?? 2;
      g.position.set(e.x + w / 2, e.y, 0);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 1.6), new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.15, transparent: true, opacity: 0.82, emissive: '#1d4a6a', emissiveIntensity: 0.25 }));
      cube.position.y = h / 2;
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, 0.05), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      crack.position.set(0, h - 0.3, 0.82); crack.rotation.z = 0.5;
      g.add(cube, crack);
      ent.tx = e.x; ent.ty = e.y; ent.w = w; ent.h = h; ent.placed = false;
    } else if (e.type === 'wind') {      // Cloud Kingdom: a wind current that pushes you sideways
      const w = e.w ?? 8, h = e.h ?? 6, dir = e.dir ?? 1;
      g.position.set(e.x, e.y, 0.3);
      const streaks = [];
      const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
      const n = Math.max(4, Math.round(w * h / 6));
      for (let i = 0; i < n; i++) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.07), sm.clone());
        s.userData.k = rnd01(i * 3.1 + e.x); s.userData.y = 0.4 + rnd01(i * 7.7 + e.y) * (h - 0.8); s.userData.v = 0.7 + rnd01(i * 1.9) * 0.6;
        g.add(s); streaks.push(s);
      }
      ent.streaks = streaks; ent.w = w; ent.h = h; ent.dir = dir; ent.s = e.s ?? 4; ent.t = e.phase ?? 0;
      ent.period = e.period ?? 0; ent.on = e.on ?? 0.6; ent.active = true;
      ent.box = [e.x, e.y, e.x + w, e.y + h];
    } else continue;

    scene.add(g);
    list.push(ent);
  }
  return { list, spawn };
}

const overlap = (p, b) => p.x + p.hw > b[0] && p.x - p.hw < b[2] && p.y + p.h > b[1] && p.y < b[3];

// Runs at the fixed step after the player moves.
export function stepEntities(list, p, dt, emit) {
  if (p.dead) return;
  const S = list.sw ||= { on: false };   // Tinker Gardens: false = red blocks solid, true = blue blocks solid
  for (const e of list) {
    if (e.type === 'checkpoint') {
      if (!e.active && overlap(p, e.box)) {
        for (const o of list) if (o.type === 'checkpoint' && o.active) { o.active = false; o.star.visible = false; }
        e.active = true; e.star.visible = true;
        p.checkpoint = { x: e.x, y: e.y };
        emit('checkpoint', { x: e.x, y: e.y + 1.5 });
      }
    } else if (e.type === 'spring') {
      if (p.vy <= 0 && overlap(p, e.box)) {
        p.y = Math.max(p.y, e.box[1] + 0.5);
        p.launch(derived().springVelocity, 'spring');
        e.squish = 1;
        emit('spring', { x: e.x, y: e.y + 0.6 });
      }
    } else if (e.type === 'updraft') {
      if (!p.grounded && !p.rail && overlap(p, e.box)) p.draft = 2;
    } else if (e.type === 'zap') {
      const period = e.period ?? 3, on = e.on ?? 0.45;
      e.t += dt;
      const u = e.t % period, active = u > period - on, warn = !active && u > period - on - 0.9;
      e.bolt.visible = e.glow.visible = active;
      if (active) e.bolt.scale.x = 0.7 + Math.random() * 0.6;
      e.cm.emissiveIntensity = active ? 0.9 : warn ? (Math.floor(e.t * 12) % 2 ? 0.5 : 0) : 0;
      e.mark.material.opacity = warn ? 0.35 + Math.sin(e.t * 20) * 0.15 : active ? 0.6 : 0;
      if (active && !e.was) emit('zap', { x: e.x + 0.5, y: e.y });
      e.was = active;
      if (active && !p.dead && overlap(p, e.box)) p.kill('hazard');
    } else if (e.type === 'hopStar') {
      e.t += dt;
      if (e.wait > 0) { e.wait -= dt; e.mesh.visible = e.wait < 0.4 ? Math.floor(e.wait * 20) % 2 === 0 : false; if (e.wait <= 0) e.mesh.visible = true; continue; }
      e.star.rotation.y = e.t * 2; e.halo.material.opacity = 0.22 + Math.sin(e.t * 4) * 0.08;
      if (!p.dead && !p.grounded && Math.abs(p.x - e.cx) < p.hw + 0.55 && p.y < e.cy + 0.6 && p.y + p.h > e.cy - 0.6) {
        p.doJump(derived().jumpVelocity * 0.95, 'hopStar'); p.rising = false; p.refillWings('star');   // (a full boost: no need to hold Jump)
        e.wait = 2.5; e.mesh.visible = false;
        emit('hopStar', { x: e.cx, y: e.cy });
      }
    } else if (e.type === 'jack') {
      const period = e.period ?? 3, on = e.on ?? 0.6;
      e.t += dt;
      const u = e.t % period, active = u > period - on, warn = !active && u > period - on - 0.8;
      const onLid = !p.dead && overlap(p, e.box);
      if (!active || !onLid) e.hit = false;
      if (active && !e.hit && onLid && p.vy < 8) {
        p.launch(e.power ?? derived().springVelocity, 'spring');
        e.hit = true; emit('jack', { x: e.x + 0.5, y: e.y + 0.5 });
      }
      const want = active ? 1 : 0.01;
      e.pop.scale.y += (want - e.pop.scale.y) * Math.min(1, dt * (active ? 25 : 6));
      e.pop.visible = e.pop.scale.y > 0.05;
      e.lid.rotation.x = -Math.min(1, e.pop.scale.y * 2) * 1.6;
      e.lid.position.set(0, 0.06 + (e.pop.scale.y > 0.05 ? 0.1 : 0), -(e.pop.scale.y > 0.05 ? 0.5 : 0));
      e.mesh.rotation.z = warn ? Math.sin(e.t * 40) * 0.06 : 0;   // (it wobbles just before it pops)
    } else if (e.type === 'flipOrb') {
      e.t += dt;
      e.mesh.position.y = e.cy + Math.sin(e.t * 2.5) * 0.1;
      e.arrow.position.y = Math.sin(e.t * 5) * 0.08 * (e.up ? 1 : -1);
      const want = e.up, near = Math.abs(p.x - e.cx) < p.hw + 0.5 && p.y < e.cy + 0.6 && p.y + p.h > e.cy - 0.6;
      e.ball.material.opacity = p.flip === want ? 0.25 : 0.55;
      if (near && !p.dead && p.flip !== want) {
        p.flip = want; p.grounded = false; p.coyote = 0; p.rising = false; p.stomping = false;
        p.vy = want ? 3 : -3;
        p.refillWings('orb');
        emit('flip', { x: e.cx, y: e.cy, up: want });
      }
    } else if (e.type === 'mirror') {
      // which side of the mirror Sparklemane is on; crossing it flips the world
      const side = Math.sign(p.x - e.cx) || e.side;
      const inY = p.y < e.y0 + e.h + 9 && p.y + p.h > e.y0 - 0.5;   // (a beam of light above: jumping over a mirror still counts)
      if (e.cool > 0) e.cool -= dt;
      if (side !== e.side && inY && !p.dead && e.cool <= 0) { S.mirror = !S.mirror; e.cool = 0.3; emit('mirror', { x: e.cx, y: e.y0 + e.h / 2, moon: S.mirror }); }
      e.side = side;
      e.glass.material.emissive.set(S.mirror ? '#8aa8ff' : '#d8a840');
      e.star.rotation.y += dt * 2;
      e.beam.material.color.set(S.mirror ? '#c8d8ff' : '#fff0b0');
    } else if (e.type === 'sleepy') {
      const period = e.period ?? 4, awake = e.awake ?? 2.6;
      e.t += dt;
      const u = e.t % period;
      const want = u < awake;                       // awake: solid; asleep: gone
      const inside = p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w && p.y < e.ty + 1 && p.y + p.h > e.ty;
      if (want !== e.solid && !(want && inside)) {
        for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, want ? ONEWAY : EMPTY);
        e.solid = want;
      }
      const drowsy = want && u > awake - 0.8;       // nodding off: it wobbles and fades a bit first
      e.gm.opacity = !e.solid ? 0.12 : drowsy ? 0.45 + Math.sin(e.t * 20) * 0.2 : 0.9;
      e.mesh.position.y = e.ty + 1 + (drowsy ? Math.sin(e.t * 14) * 0.05 : Math.sin(e.t * 2) * 0.03);
    } else if (e.type === 'fakeWall') {
      const near = !p.dead && overlap(p, e.box);
      e.fade += ((near ? 0.35 : 1) - e.fade) * Math.min(1, dt * 6);
      e.wm.opacity = e.fade;
      if (near && !e.found) { e.found = true; emit('fakeWall', { x: p.x, y: p.y + 1 }); }
    } else if (e.type === 'geyser') {
      const period = e.period ?? 3, on = e.on ?? 1.1;
      e.t += dt;
      const u = period ? e.t % period : 0;
      const active = !period || u > period - on;           // the puff comes at the end of each cycle
      const warn = period && u > period - on - 0.7 && !active;
      const inSteam = !p.dead && overlap(p, e.box);
      if (!active || !inSteam) e.hit = false;
      if (active && !e.hit && inSteam && p.vy < 8) {
        p.launch(e.power ?? derived().springVelocity * 1.05, 'geyser');
        e.hit = true; emit('geyser', { x: e.x + 0.5, y: e.y + 0.5 });
      }
      const want = active ? 1 : warn ? 0.12 : 0.01;
      e.steam.scale.y += (want * e.h - e.steam.scale.y) * Math.min(1, dt * 12);
      e.steam.position.y = e.steam.scale.y / 2;
      e.puffs.children.forEach((pf, i) => { pf.visible = active || warn; pf.position.set(Math.sin(e.t * 3 + i) * 0.3, ((e.t * (active ? 6 : 1) + i * 0.9) % (active ? e.h : 1)), 0); });
    } else if (e.type === 'slide') {
      if (p.grounded && overlap(p, e.box)) { p.slideT = 2; p.slideDir = e.dir; }
      e.arrows.children.forEach((a, i) => { a.position.x = ((i * 1.5 + e.t * 4 * e.dir) % e.w + e.w) % e.w - e.w / 2 + 0.25; });
      e.t = (e.t || 0) + dt;
    } else if (e.type === 'sand') {
      if (p.grounded && overlap(p, e.box)) p.sandT = 2;
    } else if (e.type === 'lily') {
      if (!e.placed) { for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, ONEWAY); e.placed = true; }
      const on = p.grounded && Math.abs(p.y - (e.ty + 1)) < 0.1 && p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w;
      e.t += dt;
      if (e.state === 'up') { if (on) { e.state = 'wobble'; e.t = 0; } }
      else if (e.state === 'wobble') { if (e.t > (e.sink ?? 1.0)) { e.state = 'down'; e.t = 0; for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, EMPTY); emit('lilySink', { x: e.tx + e.w / 2, y: e.ty + 1 }); } }
      else if (e.state === 'down') { if (e.t > 2.2) { e.state = 'up'; e.t = 0; for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, ONEWAY); } }
      const dip = e.state === 'wobble' ? -0.05 - e.t * 0.12 : e.state === 'down' ? -1.2 : 0;
      e.pad.position.y += ((e.ty + 1 + dip) - e.pad.position.y) * Math.min(1, dt * 10);
      e.pad.rotation.z = e.state === 'wobble' ? Math.sin(e.t * 30) * 0.05 : 0;
      e.pad.visible = !(e.state === 'down' && e.t < 1.8);
    } else if (e.type === 'starStep') {
      const cx = e.tx + e.w / 2;
      const near = Math.abs(p.x - cx) < e.w / 2 + 3.2 && p.y > e.ty - 5 && p.y < e.ty + 6;
      const inside = p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w && p.y < e.ty + 1 && p.y + p.h > e.ty;
      if (near !== e.solid && !(near && inside)) {
        for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, near ? ONEWAY : EMPTY);
        e.solid = near;
        if (near) emit('starOn', { x: cx, y: e.ty + 1 });
      }
      e.glow += ((e.solid ? 1 : 0) - e.glow) * Math.min(1, dt * 8);
      e.slab.material.opacity = 0.15 + e.glow * 0.8;
    } else if (e.type === 'telescope') {
      const on = p.grounded && overlap(p, e.box);
      if (on && e.timer < (e.time ?? 8) - 0.5) {
        if (e.timer <= 0) emit('telescope', { x: e.x + 0.5, y: e.y + 1.5 });
        e.timer = e.time ?? 8;
      }
      if (e.timer > 0) e.timer -= dt;
      S.star ||= {}; S.star[e.group ?? 'a'] = e.timer;
      e.lens.material.color.set(e.timer > 0 ? '#fff4a0' : '#bfe8ff');
    } else if (e.type === 'starBridge') {
      const left = (S.star || {})[e.group ?? 'a'] || 0;
      const want = left > 0;
      const inside = p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w && p.y < e.ty + 1 && p.y + p.h > e.ty;
      if (want !== e.solid && !(want && inside)) {
        for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, e.ty, want ? ONEWAY : EMPTY);
        e.solid = want;
      }
      // fully lit, then blinking in the last two seconds
      e.slab.material.opacity = !e.solid ? 0.08 : left > 2 ? 0.9 : (Math.sin(left * 18) > 0 ? 0.9 : 0.35);
    } else if (e.type === 'switch') {
      if (p.grounded && overlap(p, e.box)) {
        const want = e.color === 'blue';
        if (!e.down) { e.down = true; if (S.on !== want) { S.on = want; emit('switch', { x: e.x, y: e.y, on: S.on }); } }
        e.cap.position.y = 0.12;
      } else { e.down = false; e.cap.position.y = 0.22; }
    } else if (e.type === 'swBlock') {
      const want = e.color === 'sun' ? !S.mirror : e.color === 'moon' ? !!S.mirror : (e.color === 'blue') === S.on;
      if (want !== e.solid) {
        const inside = p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w && p.y + p.h > e.ty && p.y < e.ty + e.h;
        if (!(want && inside)) {   // (never close a block around Sparklemane: wait until she steps out)
          for (let y = e.ty; y < e.ty + e.h; y++) for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, y, want ? SOLID : EMPTY);
          e.solid = want;
          e.boxMesh.material.opacity = want ? 0.95 : 0.15;
        }
      }
    } else if (e.type === 'water') {
      if (!p.rail && overlap(p, e.box)) p.waterT = 2;
      e.line.position.y = (e.h ?? 4) - 0.05 + Math.sin(e.t * 2) * 0.03; e.t += dt;
    } else if (e.type === 'bubble') {
      if (e.wait > 0) { e.wait -= dt; e.mesh.visible = false; if (e.wait <= 0) { e.y = e.y0; e.mesh.visible = true; } continue; }
      e.y += e.speed * dt;
      if (e.pop || e.y > e.top) {
        if (p.bubble === e) { p.bubble = null; emit('bubblePop', { x: e.x, y: e.y }); }
        else if (!e.pop) emit('bubblePop', { x: e.x, y: e.y, quiet: true });
        e.pop = false; e.wait = 1.2; e.mesh.visible = false; continue;
      }
      if (p.bubble === e) { p.x = e.x; p.y = e.y - 0.75; p.px = p.x; p.py = p.y; }
      else if (!p.bubble && !p.dead && !p.rescue && (!p.grounded || p.swimming) && (p.lastPop ?? 0) <= 0 &&
               Math.abs(p.x - e.x) < 1.1 && p.y < e.y + 0.9 && p.y + p.h > e.y - 0.9) {
        p.bubble = e; p.stomping = false; emit('bubbleCatch', { x: e.x, y: e.y });
      }
      e.mesh.position.set(e.x, e.y, 0);
      e.mesh.scale.setScalar(1 + Math.sin(e.t * 6) * 0.04); e.t += dt;
    } else if (e.type === 'ice') {
      if (p.grounded && overlap(p, e.box)) p.iceT = 2;
    } else if (e.type === 'iceBlock') {
      if (!e.placed) {
        for (let y = e.ty; y < e.ty + e.h; y++) for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, y, SOLID);
        e.placed = true; e.mesh.visible = true;
      } else if (e.mesh.visible && p.stompLand > 0 && Math.abs(p.y - (e.ty + e.h)) < 0.1 && p.x + p.hw > e.tx && p.x - p.hw < e.tx + e.w) {
        for (let y = e.ty; y < e.ty + e.h; y++) for (let x = e.tx; x < e.tx + e.w; x++) p.world.set(x, y, EMPTY);
        e.mesh.visible = false; p.grounded = false;
        emit('iceBreak', { x: e.tx + e.w / 2, y: e.ty + e.h / 2 });
      }
    } else if (e.type === 'wind') {
      e.t += dt;
      e.active = !e.period || (e.t % e.period) < e.period * e.on;
      if (e.active && !p.rail && overlap(p, e.box)) { p.windT = 2; p.windV = e.dir * e.s; }
    } else if (e.type === 'dashCrystal') {
      if (e.cooldown > 0) {
        e.cooldown -= dt;
        if (e.cooldown <= 0) emit('crystalBack', { x: e.x, y: e.y });
      } else if (overlap(p, e.box) && p.flaps < p.maxFlaps) {
        p.refillWings('crystal');
        e.cooldown = tuning.crystalRespawn;
        emit('crystal', { x: e.x, y: e.y });
      }
    }
  }
}

// Per-frame visuals.
export function animateEntities(list, dt, time) {
  for (const e of list) {
    if (e.type === 'checkpoint' && e.active) {
      e.star.rotation.y += dt * 3;
      e.star.position.y = 1.85 + Math.sin(time * 3) * 0.08;
    } else if (e.type === 'spring') {
      e.squish = Math.max(0, e.squish - dt * 5);
      const s = 1 - Math.sin(e.squish * Math.PI) * 0.5;
      e.coil.scale.y = s; e.coil.position.y = 0.16 + 0.15 * s;
      e.pad.position.y = 0.2 + 0.3 * s;
    } else if (e.type === 'updraft') {
      for (const r of e.rings) {
        const k = (r.userData.k + time * 0.35) % 1;
        r.position.y = 0.4 + k * (e.h - 0.6);
        r.material.opacity = Math.sin(k * Math.PI) * 0.8;
        r.scale.setScalar(0.8 + k * 0.35);
      }
    } else if (e.type === 'wind') {
      for (const s of e.streaks) {
        const k = (s.userData.k + time * 0.6 * s.userData.v) % 1;
        s.position.set(e.dir > 0 ? k * e.w : (1 - k) * e.w, s.userData.y + Math.sin(time * 3 + s.userData.k * 9) * 0.12, 0);
        s.material.opacity = (e.active ? 0.7 : 0.08) * Math.sin(k * Math.PI);
      }
    } else if (e.type === 'dashCrystal') {
      const on = e.cooldown <= 0;
      e.gem.visible = on; e.halo.visible = on;
      e.mesh.position.y = e.y + Math.sin(time * 2.5 + e.x) * 0.12;
      e.gem.rotation.y += dt * 2;
      e.halo.scale.setScalar(1 + Math.sin(time * 4) * 0.08);
    }
  }
}
