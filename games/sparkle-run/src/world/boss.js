// Bosses: one grumpy friend at the end of each world. Nobody gets hurt: you
// cheer the boss up by hopping on it three times when it is tired or dizzy.
// After the third hop it turns happy and the rainbow finish appears.
// Touching the dangerous part (rain, a charging rock, a falling shard) poofs
// Sparklemane back to the wishing well, and hops already made stay counted.
//
//   { "type": "boss", "kind": "grumblecloud" | "rumblestone",
//     "x": start tile, "y": arena floor height, "x0", "x1": arena edges (tiles),
//     "ceil": cave ceiling height (rumblestone shards fall from it) }
//
// King Grumblecloud (World 1): floats over you, rumbles (warning), then rains
//   on the spot below. After the rain it is tired and sinks low: hop on top.
// Rumblestone (World 2): stamps (warning), then charges across the cave. Jump
//   or flap over it. It bonks into the wall and is dizzy: hop on its head.
//   After the first hop, the bonk shakes crystal shards from the ceiling;
//   a sparkle on the ceiling shows where each one will fall.
// Big Bonbon (World 3): squishes (warning), then hops high and lands where you
//   stood. Each landing rolls two gumballs out along the floor: jump them.
//   After two big hops it is out of breath and sticky: hop on top.
// Old Grumblebark (World 4): a grumpy old tree. It shakes its crown (warning)
//   and pinecones drop where the sparkles show; then it rumbles and roots poke
//   up from the ground under little dirt puffs. Then it yawns and bends down,
//   sleepy: hop on its head.
// The Grumble Storm (World 5): King Grumblecloud's way, but much bigger, with
//   lightning: a sparkle on the floor shows where a bolt will strike.

import * as THREE from '../../lib/three.module.min.js';
import { derived } from '../tuning.js';
import { mat } from './levelLoader.js';

export const HITS = 3;
export const BOSS_TIPS = {
  grumblecloud: 'Stay out of the rain. When it is tired and low, hop on top. 3 hops!',
  rumblestone: 'Jump over it when it charges. When it is dizzy, hop on its head. 3 hops!',
  robot: 'Jump over Sprocket when it charges. Bolts fall when it bonks the wall. When it is dizzy, hop on its head. 3 hops!',
  gloom: 'Gloom is not bad, just very lonely. Their sad little shadow-drops fall from above: stay out from under them. When Gloom gets tired and floats low, give them a friendly boop on the head. 3 boops!',
  whale: 'Nebula sprinkles falling stars: stay out from under them. When it gets tired and floats low, hop on its head. 3 hops!',
  sheep: 'Dozy drops sleepy dream clouds: stay out from under them. When it gets tired and floats low, hop on its head. 3 hops!',
  drake: 'Puffy drops warm embers: stay out from under it. When it gets tired and sinks low, hop on its head. 3 hops!',
  moth: 'Duskwing sprinkles sleepy moon dust: stay out from under it. When it gets tired and sinks low, hop on its head. 3 hops!',
  yeti: 'Jump over Grumblefrost when it charges. Icicles fall when it bonks the wall. When it is dizzy, hop on its head. 3 hops!',
  storm: 'Stay out of the rain and away from the sparkles where lightning strikes. When it sinks low and tired, hop on top. 3 hops!',
  puff: 'When Sir Huffalot breathes in, run toward it so the wind can’t blow you onto the thistles. Jump the little puffs. When it runs out of air, hop on top. 3 hops!',
  grumblebark: 'Dodge the pinecones and the roots. When it bends down sleepy, hop on its head. 3 hops!',
  bonbon: 'Run away when it squishes, jump the gumballs. When it is out of breath, hop on top. 3 hops!',
  thunder: 'When Thundertot takes a big breath, run toward him so his gust cannot blow you onto the thorns. Jump the little rain clouds. When he runs out of breath and sags, hop on top. 3 hops!',
  ghost: 'When Grandpa Snooze takes a big sleepy breath, run toward him so his yawn can’t blow you onto the thorns. Jump the little dream puffs. When he runs out of breath and sags, hop on top. 3 hops!',
  dust: 'When Whirly Dune breathes in, run toward it so the wind can’t blow you onto the cactus. Jump the little sand puffs. When it runs out of breath and sags, hop on top. 3 hops!',
  teddy: 'Run away when Teddy Tumble winds up, jump the rolling marbles. When his key stops turning he is tired: hop on his head. 3 hops!',
  fish: 'Run away when Glimmerfin wiggles its tail, jump the rolling silver bubbles. When it is tired, hop on its head. 3 hops!',
  frog: 'Run away when Old Croaker crouches, jump the rolling seed pods. When it is tired, hop on its head. 3 hops!',
  crab: 'Run away when Captain Pinch crouches, jump the rolling pearls. When it is tired, hop on its shell. 3 hops!',
};
export const BOSS_NAMES = { gloom: 'Gloom', grumblecloud: 'King Grumblecloud', rumblestone: 'Rumblestone', bonbon: 'Big Bonbon', grumblebark: 'Old Grumblebark', storm: 'The Grumble Storm', puff: 'Sir Huffalot', yeti: 'Grumblefrost', crab: 'Captain Pinch', robot: 'Sprocket', moth: 'Duskwing', drake: 'Puffy the Ember Drake', sheep: 'Dozy the Dream Sheep', whale: 'Nebula the Star Whale', fish: 'Glimmerfin', teddy: 'Teddy Tumble', frog: 'Old Croaker' };

const overlap = (p, x0, y0, x1, y1) => p.x + p.hw > x0 && p.x - p.hw < x1 && p.y + p.h > y0 && p.y < y1;

function face(g, y, z, s = 1) {
  const eyes = [], brows = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 12, 10), mat('#ffffff', { roughness: 0.3 }));
    w.position.set(side * 0.32 * s, y, z); w.scale.z = 0.6; g.add(w);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 10, 8), new THREE.MeshBasicMaterial({ color: '#2b1d3a' }));
    pu.position.set(side * 0.3 * s, y - 0.02, z + 0.1 * s); g.add(pu);
    eyes.push(pu);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.07 * s, 0.06), new THREE.MeshBasicMaterial({ color: '#3b2a55' }));
    b.position.set(side * 0.32 * s, y + 0.25 * s, z + 0.05); b.rotation.z = side * -0.45; g.add(b);
    brows.push(b);
  }
  // Mouth: a frown that turns into a smile (flipped arc)
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.2 * s, 0.045 * s, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: '#3b2a55' }));
  mouth.position.set(0, y - 0.38 * s, z); g.add(mouth);
  // Dizzy stars that circle the head
  const stars = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: '#ffe066' }));
    st.userData.a = i * Math.PI * 2 / 3; stars.add(st);
  }
  stars.visible = false; g.add(stars);
  return { eyes, brows, mouth, stars };
}

function buildGrumblecloud(storm = false) {
  const g = new THREE.Group();
  const cm = mat(storm ? '#5d547f' : '#8f86b8', { roughness: 1 });
  for (const [x, y, r] of [[-1.2, -0.1, 0.75], [-0.5, 0.25, 0.95], [0.4, 0.3, 1.0], [1.2, -0.05, 0.75], [0, -0.3, 0.85], [-0.8, -0.4, 0.6], [0.8, -0.4, 0.6]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cm);
    m.position.set(x, y, 0); m.scale.z = 0.7; g.add(m);
  }
  // A little gold crown
  const crown = new THREE.Group();
  const gold = mat('#ffd54a', { emissive: '#b37a00', emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.3 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.22, 16, 1, true), gold);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), gold);
    sp.position.set(Math.sin(a) * 0.42, 0.24, Math.cos(a) * 0.42); crown.add(sp);
  }
  crown.position.set(0.2, 1.25, 0); crown.rotation.z = -0.15; if (!storm) g.add(crown);
  const f = face(g, 0.15, 0.72, 1.3);
  g.userData = { cm, ...f };
  return g;
}

function buildRumblestone() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const rock = mat('#8370b5', { roughness: 0.85, flatShading: true });
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rock);
  b.scale.set(1.1, 0.95, 0.8); b.position.y = 1.15; body.add(b);
  // Crystals along its back
  const cols = ['#7ff0ff', '#ff9fd6', '#c9a2ff', '#9fffe0'];
  [[-0.7, 1.9, 0.5], [-0.15, 2.15, -0.3], [0.45, 2.0, 0.2], [-0.95, 1.55, -0.2], [0.85, 1.7, -0.4]].forEach(([x, y, r], i) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 5), mat(cols[i % 4], { emissive: cols[i % 4], emissiveIntensity: 0.5, roughness: 0.2 }));
    c.position.set(x, y, 0); c.rotation.z = r; body.add(c);
  });
  // Stubby feet
  const feet = [];
  for (const s of [-1, 1]) {
    const ft = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), rock);
    ft.scale.set(1.2, 0.7, 1); ft.position.set(s * 0.6, 0.22, 0.1); g.add(ft); feet.push(ft);
  }
  const f = face(body, 1.3, 0.95, 1.1);
  g.userData = { body, rock, feet, ...f };
  return g;
}

// Grumblefrost (World 7): a big shaggy snow bear with an icicle crown. Same
// pattern as Rumblestone: it charges, bonks the wall, icicles fall, it's dizzy.
function buildYeti() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const fur = mat('#e8f2ff', { roughness: 0.95 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 18, 14), fur);
  b.scale.set(1.05, 1.0, 0.85); b.position.y = 1.2; body.add(b);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), mat('#bfdcf5', { roughness: 0.9 }));
  belly.scale.set(1, 1.1, 0.4); belly.position.set(0, 1.0, 0.85); body.add(belly);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), fur); ear.position.set(s * 0.75, 2.25, 0); body.add(ear);
  }
  const ice = mat('#9fe6ff', { emissive: '#7fd8ff', emissiveIntensity: 0.5, roughness: 0.15 });
  [[-0.45, 2.4, 0.35], [0, 2.55, 0], [0.45, 2.4, -0.35]].forEach(([x, y, r]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), ice); c.position.set(x, y, 0); c.rotation.z = r; body.add(c);
  });
  const feet = [];
  for (const s of [-1, 1]) {
    const ft = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), fur);
    ft.scale.set(1.2, 0.7, 1); ft.position.set(s * 0.6, 0.22, 0.1); g.add(ft); feet.push(ft);
  }
  const f = face(body, 1.4, 0.95, 1.05);
  g.userData = { body, rock: fur, feet, ...f };
  return g;
}

// Teddy Tumble (World 17): a big wind-up teddy bear with a key in its back.
// Same pattern as Big Bonbon: it hops toward you and marbles roll out.
function buildTeddy() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const fur = mat('#c8945a', { roughness: 0.9 });
  const tummy = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 16), fur); tummy.position.y = 1.1; tummy.scale.set(1, 1, 0.85); body.add(tummy);
  const patch = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), mat('#f0d0a0', { roughness: 0.9 })); patch.position.set(0, 1.0, 0.6); patch.scale.set(1, 1.1, 0.5); body.add(patch);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 14), fur); head.position.set(0, 2.55, 0.1); body.add(head);
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), fur); ear.position.set(sd * 0.6, 3.2, 0); body.add(ear);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat('#f0d0a0')); inner.position.set(sd * 0.6, 3.2, 0.2); body.add(inner);
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), fur); arm.position.set(sd * 1.15, 1.4, 0.2); arm.scale.set(0.8, 1.3, 0.8); body.add(arm);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), fur); foot.position.set(sd * 0.6, 0.2, 0.3); foot.scale.set(1, 0.6, 1.2); body.add(foot);
  }
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mat('#f0d0a0')); snout.position.set(0, 2.4, 0.8); snout.scale.set(1.2, 0.85, 0.8); body.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#3a2a2a')); nose.position.set(0, 2.5, 1.05); body.add(nose);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 6, 12), mat('#ff4a6a')); bow.position.set(0, 1.95, 0.75); bow.scale.set(1.6, 0.8, 1); body.add(bow);
  const key = new THREE.Group(); key.position.set(0, 1.3, -1.05); body.add(key);
  const km = mat('#c0c8d8', { roughness: 0.3, metalness: 0.7 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), km); stem.rotation.x = Math.PI / 2; key.add(stem);
  for (const sd of [-1, 1]) { const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12), km); lobe.position.set(sd * 0.33, 0, -0.3); key.add(lobe); }
  const f = face(body, 2.75, 0.55, 0.82);
  g.userData = { body, candy: fur, key, ...f };
  return g;
}

// Glimmerfin (World 15): a big silver fish that flops along the shore. Same
// pattern as Big Bonbon: it hops toward you, silver bubbles roll out, after two
// hops it is tired.
function buildFish() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const skin = mat('#c8dcff', { roughness: 0.35, metalness: 0.1, emissive: '#3a5a9a', emissiveIntensity: 0.25 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 22, 16), skin); b.scale.set(1.25, 0.95, 0.7); b.position.y = 1.25; body.add(b);
  const fin = mat('#8aa8ff', { roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide });
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 4), fin); tail.rotation.z = Math.PI / 2; tail.position.set(-1.9, 1.25, 0); tail.scale.z = 0.3; body.add(tail);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), fin); top.position.set(-0.2, 2.35, 0); top.scale.z = 0.25; body.add(top);
  for (const sd of [-1, 1]) { const sf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), fin); sf.position.set(0.2, 0.7, sd * 0.85); sf.rotation.x = sd * 1.2; body.add(sf); }
  const scales = mat('#ffffff', { roughness: 0.2, metalness: 0.1, emissive: '#8aa8ff', emissiveIntensity: 0.3 });
  [[-0.6, 1.6, 0.8], [-0.1, 1.9, 0.7], [0.4, 1.6, 0.85], [-0.4, 1.0, 0.85]].forEach(([x, y, z]) => { const sc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), scales); sc.position.set(x, y, z); sc.scale.z = 0.3; body.add(sc); });
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), mat('#fff4a0', { emissive: '#b38a20', emissiveIntensity: 0.4 })); crown.position.set(0.5, 2.45, 0); body.add(crown);
  const f = face(body, 1.4, 1.05, 0.95);
  g.userData = { body, candy: skin, ...f };
  return g;
}

// Old Croaker (World 11): a big grumpy marsh frog. Same pattern as Big Bonbon:
// it hops toward you, seed pods roll out, after two hops it is tired.
function buildFrog() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const skin = mat('#5fae4a', { roughness: 0.5 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), skin); b.scale.set(1.15, 0.85, 0.9); b.position.y = 1.1; body.add(b);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), mat('#e8f0b0', { roughness: 0.6 })); belly.scale.set(1, 0.8, 0.5); belly.position.set(0, 0.95, 0.75); body.add(belly);
  const eyeW = mat('#ffffff', { roughness: 0.3 });
  for (const s of [-1, 1]) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), skin); bump.position.set(s * 0.6, 2.0, 0.25); body.add(bump);
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), eyeW); ew.position.set(s * 0.62, 2.08, 0.5); body.add(ew);
    const leg = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), skin); leg.scale.set(1.3, 0.6, 0.9); leg.position.set(s * 1.25, 0.35, 0.1); g.add(leg);
  }
  const spots = mat('#3f8a3a', { roughness: 0.6 });
  [[-0.7, 1.6, 0.6], [0.8, 1.3, 0.7], [0.2, 1.9, 0.5]].forEach(([x, y, z]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), spots); sp.position.set(x, y, z); body.add(sp); });
  // a little crown of lily flowers
  for (let i = 0; i < 3; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 6), mat('#ffb3d9')); fl.position.set(-0.3 + i * 0.3, 2.35, 0.1); body.add(fl); }
  const f = face(body, 1.1, 1.0, 1.05);
  g.userData = { body, candy: skin, ...f };
  return g;
}

// Captain Pinch (World 8): a big red crab with snappy claws. Same pattern as
// Big Bonbon: it hops toward you, pearls roll out, after two hops it is tired.
function buildCrab() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const shell = mat('#ff5a4a', { roughness: 0.45 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), shell);
  b.scale.set(1.15, 0.62, 0.8); b.position.y = 1.0; body.add(b);
  const spots = mat('#ff9a7a', { roughness: 0.5 });
  [[-0.6, 1.5, 0.6], [0.5, 1.55, 0.55], [0, 1.65, 0.3]].forEach(([x, y, z]) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), spots); sp.position.set(x, y, z); body.add(sp);
  });
  const claws = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 1.45, 1.0, 0.3); body.add(arm);
    const up = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), shell); up.scale.set(1, 0.8, 0.8); up.position.set(s * 0.3, 0.35, 0); arm.add(up);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 6), shell); pin.position.set(s * 0.45, 0.8, 0); pin.rotation.z = -s * 0.4; arm.add(pin);
    claws.push(arm);
    for (const k of [0, 1, 2]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 5), shell);
      leg.position.set(s * (0.6 + k * 0.28), 0.35, -0.2 + k * 0.1); leg.rotation.z = s * 0.7; g.add(leg);
    }
  }
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 5), shell); st.position.set(s * 0.4, 1.75, 0.55); body.add(st);
  }
  const f = face(body, 1.25, 1.0, 1.0);
  g.userData = { body, candy: shell, claws, ...f };
  return g;
}

// Sprocket (World 9): a round wind-up robot with a big key on its back.
function buildRobot() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const tin = mat('#e0b050', { roughness: 0.3, metalness: 0.6 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 1.5), tin); b.position.y = 1.15; body.add(b);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 1.55), mat('#a07020', { metalness: 0.5 })); band.position.y = 0.6; body.add(band);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), mat('#8a6a3a')); ant.position.y = 2.3; body.add(ant);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat('#ff5a6a', { emissive: '#ff2a4a', emissiveIntensity: 0.8 })); bulb.position.y = 2.65; body.add(bulb);
  const key = new THREE.Group(); key.position.set(0, 1.3, -0.9); body.add(key);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 6), tin); shaft.rotation.x = Math.PI / 2; key.add(shaft);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12), tin); w.position.set(s * 0.32, 0, -0.3); w.rotation.y = Math.PI / 2; key.add(w); }
  const feet = [];
  for (const s of [-1, 1]) {
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 12), mat('#8a6a3a', { metalness: 0.4 }));
    ft.rotation.x = Math.PI / 2; ft.position.set(s * 0.6, 0.25, 0.1); g.add(ft); feet.push(ft);
  }
  const f = face(body, 1.3, 0.95, 0.78);
  g.userData = { body, rock: tin, feet, key, ...f };
  return g;
}

// Duskwing (World 10): a big fluffy night moth with moon-spotted wings.
// Same pattern as King Grumblecloud: it floats, sprinkles dust, gets tired and sinks.
function buildMoth() {
  const g = new THREE.Group();
  const cm = mat('#5a4a8a', { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 14), cm); body.scale.set(1.1, 0.95, 0.8); g.add(body);
  const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), mat('#e8e0ff', { roughness: 1 })); fluff.position.set(0, -0.55, 0.45); fluff.scale.set(1.2, 0.6, 0.6); g.add(fluff);
  const wm = mat('#7a6ab0', { roughness: 0.7, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const spot = new THREE.MeshBasicMaterial({ color: '#fff4c0' });
  const wings = [];
  for (const sd of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sd * 0.7, 0.2, -0.3); g.add(w);
    const big = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), wm); big.position.set(sd * 1.2, 0.5, 0); big.scale.set(1, 0.8, 1); w.add(big);
    const small = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), wm); small.position.set(sd * 0.9, -0.7, 0.01); w.add(small);
    const moonSpot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 14), spot); moonSpot.position.set(sd * 1.4, 0.6, 0.02); w.add(moonSpot);
    wings.push(w);
  }
  for (const sd of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), cm); ant.position.set(sd * 0.3, 1.2, 0.3); ant.rotation.z = -sd * 0.4; g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), spot); tip.position.set(sd * 0.48, 1.62, 0.3); g.add(tip);
  }
  const f = face(g, 0.15, 0.72, 0.85);
  g.userData = { cm, wings, ...f };
  return g;
}

// Nebula the Star Whale (World 18): a round little sky whale with star freckles
// and a sparkly spout. Same pattern as King Grumblecloud.
function buildWhale() {
  const g = new THREE.Group();
  const cm = mat('#7a8aff', { roughness: 0.5, emissive: '#2a3a8a', emissiveIntensity: 0.25 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), cm); body.scale.set(1.35, 0.95, 0.9); g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 10), mat('#e0e8ff', { roughness: 0.6 })); belly.position.set(0.1, -0.35, 0.45); belly.scale.set(1.2, 0.7, 0.5); g.add(belly);
  const fm = mat('#5a6ae0', { roughness: 0.5, side: THREE.DoubleSide });
  const tail = new THREE.Group(); tail.position.set(-1.5, 0.2, 0); g.add(tail);
  for (const sd of [-1, 1]) { const fl = new THREE.Mesh(new THREE.CircleGeometry(0.5, 3), fm); fl.position.set(-0.3, sd * 0.35, 0); fl.rotation.z = sd * 0.8 + Math.PI; tail.add(fl); }
  const fins = [];
  for (const sd of [-1, 1]) { const f = new THREE.Group(); f.position.set(0.3, -0.4, sd * 0.85); g.add(f); const m = new THREE.Mesh(new THREE.CircleGeometry(0.4, 3), fm); m.rotation.x = Math.PI / 2; f.add(m); fins.push(f); }
  const freckle = mat('#fff27a', { emissive: '#ffcc33', emissiveIntensity: 0.8 });
  [[-0.5, 0.6, 0.6], [0.0, 0.85, 0.4], [-0.9, 0.3, 0.6], [0.4, 0.7, 0.55]].forEach(([x, y, z]) => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), freckle); s.position.set(x, y, z); g.add(s); });
  const spout = new THREE.Group(); spout.position.set(0.2, 1.0, 0); g.add(spout);
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), freckle); sp.position.set((i - 2) * 0.18, 0.25 + Math.abs(i - 2) * -0.06 + 0.2, 0); spout.add(sp); }
  const f = face(g, 0.15, 0.95, 0.85);
  g.userData = { cm, wings: fins, ...f };
  return g;
}

// Gloom (World 20): a soft little shadow with big round eyes and wispy edges.
// Same pattern as King Grumblecloud. Gets lighter and lilac as they cheer up.
function buildGloom() {
  const g = new THREE.Group();
  const cm = mat('#3a2f5a', { roughness: 0.8, emissive: '#1a1030', emissiveIntensity: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), cm); body.scale.set(1.1, 1, 0.9); g.add(body);
  const wings = [];
  for (const sd of [-1, 1]) {            // little wispy arms
    const w = new THREE.Group(); w.position.set(0, -0.1, sd * 0.85); g.add(w);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), cm); m.scale.set(1.4, 0.5, 0.5); m.position.set(0.1, 0, sd * 0.2); w.add(m);
    wings.push(w);
  }
  for (let i = 0; i < 5; i++) {          // a wavy hem of wisps underneath
    const a = (i / 4 - 0.5) * 1.8;
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), cm); t.rotation.x = Math.PI; t.position.set(Math.sin(a) * 0.8, -0.95, Math.cos(a) * 0.45); g.add(t);
  }
  // a tiny star on a curly antenna, the only light Gloom had
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat('#fff27a', { emissive: '#ffcc33', emissiveIntensity: 0.9 }));
  st.position.set(0.15, 1.45, 0); g.add(st);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), cm); stem.position.set(0.08, 1.15, 0); stem.rotation.z = -0.2; g.add(stem);
  const f = face(g, 0.15, 0.95, 0.85);
  g.userData = { cm, wings, ...f };
  return g;
}

// Dozy the Dream Sheep (World 16): a woolly cloud sheep floating in a nightcap.
// Same pattern as King Grumblecloud.
function buildSheep() {
  const g = new THREE.Group();
  const cm = mat('#fff4fc', { roughness: 0.9 });
  [[0, 0, 0, 1.0], [-0.7, 0.2, 0, 0.7], [0.6, 0.3, 0, 0.7], [-0.3, 0.6, 0.1, 0.65], [0.3, -0.35, 0.2, 0.6], [-0.6, -0.35, 0.1, 0.55]].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cm); puff.position.set(x, y, z); g.add(puff);
  });
  const skin = mat('#6a5a8a', { roughness: 0.6 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), skin); head.position.set(0.15, 0.05, 0.85); head.scale.set(1, 0.9, 0.7); g.add(head);
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), skin); ear.position.set(0.15 + sd * 0.5, 0.2, 0.75); ear.scale.set(1.6, 0.6, 0.6); g.add(ear);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 8), skin); leg.position.set(sd * 0.45, -0.95, 0.2); g.add(leg);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.95, 12), mat('#8ab0ff', { roughness: 0.6 })); cap.position.set(0.2, 1.15, 0.2); cap.rotation.z = -0.5; g.add(cap);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat('#fff4a0', { emissive: '#b3a030', emissiveIntensity: 0.4 })); bob.position.set(0.62, 1.48, 0.2); g.add(bob);
  const f = face(g, 0.15, 0.1, 1.15);
  g.userData = { cm, ...f };
  return g;
}

// Puffy the Ember Drake (World 13): a round little dragon with stubby wings.
// Same pattern as King Grumblecloud: it flies over, drops warm embers, gets
// tired and sinks low.
function buildDrake() {
  const g = new THREE.Group();
  const cm = mat('#ff7a4a', { roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 14), cm); body.scale.set(1.15, 1, 0.9); g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), mat('#ffd08a', { roughness: 0.7 })); belly.position.set(0, -0.25, 0.5); belly.scale.set(1, 0.9, 0.5); g.add(belly);
  const wm = mat('#ffb04a', { roughness: 0.6, side: THREE.DoubleSide });
  const wings = [];
  for (const sd of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sd * 0.8, 0.5, -0.3); g.add(w);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.9, 3), wm); m.position.set(sd * 0.7, 0.3, 0); m.rotation.z = sd > 0 ? 0.3 : Math.PI - 0.3; w.add(m);
    wings.push(w);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 6), mat('#fff0c8')); horn.position.set(sd * 0.4, 1.05, 0.2); horn.rotation.z = -sd * 0.3; g.add(horn);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.1, 8), cm); tail.position.set(-1.2, -0.4, -0.2); tail.rotation.z = 1.9; g.add(tail);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), mat('#ffd04a')); sp.position.set(-0.4 + i * 0.4, 1.0 - Math.abs(i - 1) * 0.08, -0.4); g.add(sp); }
  const f = face(g, 0.15, 0.72, 0.85);
  g.userData = { cm, wings, ...f };
  return g;
}

function buildBonbon() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  // A round sweet in a shiny pink wrapper, with a cream swirl and twisted ends
  const candy = mat('#ff7ab8', { roughness: 0.35, metalness: 0.05 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.2, 24, 18), candy);
  ball.position.y = 1.2; ball.scale.z = 0.85; body.add(ball);
  const swirl = mat('#fff4fa', { roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.205, 0.07, 6, 32), swirl);
    r.position.y = 1.2; r.rotation.set(Math.PI / 2 + (i - 1) * 0.5, 0, 0.4); r.scale.z = 0.85; body.add(r);
  }
  for (const sd of [-1, 1]) {
    const tw = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 8), mat('#ffd166', { roughness: 0.3, metalness: 0.2 }));
    tw.position.set(sd * 1.55, 1.2, 0); tw.rotation.z = sd * Math.PI / 2; body.add(tw);
  }
  const f = face(body, 1.3, 1.02, 1.1);
  g.userData = { body, candy, ...f };
  return g;
}

function buildGrumblebark() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);   // bends down when sleepy (pivot at the roots)
  const bark = mat('#6b4a36', { roughness: 0.95, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.2, 10), bark);
  trunk.position.y = 2.1; body.add(trunk);
  const leaves = mat('#3f8f5f', { roughness: 0.9, flatShading: true });
  for (const [x, y, r] of [[0, 5.0, 1.7], [-1.3, 4.5, 1.2], [1.3, 4.6, 1.25], [-0.6, 5.9, 1.1], [0.7, 5.8, 1.15]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaves); c.position.set(x, y, -0.2); body.add(c);
  }
  // Branch arms
  for (const sd of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.6, 6), bark);
    arm.position.set(sd * 1.4, 3.0, 0.1); arm.rotation.z = -sd * 1.0; body.add(arm);
  }
  // Root feet
  for (const sd of [-1, 0, 1]) {
    const rt = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), bark);
    rt.position.set(sd * 1.1, 0.25, 0.3); rt.rotation.z = Math.PI / 2 * sd * 0.9; g.add(rt);
  }
  const f = face(body, 2.6, 1.0, 1.2);
  // a mossy beard
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mat('#7fbf5f', { roughness: 1 }));
  moss.scale.set(1.2, 0.5, 0.5); moss.position.set(0, 1.75, 1.0); body.add(moss);
  g.userData = { body, leaves, ...f };
  return g;
}

// Sir Huffalot (World 6): a big puffy cloud with round cheeks. It breathes in
// (cheeks swell), then blows a long gust that pushes you toward the thistles at
// the far side; then it blows little puffs that roll along the floor. Out of
// breath it sags down low: hop on top.
// look 'dust' (World 12, Whirly Dune): the same, but a swirl of golden sand with a jewel on top
function buildPuff(look) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const cm = mat(look === 'thunder' ? '#7a7aa0' : look === 'dust' ? '#e8c890' : look === 'ghost' ? '#f4f0ff' : '#f4f8ff', { roughness: 1, ...(look === 'ghost' ? { transparent: true, opacity: 0.92, emissive: '#a8a0d8', emissiveIntensity: 0.3 } : {}) });
  if (look === 'ghost') {   // Grandpa Snooze (World 14): a big old ghost in a sheet, with a nightcap
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), cm); head.position.y = 2.4; body.add(head);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 2.2, 20, 1, true), cm); robe.position.y = 1.2; body.add(robe);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const tl = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 8), cm); tl.rotation.x = Math.PI; tl.position.set(Math.cos(a) * 1.5, -0.1, Math.sin(a) * 1.5); body.add(tl); }
  } else for (const [x, y, r] of [[0, 1.9, 1.6], [-1.2, 1.3, 1.1], [1.2, 1.4, 1.15], [-0.5, 3.0, 1.0], [0.7, 2.9, 1.05], [0, 0.8, 1.2]]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cm); c.position.set(x, y, 0); body.add(c);
  }
  const cheeks = [];
  for (const sd of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mat('#ffb3cf', { roughness: 0.8 }));
    ch.position.set(sd * 0.95, 1.55, 1.25); body.add(ch); cheeks.push(ch);
  }
  // a little blue feather cap
  const cap = new THREE.Mesh(look === 'ghost' ? new THREE.ConeGeometry(0.7, 1.6, 12) : look === 'dust' ? new THREE.OctahedronGeometry(0.4, 0) : new THREE.ConeGeometry(0.35, 1.0, 10), mat(look === 'ghost' ? '#8a7fd0' : look === 'dust' ? '#7fd8ff' : '#6fc8ff', { roughness: 0.5, ...(look === 'dust' ? { emissive: '#2f8fbf', emissiveIntensity: 0.5 } : {}) }));
  cap.position.set(0.3, 4.0, 0); cap.rotation.z = -0.4; body.add(cap);
  if (look === 'thunder') {   // Thundertot (World 19): a little storm cloud with a yellow lightning bolt for a cap
    cap.visible = false;
    const bolt = new THREE.Shape(); [[0, 0.9], [0.45, 0.9], [0.15, 0.25], [0.5, 0.25], [-0.15, -0.9], [0.05, -0.1], [-0.3, -0.1]].forEach(([x, y], i) => i ? bolt.lineTo(x, y) : bolt.moveTo(x, y));
    const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(bolt, { depth: 0.2, bevelEnabled: false }), mat('#ffe04a', { emissive: '#c0a000', emissiveIntensity: 0.6 }));
    bm.position.set(0.4, 4.2, -0.1); bm.rotation.z = -0.3; body.add(bm);
  }
  const f = face(body, 2.0, 1.45, 1.1);
  g.userData = { body, cm, cheeks, ...f };
  return g;
}

function buildPinecone() {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 7), mat('#8a5a3a', { roughness: 0.8, flatShading: true }));
  m.rotation.z = Math.PI;
  return m;
}

function buildRoot() {
  const g = new THREE.Group();
  const r = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.8, 6), mat('#7a5238', { roughness: 0.9, flatShading: true }));
  r.position.y = 0.9; g.add(r);
  const dirt = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), mat('#5a4030', { roughness: 1 }));
  dirt.scale.set(1.3, 0.35, 0.8); g.add(dirt);
  g.userData = { r, dirt };
  return g;
}

function buildGumball(color) {
  return new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), mat(color, { roughness: 0.25 }));
}

function buildShard() {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 5), mat('#9ff4ff', { emissive: '#4fd8ff', emissiveIntensity: 0.6, roughness: 0.2 }));
  m.rotation.z = Math.PI;   // point down
  return m;
}

// The arena: hops so far shown as little hearts in the HUD (handled by main.js).
export function buildBoss(level, world, scene) {
  const e = level.entities.find(o => o.type === 'boss');
  if (!e) return null;
  const kind = e.kind || 'grumblecloud';
  const mesh = kind === 'rumblestone' ? buildRumblestone() : kind === 'yeti' ? buildYeti() : kind === 'robot' ? buildRobot() : kind === 'moth' ? buildMoth() : kind === 'drake' ? buildDrake() : kind === 'sheep' ? buildSheep() : kind === 'whale' ? buildWhale() : kind === 'gloom' ? buildGloom() : kind === 'bonbon' ? buildBonbon() : kind === 'crab' ? buildCrab() : kind === 'frog' ? buildFrog() : kind === 'fish' ? buildFish() : kind === 'teddy' ? buildTeddy() : kind === 'grumblebark' ? buildGrumblebark() : kind === 'puff' ? buildPuff(e.look) : buildGrumblecloud(kind === 'storm');
  const S = kind === 'storm' ? 1.6 : 1;   // the Grumble Storm is a much bigger cloud
  mesh.scale.setScalar(S);
  const cloudy = kind === 'grumblecloud' || kind === 'storm' || kind === 'moth' || kind === 'drake' || kind === 'sheep' || kind === 'whale' || kind === 'gloom';
  scene.add(mesh);
  const floor = e.y, ceil = e.ceil ?? world.h - 1;
  const b = {
    kind, name: e.look === 'thunder' ? 'Thundertot' : e.look === 'dust' ? 'Whirly Dune' : e.look === 'ghost' ? 'Grandpa Snooze' : BOSS_NAMES[kind], tip: e.look ? BOSS_TIPS[e.look] : BOSS_TIPS[kind], look: e.look, mesh, floor, ceil,
    x0: e.x0 ?? 6, x1: e.x1 ?? level.size[0] - 2,
    hits: 0, state: 'intro', t: 0, x: e.x + 0.5, y: 0, dir: -1, shards: [], happyT: 0,
  };
  const shardRoot = new THREE.Group(); scene.add(shardRoot);
  const pool = Array.from({ length: 6 }, () => {
    const m = kind === 'grumblebark' ? buildPinecone() : buildShard();
    if (kind === 'robot') { m.material = m.material.clone(); m.material.color.set('#c8c8d8'); m.material.emissive.set('#404050'); } m.visible = false; shardRoot.add(m);
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.visible = false; shardRoot.add(glint);
    return { m, glint, state: 'off', x: 0, y: 0, vy: 0, t: 0 };
  });
  b.shards = pool;
  const GUM = ['#7fd8ff', '#ffe066', '#9dffb0', '#c9a2ff'];
  const gums = Array.from({ length: 6 }, (_, i) => {
    const m = buildGumball(GUM[i % 4]); m.visible = false; shardRoot.add(m);
    return { m, on: false, x: 0, dir: 1, sp: 6 };
  });
  b.gums = gums;
  if (kind === 'puff') for (const gm of gums) gm.m.material.color.set(e.look === 'thunder' ? '#9a9ac0' : e.look === 'dust' ? '#e8c890' : e.look === 'ghost' ? '#e8e0ff' : '#dfe9f5');
  if (kind === 'crab') for (const gm of gums) gm.m.material.color.set('#fff6ee');   // pearls
  if (kind === 'frog') for (const gm of gums) gm.m.material.color.set('#9fd86a');   // seed pods
  if (kind === 'fish') for (const gm of gums) gm.m.material.color.set('#e8f0ff');   // silver bubbles
  if (kind === 'teddy') for (const gm of gums) gm.m.material.color.set('#4ab0ff');   // marbles
  const roots = Array.from({ length: 3 }, () => {
    const m = buildRoot(); m.visible = false; shardRoot.add(m);
    return { m, state: 'off', x: 0, t: 0 };
  });
  b.roots = roots;
  // lightning bolts (the Grumble Storm): a sparkle on the floor, then a strike
  const bolts = Array.from({ length: 3 }, () => {
    const g = new THREE.Group();
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.2), new THREE.MeshBasicMaterial({ color: '#fff27a' }));
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: '#ffe066' }));
    g.add(bolt, mark); g.visible = false; shardRoot.add(g);
    return { g, bolt, mark, state: 'off', x: 0, t: 0 };
  });
  b.bolts = bolts;
  b.boltT = 0;

  const W = kind === 'rumblestone' || kind === 'yeti' || kind === 'robot' ? 2.4 : kind === 'bonbon' ? 2.4 : kind === 'crab' ? 3.2 : kind === 'frog' ? 3.0 : kind === 'fish' ? 3.2 : kind === 'teddy' ? 3.6 : kind === 'grumblebark' ? 2.4 : kind === 'puff' ? 3.2 : 3.6;
  const H = kind === 'rumblestone' || kind === 'yeti' || kind === 'robot' ? 2.3 : kind === 'bonbon' ? 2.4 : kind === 'crab' ? 1.9 : kind === 'frog' ? 2.4 : kind === 'fish' ? 2.4 : kind === 'teddy' ? 2.6 : kind === 'grumblebark' ? 6.5 : kind === 'puff' ? 4.0 : 2.0;
  const ground = kind === 'rumblestone' || kind === 'yeti' || kind === 'robot' || kind === 'bonbon' || kind === 'crab' || kind === 'frog' || kind === 'fish' || kind === 'teddy' || kind === 'grumblebark' || kind === 'puff';
  const hoverY = floor + (S > 1 ? 7.2 : 5.8), tiredY = floor + 1.25 * S;   // (hover low enough to stay on screen)
  b.w = W; b.h = H;

  b.reset = () => {
    b.hits = 0; b.state = 'intro'; b.t = 0; b.happyT = 0; b.x = e.x + 0.5; b.dir = -1;
    b.y = ground ? floor : hoverY; b.jumps = 0;
    for (const s of pool) { s.state = 'off'; s.m.visible = false; s.glint.visible = false; }
    for (const gm of gums) { gm.on = false; gm.m.visible = false; }
    for (const r of roots) { r.state = 'off'; r.m.visible = false; }
    for (const o of bolts) { o.state = 'off'; o.g.visible = false; }
    b.bend = 0; b.cycle = 0; b.boltT = 0;
    const u = mesh.userData;
    if (u.cm) u.cm.color.set(kind === 'storm' ? '#5d547f' : kind === 'moth' ? '#5a4a8a' : kind === 'drake' ? '#ff7a4a' : kind === 'sheep' ? '#fff4fc' : kind === 'whale' ? '#7a8aff' : kind === 'gloom' ? '#3a2f5a' : '#8f86b8');
    if (u.rock) u.rock.color.set(kind === 'yeti' ? '#e8f2ff' : kind === 'robot' ? '#e0b050' : '#8370b5');
    if (u.candy) u.candy.color.set('#ff7ab8');
    if (u.leaves) u.leaves.color.set('#3f8f5f');
    if (kind === 'puff') u.cm.color.set(e.look === 'thunder' ? '#7a7aa0' : e.look === 'dust' ? '#e8c890' : e.look === 'ghost' ? '#f4f0ff' : '#f4f8ff');
    u.mouth.rotation.z = 0; u.mouth.position.y = kind === 'grumblebark' ? 2.6 - 0.38 * 1.2 : kind === 'puff' ? 2.0 - 0.42 : (ground ? 1.3 - 0.38 * 1.1 : 0.15 - 0.38 * 1.3);
  };
  b.reset();

  const go = (s) => { b.state = s; b.t = 0; };
  const clampX = (x) => Math.max(b.x0 + W / 2 + 0.5, Math.min(b.x1 - W / 2 - 0.5, x));
  const happy = (ctx) => {
    go('happy');
    for (const s of pool) { s.state = 'off'; s.m.visible = false; s.glint.visible = false; }
    for (const gm of gums) { gm.on = false; gm.m.visible = false; }
    for (const r of roots) { r.state = 'off'; r.m.visible = false; }
    for (const o of bolts) { o.state = 'off'; o.g.visible = false; }
    ctx.emit('bossHappy', { x: b.x, y: b.y + (ground ? H : 0), name: b.name });
  };
  const hopOff = (p, top, ctx) => {
    p.y = top; p.vy = derived().jumpVelocity * (ctx.jumpHeld ? 1.1 : 0.9);
    p.rising = false; p.refillWings('stomp');
  };

  b.step = (dt, p, ctx) => {
    b.t += dt;
    const k = b.hits;   // gets a little quicker after each hop
    // ---- falling shards ----
    for (const s of pool) {
      if (s.state === 'warn') { s.t += dt; if (s.t > 0.9) { s.state = 'fall'; s.vy = 0; } }
      else if (s.state === 'fall') {
        s.vy = Math.min(16, s.vy + 30 * dt); s.y -= s.vy * dt;
        if (!p.dead && !p.rescue && overlap(p, s.x - 0.22, s.y - 0.55, s.x + 0.22, s.y + 0.4)) p.kill('hazard');
        if (s.y - 0.55 <= floor) { s.state = 'off'; ctx.emit('icicleShatter', { x: s.x, y: floor + 0.3 }); }
      }
    }
    if (b.state === 'happy') { b.happyT += dt; return; }

    if (cloudy) {
      // ---- lightning (the Grumble Storm, while it drifts and rains) ----
      if (kind === 'storm') {
        for (const o of bolts) {
          if (o.state === 'warn') { o.t += dt; if (o.t > 0.9) { o.state = 'strike'; o.t = 0; ctx.emit('bossBonk', { x: o.x, y: floor + 0.3 }); } }
          else if (o.state === 'strike') {
            o.t += dt;
            if (!p.dead && !p.rescue && overlap(p, o.x - 0.45, floor, o.x + 0.45, floor + 12)) p.kill('hazard');
            if (o.t > 0.35) o.state = 'off';
          }
        }
        if (b.state === 'drift' || b.state === 'warn' || b.state === 'rain') {
          b.boltT += dt;
          if (b.boltT > 2.0 - k * 0.3) {
            b.boltT = 0;
            const o = bolts.find(q => q.state === 'off');
            if (o) Object.assign(o, { state: 'warn', t: 0, x: Math.max(b.x0 + 1, Math.min(b.x1 - 1, p.x)) });
          }
        }
      }
      if (b.state === 'intro') { if (b.t > 1.2) go('drift'); }
      else if (b.state === 'drift') {
        const want = clampX(p.x), sp = 3 + k;
        b.x += Math.max(-sp * dt, Math.min(sp * dt, want - b.x));
        b.y += (hoverY - b.y) * Math.min(1, dt * 3);
        if (b.t > 2.2 - k * 0.3) go('warn');
      } else if (b.state === 'warn') {
        if (Math.random() < 0.15) ctx.rain(b.x + (Math.random() - 0.5) * 2.2, b.y - 0.8);
        if (b.t > 0.85 - k * 0.1) { go('rain'); ctx.emit('bossRain', { x: b.x }); }
      } else if (b.state === 'rain') {
        if (Math.random() < 0.95) ctx.rain(b.x + (Math.random() - 0.5) * 2.2 * S, b.y - 0.8 * S);
        if (Math.random() < 0.5) ctx.rain(b.x + (Math.random() - 0.5) * 2.2 * S, b.y - 0.8 * S);
        if (!p.dead && !p.rescue && overlap(p, b.x - 1.1 * S, floor - 1, b.x + 1.1 * S, b.y - 0.7 * S)) p.kill('hazard');
        if (b.t > 1.5) { go('sink'); ctx.emit('bossTired', { x: b.x, y: b.y }); }
      } else if (b.state === 'sink' || b.state === 'tired') {
        b.y += (tiredY - b.y) * Math.min(1, dt * 5);
        if (b.state === 'sink' && b.t > 0.5) go('tired');
        if (b.state === 'tired' && b.t > 2.6 - k * 0.3) go('drift');
        // Hop on top of the tired cloud
        const top = b.y + 0.85 * S;
        if (!p.dead && !p.rescue && p.vy < 0 && p.py >= top - 0.45 && overlap(p, b.x - 1.6 * S, b.y - 0.6 * S, b.x + 1.6 * S, top)) {
          hopOff(p, top, ctx);
          b.hits++;
          ctx.emit('bossHit', { x: b.x, y: top, hits: b.hits });
          if (b.hits >= HITS) happy(ctx); else go('hurt');
        }
      } else if (b.state === 'hurt') {
        b.y += (hoverY - b.y) * Math.min(1, dt * 2.5);
        if (b.t > 1.0) go('drift');
      }
      return;
    }

    // ---- rolling gumballs ----
    for (const gm of gums) {
      if (!gm.on) continue;
      gm.x += gm.dir * gm.sp * dt;
      if (gm.x < b.x0 + 0.5 || gm.x > b.x1 - 0.5) { gm.on = false; continue; }
      if (!p.dead && !p.rescue && overlap(p, gm.x - 0.38, floor, gm.x + 0.38, floor + 0.8)) p.kill('hazard');
    }

    // ---- roots poking up ----
    for (const r of roots) {
      if (r.state === 'warn') { r.t += dt; if (r.t > 0.75) { r.state = 'up'; r.t = 0; ctx.emit('bossStamp', { x: r.x, y: floor }); } }
      else if (r.state === 'up') {
        r.t += dt;
        if (!p.dead && !p.rescue && r.t > 0.05 && overlap(p, r.x - 0.35, floor, r.x + 0.35, floor + 1.6)) p.kill('hazard');
        if (r.t > 0.9) r.state = 'off';
      }
    }

    if (kind === 'puff') {
      // stays put on the right; sags low when out of breath
      b.bend += ((b.state === 'tired' ? 1 : 0) - b.bend) * Math.min(1, dt * 4);
      const h = H - b.bend * 2.3, top = floor + h;
      const touching = !p.dead && !p.rescue && overlap(p, b.x - W / 2 + 0.2, floor, b.x + W / 2 - 0.2, top);
      const fromAbove = p.vy < 0 && p.py >= top - 0.5;
      if (b.state === 'intro') { if (b.t > 1.2) go('idle'); }
      else if (b.state === 'idle') {
        if (b.t > 1.0 - k * 0.2) { go(b.cycle % 2 === 0 ? 'inhale' : 'puffs'); ctx.emit('bossStamp', { x: b.x, y: floor }); }
      } else if (b.state === 'inhale') {
        if (b.t > 1.0) { go('blow'); ctx.emit('bossRain', { x: b.x }); }
      } else if (b.state === 'blow') {
        // a long gust toward the thistles: run against it
        if (!p.dead && !p.rescue && p.x < b.x) { p.windT = 2; p.windV = -(4.6 + k * 0.4); }
        if (b.t > 2.4) { b.cycle++; go('idle'); }
      } else if (b.state === 'puffs') {
        const n = 2 + k, gap = 1.0;
        for (let i = 0; i < n; i++) {
          if (b.t - dt < 0.3 + i * gap && b.t >= 0.3 + i * gap) {
            const gm = gums.find(o => !o.on);
            if (gm) Object.assign(gm, { on: true, x: b.x - W / 2 - 0.4, dir: -1, sp: 5 + k * 0.5 });
          }
        }
        if (b.t > 0.3 + n * gap + 0.6) { b.cycle++; go('tired'); ctx.emit('bossTired', { x: b.x, y: floor + 2 }); }
      } else if (b.state === 'tired') {
        if (b.t > 3.6 - k * 0.4) go('idle');
      } else if (b.state === 'hurt') {
        if (b.t > 1.0) go('idle');
      }
      if (touching) {
        if (fromAbove) {
          hopOff(p, top, ctx);
          if (b.state === 'tired' && b.bend > 0.6) {
            b.hits++;
            ctx.emit('bossHit', { x: b.x, y: top, hits: b.hits });
            if (b.hits >= HITS) happy(ctx); else go('hurt');
          } else ctx.emit('boing', { x: p.x, y: p.y });
        } else {
          const side = p.x < b.x ? -1 : 1;
          p.x = b.x + side * (W / 2 - 0.2 + p.hw + 0.01);
          if (Math.sign(p.vx) === -side) p.vx = 0;
        }
      }
      return;
    }

    if (kind === 'grumblebark') {
      // the tree stays put; its height shrinks as it bends down to sleep
      const sleepy = b.state === 'sleepy' || b.state === 'nod';
      const h = H - b.bend * 4.1;
      const touching = !p.dead && !p.rescue && overlap(p, b.x - W / 2 + 0.2, floor, b.x + W / 2 - 0.2, floor + h);
      const top = floor + h;
      const fromAbove = p.vy < 0 && p.py >= top - 0.5;
      b.bend += ((b.state === 'sleepy' ? 1 : 0) - b.bend) * Math.min(1, dt * 4);
      const drop = (n) => {
        for (let i = 0; i < n; i++) {
          const s = pool.find(o => o.state === 'off'); if (!s) break;
          let x = i === 0 ? p.x : b.x0 + 2 + Math.random() * (b.x - W - b.x0 - 3);
          x = Math.max(b.x0 + 1, Math.min(b.x - W / 2 - 0.8, x));
          Object.assign(s, { state: 'warn', t: -i * 0.3, x, y: ceil - 0.6, vy: 0 });
        }
      };
      const poke = () => {
        const xs = [p.x, p.x - 3.5, p.x + 3.5].map(x => Math.max(b.x0 + 1, Math.min(b.x - W / 2 - 0.8, x)));
        roots.forEach((r, i) => Object.assign(r, { state: 'warn', t: -i * 0.2, x: xs[i] }));
      };
      if (b.state === 'intro') { if (b.t > 1.2) go('idle'); }
      else if (b.state === 'idle') {
        if (b.t > 1.1 - k * 0.2) { go(b.cycle % 2 === 0 ? 'shake' : 'rumble'); ctx.emit(b.cycle % 2 === 0 ? 'bossRain' : 'bossStamp', { x: b.x, y: floor }); }
      } else if (b.state === 'shake') {
        if (b.t > 0.8) { drop(3 + k); b.cycle++; go('idle'); }
      } else if (b.state === 'rumble') {
        if (b.t > 0.3) { poke(); b.cycle++; go('wait'); }
      } else if (b.state === 'wait') {
        if (b.t > 1.8) { go('sleepy'); ctx.emit('bossTired', { x: b.x, y: floor + 4 }); }
      } else if (b.state === 'sleepy') {
        if (b.t > 4.2 - k * 0.4) go('idle');
      } else if (b.state === 'hurt') {
        if (b.t > 1.0) go('idle');
      }
      if (touching) {
        if (fromAbove) {
          hopOff(p, top, ctx);
          if (b.state === 'sleepy' && b.bend > 0.6) {
            b.hits++;
            ctx.emit('bossHit', { x: b.x, y: top, hits: b.hits });
            if (b.hits >= HITS) happy(ctx); else go('hurt');
          } else ctx.emit('boing', { x: p.x, y: p.y });
        } else {
          const side = p.x < b.x ? -1 : 1;
          p.x = b.x + side * (W / 2 - 0.2 + p.hw + 0.01);
          if (Math.sign(p.vx) === -side) p.vx = 0;
        }
      }
      return;
    }

    if (kind === 'bonbon' || kind === 'crab' || kind === 'frog' || kind === 'fish' || kind === 'teddy') {
      const left = b.x0 + W / 2 + 0.6, right = b.x1 - W / 2 - 0.6;
      const touching = !p.dead && !p.rescue && overlap(p, b.x - W / 2 + 0.2, b.y, b.x + W / 2 - 0.2, b.y + H);
      const top = b.y + H;
      const fromAbove = p.vy < 0 && p.py >= top - 0.5;
      if (b.state === 'intro') { b.dir = p.x < b.x ? -1 : 1; if (b.t > 1.2) go('idle'); }
      else if (b.state === 'idle') {
        b.dir = p.x < b.x ? -1 : 1;
        if (b.t > 1.0 - k * 0.2) { go('warn'); ctx.emit('bossStamp', { x: b.x, y: floor }); }
      } else if (b.state === 'warn') {
        if (b.t > 0.7 - k * 0.1) {
          b.hx0 = b.x; b.hx1 = Math.max(left, Math.min(right, p.x)); go('hop');
        }
      } else if (b.state === 'hop') {
        const T = 1.15, f = Math.min(1, b.t / T);
        b.x = b.hx0 + (b.hx1 - b.hx0) * f;
        b.y = floor + 4 * 6 * f * (1 - f);
        if (f >= 1) {
          b.y = floor; b.jumps++;
          ctx.emit('bossBonk', { x: b.x, y: floor + 0.3 });
          for (const d of [-1, 1]) {
            const gm = gums.find(o => !o.on); if (!gm) break;
            Object.assign(gm, { on: true, x: b.x + d * (W / 2 + 0.2), dir: d, sp: 5.5 + k });
          }
          if (b.jumps >= 2) { b.jumps = 0; go('tired'); ctx.emit('bossTired', { x: b.x, y: floor }); }
          else go('idle');
        }
      } else if (b.state === 'tired') {
        if (b.t > 3.2 - k * 0.4) go('idle');
      } else if (b.state === 'hurt') {
        if (b.t > 1.0) go('idle');
      }
      if (touching) {
        if (fromAbove) {
          hopOff(p, top, ctx);
          if (b.state === 'tired') {
            b.hits++;
            ctx.emit('bossHit', { x: b.x, y: top, hits: b.hits });
            if (b.hits >= HITS) happy(ctx); else go('hurt');
          } else ctx.emit('boing', { x: p.x, y: p.y });
        } else if (b.state === 'hop') p.kill('hazard');
        else {
          const side = p.x < b.x ? -1 : 1;
          p.x = b.x + side * (W / 2 - 0.2 + p.hw + 0.01);
          if (Math.sign(p.vx) === -side) p.vx = 0;
        }
      }
      return;
    }

    // ---- Rumblestone ----
    const left = b.x0 + W / 2 + 0.3, right = b.x1 - W / 2 - 0.3;
    b.y = floor;
    const touching = !p.dead && !p.rescue && overlap(p, b.x - W / 2 + 0.15, floor, b.x + W / 2 - 0.15, floor + H);
    const top = floor + H;
    const fromAbove = p.vy < 0 && p.py >= top - 0.45;
    if (b.state === 'intro') { b.dir = p.x < b.x ? -1 : 1; if (b.t > 1.2) go('warn'); }
    else if (b.state === 'idle') {
      b.dir = p.x < b.x ? -1 : 1;
      if (b.t > 1.3 - k * 0.25) { go('warn'); ctx.emit('bossStamp', { x: b.x, y: floor }); }
    } else if (b.state === 'warn') {
      // it always charges toward the far wall, so the way to dodge is up and over
      b.dir = b.x < (b.x0 + b.x1) / 2 ? 1 : -1;
      if (b.t > 0.85 - k * 0.1) go('charge');
    } else if (b.state === 'charge') {
      b.x += b.dir * (8 + k * 1.5) * dt;
      if (b.x <= left || b.x >= right) {
        b.x = Math.max(left, Math.min(right, b.x));
        go('dizzy'); ctx.emit('bossBonk', { x: b.x + b.dir * W / 2, y: floor + 1 });
        // the bonk shakes crystal shards loose (after the first hop)
        const n = k * 2;
        for (let i = 0; i < n; i++) {
          const s = pool.find(o => o.state === 'off'); if (!s) break;
          let x;
          do { x = b.x0 + 2 + Math.random() * (b.x1 - b.x0 - 4); } while (Math.abs(x - b.x) < 2.5);
          Object.assign(s, { state: 'warn', t: -i * 0.35, x, y: ceil - 0.6, vy: 0 });
        }
      }
    } else if (b.state === 'dizzy') {
      if (b.t > 3.4 - k * 0.4) go('idle');
    } else if (b.state === 'hurt') {
      if (b.t > 1.0) go('idle');
    }
    if (touching) {
      if (fromAbove) {
        hopOff(p, top, ctx);
        if (b.state === 'dizzy') {
          b.hits++;
          ctx.emit('bossHit', { x: b.x, y: top, hits: b.hits });
          if (b.hits >= HITS) happy(ctx); else go('hurt');
        } else ctx.emit('boing', { x: p.x, y: p.y });   // bonk! too pointy to hop on right now
      } else if (b.state === 'charge') p.kill('hazard');
      else {
        // just a gentle push out to the side
        const side = p.x < b.x ? -1 : 1;
        p.x = b.x + side * (W / 2 - 0.15 + p.hw + 0.01);
        if (Math.sign(p.vx) === -side) p.vx = 0;
      }
    }
  };

  b.animate = (dt, time) => {
    const u = mesh.userData;
    const angry = b.state === 'warn' || b.state === 'rain' || b.state === 'charge' || b.state === 'hop' || b.state === 'shake' || b.state === 'rumble' || b.state === 'inhale' || b.state === 'blow' || b.state === 'puffs';
    const dazed = b.state === 'tired' || b.state === 'sink' || b.state === 'dizzy' || b.state === 'hurt' || b.state === 'sleepy';
    const isHappy = b.state === 'happy';
    // Face: eyes follow, brows frown, stars when dazed, smile when happy
    u.stars.visible = dazed;
    if (dazed) u.stars.children.forEach((s, i) => {
      const a = time * 4 + s.userData.a;
      s.position.set(Math.cos(a) * 0.7, (kind === 'grumblebark' ? 3.6 : ground ? 2.6 : 1.1) + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.4);
      s.rotation.y = time * 6;
    });
    u.brows.forEach((br, i) => { const side = i ? 1 : -1; br.rotation.z = side * (isHappy ? -0.15 : dazed ? -0.45 : angry ? 0.6 : 0.35); });
    u.mouth.rotation.z = isHappy ? Math.PI : 0;
    for (const o of bolts) {
      o.g.visible = o.state !== 'off';
      if (!o.g.visible) continue;
      o.g.position.set(o.x, floor, 0.3);
      o.mark.visible = o.state === 'warn' && Math.sin(time * 30) > -0.3; o.mark.position.y = 0.35; o.mark.rotation.y = time * 8;
      o.bolt.visible = o.state === 'strike';
      const top = b.y - 0.5 * S - floor;
      o.bolt.scale.y = Math.max(0.1, top); o.bolt.position.y = top / 2; o.bolt.rotation.z = Math.sin(time * 60) * 0.06;
    }
    if (cloudy) {
      if (u.wings) u.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(time * (dazed ? 3 : 9)) * 0.45); });
      const target = kind === 'gloom' ? (isHappy ? '#c8b0ff' : angry ? '#2a2048' : dazed ? '#5a4a80' : '#3a2f5a') : kind === 'whale' ? (isHappy ? '#a8b8ff' : angry ? '#5a5ad8' : dazed ? '#9aa8ff' : '#7a8aff') : kind === 'sheep' ? (isHappy ? '#ffffff' : angry ? '#d8c8f0' : dazed ? '#f0e8ff' : '#fff4fc') : kind === 'drake' ? (isHappy ? '#ffb08a' : angry ? '#e8502a' : dazed ? '#ffa080' : '#ff7a4a') : kind === 'moth' ? (isHappy ? '#e8e0ff' : angry ? '#3a2a6a' : dazed ? '#9a8ac8' : '#5a4a8a') : isHappy ? '#ffffff' : kind === 'storm' ? (angry ? '#463e66' : dazed ? '#8a80b8' : '#5d547f') : angry ? '#6f6699' : dazed ? '#b3abd6' : '#8f86b8';
      u.cm.color.lerp(new THREE.Color(target), Math.min(1, dt * 5));
      mesh.position.set(b.x, b.y + Math.sin(time * 1.6) * 0.12 + (b.state === 'warn' ? Math.sin(time * 45) * 0.05 : 0), 0.2);
      if (isHappy) mesh.position.y = b.y + Math.min(3, b.happyT * 1.2) + Math.sin(time * 2) * 0.15;
      mesh.rotation.z = dazed ? Math.sin(time * 3) * 0.08 : 0;
    } else if (kind === 'puff') {
      const target = b.look === 'thunder' ? (isHappy ? '#c8d0ff' : b.state === 'blow' || b.state === 'inhale' ? '#5a5a80' : '#7a7aa0') : b.look === 'ghost' ? (isHappy ? '#ffffff' : b.state === 'blow' || b.state === 'inhale' ? '#d8d0f8' : '#f4f0ff') : b.look === 'dust' ? (isHappy ? '#fff0c8' : b.state === 'blow' || b.state === 'inhale' ? '#d8b070' : '#e8c890') : isHappy ? '#ffffff' : b.state === 'blow' || b.state === 'inhale' ? '#e6eefc' : '#f4f8ff';
      if (b.look === 'dust') u.body.rotation.y += dt * (b.state === 'blow' ? 6 : 1.5);
      u.cm.color.lerp(new THREE.Color(target), Math.min(1, dt * 4));
      mesh.position.set(b.x + (b.state === 'blow' ? Math.sin(time * 40) * 0.04 : 0), b.y, 0.2);
      const swell = b.state === 'inhale' ? Math.min(1, b.t) * 0.18 : b.state === 'blow' ? 0.18 * (1 - Math.min(1, b.t / 2.4)) : 0;
      u.body.scale.set(1 + swell, (1 + swell) * (1 - b.bend * 0.55), 1 + swell);
      u.body.position.y = isHappy ? Math.abs(Math.sin(time * 5)) * 0.4 : 0;
      u.cheeks.forEach(c => c.scale.setScalar(1 + swell * 3));
      u.mouth.scale.set(b.state === 'blow' ? 0.5 : 1, b.state === 'blow' ? 1.6 : 1, 1);
    } else if (kind === 'grumblebark') {
      const target = isHappy ? '#6fdc8a' : b.state === 'shake' ? '#2f7a4a' : '#3f8f5f';
      u.leaves.color.lerp(new THREE.Color(target), Math.min(1, dt * 4));
      mesh.position.set(b.x, b.y, 0.2);
      u.body.rotation.z = b.bend * 0.0 + (b.state === 'shake' ? Math.sin(time * 40) * 0.04 : 0) + (isHappy ? Math.sin(time * 4) * 0.08 : 0);
      u.body.scale.y = 1 - b.bend * 0.6;
      u.body.rotation.x = b.bend * 0.25;
    } else if (kind === 'bonbon' || kind === 'crab' || kind === 'frog' || kind === 'fish' || kind === 'teddy') {
      if (u.key) u.key.rotation.z += dt * (b.state === 'tired' ? 0.5 : 4);
      const target = kind === 'teddy' ? (isHappy ? '#e0b07a' : b.state === 'tired' ? '#a8845a' : '#c8945a') : kind === 'fish' ? (isHappy ? '#e8f0ff' : b.state === 'tired' ? '#a8b8e0' : '#b8d0ff') : kind === 'frog' ? (isHappy ? '#8fd87a' : b.state === 'tired' ? '#7fbf6a' : '#5fae4a') : kind === 'crab' ? (isHappy ? '#ff9a8a' : b.state === 'tired' ? '#ff8a7a' : '#ff5a4a') : isHappy ? '#ffb3d9' : b.state === 'tired' ? '#ff9fcb' : '#ff7ab8';
      if (u.claws) u.claws.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (b.state === 'warn' || b.state === 'hop' ? 0.3 + Math.sin(time * 20) * 0.3 : Math.sin(time * 2 + i) * 0.1); });
      u.candy.color.lerp(new THREE.Color(target), Math.min(1, dt * 4));
      mesh.position.set(b.x + (b.state === 'warn' ? Math.sin(time * 50) * 0.05 : 0), b.y, 0.2);
      mesh.rotation.y = b.dir > 0 ? 0.3 : -0.3;
      const sq = b.state === 'warn' ? 0.75 : b.state === 'tired' ? 0.88 + Math.sin(time * 4) * 0.03 : b.state === 'hop' ? 1.12 : 1;
      u.body.scale.set(1 / Math.sqrt(sq), sq, 1);
      u.body.position.y = isHappy ? Math.abs(Math.sin(time * 6)) * 0.5 : 0;
      u.body.rotation.z = b.state === 'hop' && kind === 'bonbon' ? -b.dir * b.t * 4 : 0;
    } else {
      if (u.key) u.key.rotation.z += dt * (b.state === 'charge' ? 14 : b.state === 'dizzy' ? 0.5 : 3);
      const target = kind === 'robot' ? (isHappy ? '#ffe08a' : b.state === 'dizzy' ? '#c9a060' : '#e0b050') : kind === 'yeti' ? (isHappy ? '#ffffff' : '#e8f2ff') : isHappy ? '#b996ff' : '#8370b5';
      u.rock.color.lerp(new THREE.Color(target), Math.min(1, dt * 4));
      mesh.position.set(b.x + (b.state === 'warn' ? Math.sin(time * 50) * 0.05 : 0), b.y, 0.2);
      mesh.rotation.y = b.dir > 0 ? 0.35 : -0.35;
      const run = b.state === 'charge' ? 18 : b.state === 'warn' ? 30 : 0;
      u.feet.forEach((f, i) => { f.position.y = 0.22 + Math.max(0, Math.sin(time * run + i * Math.PI)) * 0.2; });
      u.body.position.y = isHappy ? Math.abs(Math.sin(time * 6)) * 0.4 : b.state === 'charge' ? Math.abs(Math.sin(time * 18)) * 0.12 : 0;
      u.body.rotation.z = b.state === 'dizzy' ? Math.sin(time * 5) * 0.12 : 0;
    }
    for (const r of roots) {
      r.m.visible = r.state === 'warn' && r.t > 0 || r.state === 'up';
      if (!r.m.visible) continue;
      r.m.position.set(r.x, floor, 0.1);
      const up = r.state === 'up' ? Math.min(1, r.t * 8) : 0;
      r.m.userData.r.scale.y = Math.max(0.05, up); r.m.userData.r.position.y = 0.9 * up;
      r.m.userData.dirt.scale.y = 0.35 + (r.state === 'warn' ? Math.abs(Math.sin(time * 20)) * 0.2 : 0);
    }
    for (const gm of gums) {
      gm.m.visible = gm.on;
      if (gm.on) { gm.m.position.set(gm.x, floor + 0.45, 0.1); gm.m.rotation.z -= gm.dir * gm.sp * dt / 0.45; }
    }
    for (const s of pool) {
      s.m.visible = s.state === 'fall';
      s.glint.visible = s.state === 'warn' && s.t > 0 && Math.sin(time * 30) > -0.3;
      if (s.state === 'fall') s.m.position.set(s.x, s.y, 0);
      if (s.state === 'warn') { s.glint.position.set(s.x, s.y + 0.2, 0.3); s.glint.rotation.y = time * 8; }
    }
  };
  return b;
}
