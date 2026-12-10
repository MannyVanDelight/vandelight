// Level select (after choosing a mode) and the level-complete card.

import { ALL_LEVELS, WORLD1, progress, unlocked, nextLevel } from '../levels.js';

const apples = (list) => [0, 1, 2].map(i => `<i class="apl${list?.[i] ? ' on' : ''}"></i>`).join('');

export function initLevelSelect(h) {
  const box = document.getElementById('levels');
  const done = document.getElementById('done');
  let mode = 'adventure';

  const show = (m) => {
    if (m) mode = m;
    box.querySelector('.sub').textContent = mode === 'math' ? 'Rainbow Gates: times tables, no falling' : 'Adventure';
    const list = box.querySelector('.list');
    list.innerHTML = '';
    for (const l of ALL_LEVELS) {
      const open = unlocked(l.id, h.settings);
      const p = progress[l.id];
      const b = document.createElement('button');
      b.className = 'lvl' + (open ? '' : ' locked') + (l.id === 'sandbox' ? ' practice' : '');
      const num = WORLD1.indexOf(l) + 1;
      b.innerHTML = `<span class="n">${num ? '1-' + num : '★'}</span><span class="t">${l.name}</span><span class="s">${open ? l.blurb : 'Finish the level before'}</span>` +
        (num ? `<span class="p">${apples(p?.apples)}${p?.moon ? '<i class="mn on"></i>' : '<i class="mn"></i>'}${p?.done ? '<b>✓</b>' : ''}</span>` : '');
      b.disabled = !open;
      b.onclick = () => { h.click(); box.hidden = true; h.start(mode, l.id); };
      list.appendChild(b);
    }
    box.hidden = false;
  };
  box.querySelector('.back').onclick = () => { h.click(); box.hidden = true; document.getElementById('title').hidden = false; };

  // run: { id, gems, apples[], moon, total }
  const complete = (run) => {
    const nxt = nextLevel(run.id);
    done.querySelector('.stats').innerHTML =
      `<div class="pill big-pill"><span class="gem"></span>${run.gems}</div>` +
      `<div class="pill big-pill">${apples(run.apples)}</div>` +
      `<div class="pill big-pill"><i class="mn${run.moon ? ' on' : ''}"></i>${run.moon ? 'Moon shard!' : ''}</div>`;
    const nb = done.querySelector('.next');
    nb.hidden = !nxt || run.id === 'sandbox';
    nb.onclick = () => { h.click(); done.hidden = true; h.start(mode, nxt.id); };
    done.querySelector('.replay').onclick = () => { h.click(); done.hidden = true; h.start(mode, run.id); };
    done.querySelector('.levels').onclick = () => { h.click(); done.hidden = true; h.toTitle(); show(); };
    done.hidden = false;
  };

  return { show, complete };
}
