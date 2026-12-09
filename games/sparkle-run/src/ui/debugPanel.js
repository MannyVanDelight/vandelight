// Live tuning panel (milestone 1). Opens with the ⚙ button or the ` key.
// Changes apply instantly and are remembered on this device.
// "Copy values" puts the current numbers on the clipboard, ready to paste
// over DEFAULT_TUNING in src/tuning.js.

import { tuning, toggles, DEFAULT_TUNING, DEFAULT_TOGGLES, TUNING_UI } from '../tuning.js';
import { load, save, remove } from '../save.js';

const TOGGLE_LABELS = {
  coyote: 'Coyote time', buffer: 'Jump buffer', cornerCorrection: 'Corner correction',
  ledgeAssist: 'Ledge assist', doubleJump: 'Double jump (World 2)', glide: 'Wing glide (World 3)',
  wallKick: 'Wall-kick (World 4)', infiniteDash: 'Infinite dash', slowMotion: 'Slow motion 70%',
  showHitbox: 'Show hitbox',
};

export function initDebugPanel({ onChange, onOpen }) {
  Object.assign(tuning, load('tuning', DEFAULT_TUNING));
  Object.assign(toggles, load('toggles', DEFAULT_TOGGLES));

  const panel = document.getElementById('debug');
  const body = panel.querySelector('.body');
  const readout = panel.querySelector('.readout');
  const persist = () => { save('tuning', tuning); save('toggles', toggles); onChange?.(); };

  const build = () => {
    body.innerHTML = '';
    const tg = document.createElement('div'); tg.className = 'toggles';
    for (const key of Object.keys(DEFAULT_TOGGLES)) {
      const l = document.createElement('label');
      l.innerHTML = `<input type="checkbox"> ${TOGGLE_LABELS[key] || key}`;
      const cb = l.querySelector('input'); cb.checked = toggles[key];
      cb.onchange = () => { toggles[key] = cb.checked; persist(); };
      tg.appendChild(l);
    }
    body.appendChild(tg);
    for (const row of TUNING_UI) {
      if (row.length === 1) {
        const h = document.createElement('h4'); h.textContent = row[0]; body.appendChild(h); continue;
      }
      const [key, min, max, step] = row;
      const wrap = document.createElement('div'); wrap.className = 'slider';
      wrap.innerHTML = `<span class="k">${key}</span><input type="range" min="${min}" max="${max}" step="${step}"><span class="v"></span>`;
      const input = wrap.querySelector('input'), out = wrap.querySelector('.v');
      const show = () => {
        out.textContent = tuning[key];
        wrap.classList.toggle('changed', tuning[key] !== DEFAULT_TUNING[key]);
      };
      input.value = tuning[key]; show();
      input.oninput = () => { tuning[key] = Number(input.value); show(); persist(); };
      body.appendChild(wrap);
    }
  };
  build();

  const open = (v) => {
    panel.hidden = !v;
    onOpen?.(v);
  };
  document.getElementById('gear').onclick = () => open(panel.hidden);
  panel.querySelector('.close').onclick = () => open(false);
  addEventListener('keydown', (e) => { if (e.code === 'Backquote') open(panel.hidden); });

  panel.querySelector('.reset').onclick = () => {
    Object.assign(tuning, DEFAULT_TUNING); Object.assign(toggles, DEFAULT_TOGGLES);
    remove('tuning'); remove('toggles'); build(); onChange?.();
  };
  panel.querySelector('.copy').onclick = async (e) => {
    const lines = Object.entries(tuning).map(([k, v]) => `  ${k}: ${v},`).join('\n');
    const text = `export const DEFAULT_TUNING = {\n${lines}\n};\n`;
    try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied ✓'; }
    catch (err) { prompt('Copy these values:', text); }
    setTimeout(() => { e.target.textContent = 'Copy values'; }, 1500);
  };

  // Live readout so coyote time / jump buffer can be seen working.
  let flashT = 0, flashText = '';
  return {
    get open() { return !panel.hidden; },
    flash(text) { flashText = text; flashT = 1.2; },
    update(dt, p, fps) {
      if (panel.hidden) return;
      flashT = Math.max(0, flashT - dt);
      readout.innerHTML =
        `<b>${fps.toFixed(0)} fps</b> · ${p.state}<br>` +
        `vx ${p.vx.toFixed(1)} · vy ${p.vy.toFixed(1)}<br>` +
        `coyote ${(p.coyote * 1000).toFixed(0)} ms · buffer ${(Math.max(0, p.buffer) * 1000).toFixed(0)} ms<br>` +
        `dash ${toggles.infiniteDash ? '∞' : p.dashCharges} · last jump: <b>${p.lastJump || '–'}</b>` +
        (flashT > 0 ? `<div class="flash" style="opacity:${Math.min(1, flashT * 2)}">${flashText}</div>` : '');
    },
  };
}
