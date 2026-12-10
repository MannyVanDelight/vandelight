// Grown-ups screen (handover §7), behind a "hold for 3 seconds" lock.
// Choose tables, see the 12×12 mastery map and today's summary, reset progress.

import { keyOf } from '../math/mathEngine.js';

const MARK = { new: '', learning: '~', shaky: '!', mastered: '✓' };

export function initParentScreen(h) {
  const el = document.getElementById('parent');
  const lock = document.getElementById('btn-parent');
  const ring = lock.querySelector('.fill');

  // Hold for 3 s to open (keeps little fingers out)
  let holdT = null, start = 0, raf = 0;
  const tick = () => {
    const k = Math.min(1, (performance.now() - start) / 3000);
    ring.style.width = `${k * 100}%`;
    if (k >= 1) { cancel(); open(); return; }
    raf = requestAnimationFrame(tick);
  };
  const cancel = () => { cancelAnimationFrame(raf); holdT = null; ring.style.width = '0'; };
  lock.addEventListener('pointerdown', (e) => { e.stopPropagation(); lock.setPointerCapture(e.pointerId); start = performance.now(); holdT = 1; tick(); });
  lock.addEventListener('pointerup', (e) => { e.stopPropagation(); cancel(); });
  lock.addEventListener('pointercancel', cancel);

  const open = () => { render(); el.hidden = false; };
  el.querySelector('.close').onclick = () => { el.hidden = true; h.onClose?.(); };

  let resetArmed = false;
  function render() {
    const { engine, settings } = h;
    // Tables
    const tables = el.querySelector('.tables');
    tables.innerHTML = '';
    for (let t = 1; t <= 12; t++) {
      const b = document.createElement('button');
      b.textContent = t; b.className = 'tbl' + (settings.tables.includes(t) ? ' on' : '');
      b.setAttribute('aria-pressed', settings.tables.includes(t));
      b.onclick = () => {
        const s = new Set(settings.tables);
        s.has(t) ? s.delete(t) : s.add(t);
        if (!s.size) return;              // at least one table
        settings.tables = [...s].sort((a, b) => a - b);
        h.saveSettings(); render();
      };
      tables.appendChild(b);
    }

    // 12×12 heat map (colour + symbol, never colour alone)
    const map = el.querySelector('.heat');
    let html = '<div class="hc hd"></div>';
    for (let b = 1; b <= 12; b++) html += `<div class="hc hd">${b}</div>`;
    for (let a = 1; a <= 12; a++) {
      html += `<div class="hc hd">${a}</div>`;
      for (let b = 1; b <= 12; b++) {
        const st = engine.status(keyOf(a, b));
        const active = settings.tables.includes(a) || settings.tables.includes(b);
        html += `<div class="hc ${st}${active ? '' : ' off'}" title="${a} × ${b} = ${a * b}">${MARK[st]}</div>`;
      }
    }
    map.innerHTML = html;

    // Today
    const d = engine.data;
    const nice = (k) => k.replace('x', ' × ');
    el.querySelector('.today').innerHTML =
      `<p><b>${d.practised.length}</b> facts practised today · <b>${d.mastered.length}</b> newly mastered</p>` +
      `<p>Tricky today: ${d.tricky.length ? d.tricky.map(k => `<span class="chip">${nice(k)}</span>`).join(' ') : '<i>none</i>'}</p>`;

    // Settings
    const dashBtn = el.querySelector('.opt-dash');
    dashBtn.textContent = settings.dashButton ? 'Dash button: shown' : 'Dash button: hidden';
    dashBtn.onclick = () => { settings.dashButton = !settings.dashButton; h.saveSettings(); render(); };
    const snd = el.querySelector('.opt-sound');
    snd.textContent = settings.muted ? 'Sound: off' : 'Sound: on';
    snd.onclick = () => { settings.muted = !settings.muted; h.saveSettings(); render(); };

    const unl = el.querySelector('.opt-unlock');
    unl.textContent = settings.unlockAll ? 'All levels: open' : 'Levels: open one by one';
    unl.onclick = () => { settings.unlockAll = !settings.unlockAll; h.saveSettings(); render(); };
    const reset = el.querySelector('.reset');
    reset.textContent = resetArmed ? 'Tap again to erase all progress' : 'Reset progress';
    reset.classList.toggle('armed', resetArmed);
    reset.onclick = () => {
      if (!resetArmed) { resetArmed = true; render(); setTimeout(() => { resetArmed = false; if (!el.hidden) render(); }, 4000); return; }
      resetArmed = false; engine.reset(); render();
    };
  }
}
