// Worlds, levels, unlocking, and saved progress per level.
// Progress: { [id]: { done, bestGems, apples: [bool, bool, bool], moon } }
// Map nodes are positions on the world map (0–1000 × 0–420).

import { load, save } from './save.js';

export const PRACTICE = { id: 'sandbox', name: 'Practice field', blurb: 'Try every move', node: [70, 330] };
export const WORLDS = [
  {
    n: 1, name: 'Sunny Meadow', theme: 'meadow', practice: PRACTICE,
    levels: [
      { id: 'w1-l1', name: 'Puffcloud Meadow', blurb: 'Bouncy clouds', node: [200, 300] },
      { id: 'w1-l2', name: 'Crumble Clouds', blurb: 'Clouds that drop', node: [330, 200] },
      { id: 'w1-l3', name: 'Crystal Hollow', blurb: 'Dash through crystal', node: [470, 290] },
      { id: 'w1-l4', name: 'Rainbow Rails', blurb: 'Slide along rainbows', node: [610, 170] },
      { id: 'w1-l5', name: 'Springtop Hills', blurb: 'Springs everywhere', node: [750, 270] },
      { id: 'w1-l6', name: 'Meadow Beat', blurb: 'Run to the music', node: [900, 150], beat: true },
    ],
  },
  {
    n: 2, name: 'Glimmer Caves', theme: 'cave', ability: 'Double jump',
    levels: [
      { id: 'w2-l1', name: 'Glow Grotto', blurb: 'Double jump!', node: [90, 300] },
      { id: 'w2-l2', name: 'Drifting Crystals', blurb: 'Moving platforms', node: [240, 190] },
      { id: 'w2-l3', name: 'Icicle Hall', blurb: 'Watch the ceiling', node: [400, 290] },
      { id: 'w2-l4', name: 'Mushroom Dark', blurb: 'Glowing mushrooms', node: [560, 170] },
      { id: 'w2-l5', name: 'Crystal Mine', blurb: 'Mine-cart ride', node: [720, 280] },
      { id: 'w2-l6', name: 'Cave Beat', blurb: 'Run to the music', node: [890, 160], beat: true },
    ],
  },
];
export const CHAIN = WORLDS.flatMap(w => w.levels);
export const ALL_LEVELS = [PRACTICE, ...CHAIN];

export const progress = load('progress', {});
export const levelInfo = (id) => ALL_LEVELS.find(l => l.id === id);
export const worldOf = (id) => WORLDS.find(w => w.levels.some(l => l.id === id) || w.practice?.id === id) || WORLDS[0];
export const nextLevel = (id) => { const i = CHAIN.findIndex(l => l.id === id); return i >= 0 ? CHAIN[i + 1] || null : CHAIN[0]; };

export function unlocked(id, settings) {
  if (id === PRACTICE.id || settings.unlockAll) return true;
  const i = CHAIN.findIndex(l => l.id === id);
  return i <= 0 || !!progress[CHAIN[i - 1].id]?.done;
}
export const worldUnlocked = (w, settings) => unlocked(w.levels[0].id, settings);

// Keep the best of each: gems, every apple ever found, the moon shard.
export function recordRun(id, run) {
  const p = progress[id] ||= { done: false, bestGems: 0, apples: [false, false, false], moon: false };
  p.done = p.done || run.done;
  p.bestGems = Math.max(p.bestGems, run.gems);
  run.apples.forEach((a, i) => { if (a) p.apples[i] = true; });
  p.moon = p.moon || run.moon;
  save('progress', progress);
  return p;
}
