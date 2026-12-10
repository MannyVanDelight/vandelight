// The level list and saved progress per level.
// Progress: { [id]: { done, bestGems, apples: [bool, bool, bool], moon } }

import { load, save } from './save.js';

export const PRACTICE = { id: 'sandbox', name: 'Practice field', blurb: 'Try every move' };
export const WORLD1 = [
  { id: 'w1-l1', name: 'Puffcloud Meadow', blurb: 'Bouncy clouds' },
  { id: 'w1-l2', name: 'Crumble Clouds', blurb: 'Clouds that drop' },
  { id: 'w1-l3', name: 'Crystal Hollow', blurb: 'Dash through crystal' },
  { id: 'w1-l4', name: 'Rainbow Rails', blurb: 'Slide along rainbows' },
  { id: 'w1-l5', name: 'Springtop Hills', blurb: 'Springs everywhere' },
  { id: 'w1-l6', name: 'Meadow Beat', blurb: 'Run to the music' },
];
export const ALL_LEVELS = [PRACTICE, ...WORLD1];

export const progress = load('progress', {});
export const levelInfo = (id) => ALL_LEVELS.find(l => l.id === id);
export const nextLevel = (id) => { const i = WORLD1.findIndex(l => l.id === id); return i >= 0 ? WORLD1[i + 1] || null : WORLD1[0]; };

export function unlocked(id, settings) {
  if (id === PRACTICE.id || settings.unlockAll) return true;
  const i = WORLD1.findIndex(l => l.id === id);
  return i <= 0 || !!progress[WORLD1[i - 1].id]?.done;
}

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
